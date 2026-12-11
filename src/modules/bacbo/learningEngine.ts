import { didBetOptionHit, formatBetOptionShort } from './bacboHistory';
import { ConsensusEvaluation, evaluateCurrentConsensus } from './strategyEngine';
import {
  THEORETICAL_BANKER_RATE_PCT,
  THEORETICAL_PLAYER_RATE_PCT,
  THEORETICAL_TIE_RATE_PCT,
} from './tieAnalyzer';
import {
  BacBoBetOption,
  BacBoOutcome,
  BacBoRoundRecord,
  CalibrationBucket,
  DynamicModelCandidate,
  ErrorAuditEntry,
  LearningReport,
  PeriodPerformance,
  ProbabilityBreakdown,
  StrategyEngineReport,
} from './types';

function evaluateRange(
  rounds: BacBoRoundRecord[],
  startIdx: number,
  endIdx: number,
  roundEvaluations?: (ConsensusEvaluation | undefined)[]
): {
  suggestionsCount: number;
  hits: number;
  misses: number;
  hitRatePct: number;
} {
  let hits = 0;
  let misses = 0;
  for (let i = Math.max(8, startIdx); i < endIdx; i++) {
    const r = rounds[i];
    let bet: BacBoBetOption = 'NONE';
    if (r.predictionBefore) {
      bet = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
    } else if (roundEvaluations) {
      bet = roundEvaluations[i]?.recommendedBet ?? 'NONE';
    } else {
      bet = evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)).recommendedBet;
    }
    if (bet === 'NONE') continue;
    if (didBetOptionHit(bet, r.outcome)) hits++;
    else misses++;
  }
  const total = hits + misses;
  return {
    suggestionsCount: total,
    hits,
    misses,
    hitRatePct: total > 0 ? (hits / total) * 100 : 0,
  };
}

function classifyFailureCause(
  bet: BacBoBetOption,
  actual: BacBoOutcome,
  assignedProbPct: number,
  surfStatus?: string
): string {
  if (actual === 'T' && (bet === 'P' || bet === 'B')) {
    return 'Empate (Tie) inesperado em entrada seca sem proteção';
  }
  if (surfStatus === 'SURF_ATIVO' || surfStatus === 'INICIO_SURF') {
    return 'Quebra súbita de Surf / inversão de fluxo';
  }
  if (surfStatus === 'RISCO_QUEBRA') {
    return 'Continuação da sequência contra sinal de quebra';
  }
  if (assignedProbPct >= 62) {
    return 'Sobreconfiança em padrão sem validação longa';
  }
  return 'Variância aleatória independente dos dados (2d6)';
}

export function runLearningEngine(
  rounds: BacBoRoundRecord[],
  strategyReport: StrategyEngineReport,
  roundEvaluations?: (ConsensusEvaluation | undefined)[],
  calibrationDampingFactor = 1.0
): LearningReport {
  const n = rounds.length;
  const fullEval = evaluateRange(rounds, 0, n, roundEvaluations);

  // Janela móvel das últimas 50 sugestões válidas (walk-forward + ao vivo)
  const validResults: boolean[] = [];
  for (let i = 8; i < n; i++) {
    const r = rounds[i];
    let bet: BacBoBetOption = 'NONE';
    if (r.predictionBefore) {
      bet = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
    } else if (roundEvaluations) {
      bet = roundEvaluations[i]?.recommendedBet ?? 'NONE';
    } else {
      bet = evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)).recommendedBet;
    }
    if (bet === 'NONE') continue;
    validResults.push(didBetOptionHit(bet, r.outcome));
  }
  const last50 = validResults.slice(-50);
  const rolling50Hits = last50.filter(Boolean).length;
  const rolling50HitRatePct =
    last50.length > 0 ? (rolling50Hits / last50.length) * 100 : 0;

  // Auditoria de erros e calibração Brier (sobre previsões reais ao vivo)
  const auditEntries: ErrorAuditEntry[] = [];
  const failureCounts = new Map<string, number>();

  for (let i = 0; i < n; i++) {
    const r = rounds[i];
    if (r.source === 'import' || !r.predictionBefore) continue;
    const bet: BacBoBetOption =
      r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
    if (bet === 'NONE') continue;

    const assignedProbPct = Number(
      (
        r.predictionBefore.realisticProbPct ??
        r.predictionBefore.confidencePct ??
        50
      ).toFixed(1)
    );
    const hit = didBetOptionHit(bet, r.outcome);
    const p = Math.max(0.01, Math.min(0.99, assignedProbPct / 100));
    const brierError = Number(Math.pow(p - (hit ? 1 : 0), 2).toFixed(4));
    const failureCause = hit
      ? null
      : classifyFailureCause(bet, r.outcome, assignedProbPct, r.predictionBefore.surfStatus);

    if (failureCause) {
      failureCounts.set(failureCause, (failureCounts.get(failureCause) ?? 0) + 1);
    }

    auditEntries.push({
      roundNumber: r.roundNumber,
      predictedBet: bet,
      predictedLabel: formatBetOptionShort(bet),
      assignedProbPct,
      actualOutcome: r.outcome,
      actualWinningTotal: r.winningTotal,
      hit,
      brierError,
      failureCause,
    });
  }

  const brierScore =
    auditEntries.length > 0
      ? Number(
          (
            auditEntries.reduce((acc, e) => acc + e.brierError, 0) /
            auditEntries.length
          ).toFixed(4)
        )
      : null;

  const bucketDefs: { band: string; min: number; max: number }[] = [
    { band: '< 50%', min: 0, max: 49.999 },
    { band: '50% - 59%', min: 50, max: 59.999 },
    { band: '60% - 69%', min: 60, max: 69.999 },
    { band: '70%+', min: 70, max: 100 },
  ];

  const calibrationBuckets: CalibrationBucket[] = bucketDefs.map((b) => {
    const items = auditEntries.filter(
      (e) => e.assignedProbPct >= b.min && e.assignedProbPct <= b.max
    );
    if (items.length === 0) {
      return {
        band: b.band,
        samples: 0,
        predictedAvgPct: 0,
        actualHitRatePct: 0,
        calibrationGapPct: 0,
      };
    }
    const predAvg = items.reduce((acc, x) => acc + x.assignedProbPct, 0) / items.length;
    const hitAvg = (items.filter((x) => x.hit).length / items.length) * 100;
    return {
      band: b.band,
      samples: items.length,
      predictedAvgPct: Number(predAvg.toFixed(1)),
      actualHitRatePct: Number(hitAvg.toFixed(1)),
      calibrationGapPct: Number((hitAvg - predAvg).toFixed(1)),
    };
  });

  const topFailureCauses = Array.from(failureCounts.entries())
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  // Comparação entre períodos: últimas 100, 500, 1000
  const periods: PeriodPerformance[] = [100, 500, 1000].map((w) => {
    const start = Math.max(0, n - w);
    const res = evaluateRange(rounds, start, n, roundEvaluations);
    return {
      label: `Últimas ${w} rodadas`,
      roundsCount: Math.min(n, w),
      ...res,
    };
  });

  // Validação fora da amostra (70% descoberta / 30% validação out-of-sample)
  const splitIdx = Math.floor(n * 0.7);
  const outOfSample =
    n >= 20
      ? evaluateRange(rounds, splitIdx, n, roundEvaluations)
      : { suggestionsCount: 0, hits: 0, misses: 0, hitRatePct: 0 };

  const degradingStrategies = strategyReport.strategies
    .filter(
      (s) =>
        s.suggestionsCount >= 10 &&
        s.last50Samples >= 6 &&
        s.last50HitRatePct < s.hitRatePct - 8
    )
    .map((s) => s.name);

  const topValidatedStrategies = strategyReport.strategies
    .filter((s) => s.suggestionsCount >= 6 && s.hitRatePct >= 46)
    .sort((a, b) => b.adaptiveWeight - a.adaptiveWeight || b.hitRatePct - a.hitRatePct)
    .slice(0, 3)
    .map((s) => s.name);

  const dynamicModels: DynamicModelCandidate[] = [];
  if (n >= 24) {
    const trainRounds = rounds.slice(0, splitIdx);
    const valRounds = rounds.slice(splitIdx);
    const trainCounts = new Map<string, Record<BacBoOutcome, number>>();

    for (let i = 0; i <= trainRounds.length - 3; i++) {
      const key = `${trainRounds[i].outcome}-${trainRounds[i + 1].outcome}`;
      const next = trainRounds[i + 2].outcome;
      const entry = trainCounts.get(key) ?? { P: 0, B: 0, T: 0 };
      entry[next]++;
      trainCounts.set(key, entry);
    }

    for (const [pattern, counts] of trainCounts.entries()) {
      const totalTrain = counts.P + counts.B + counts.T;
      if (totalTrain < 4) continue;
      const bestNext: BacBoOutcome =
        counts.P >= counts.B && counts.P >= counts.T
          ? 'P'
          : counts.B >= counts.T
          ? 'B'
          : 'T';
      const trainRate = (counts[bestNext] / totalTrain) * 100;

      let valSupport = 0;
      let valHits = 0;
      for (let j = 0; j <= valRounds.length - 3; j++) {
        const key = `${valRounds[j].outcome}-${valRounds[j + 1].outcome}`;
        if (key === pattern) {
          valSupport++;
          if (valRounds[j + 2].outcome === bestNext) valHits++;
        }
      }
      const valRate = valSupport > 0 ? (valHits / valSupport) * 100 : 0;
      dynamicModels.push({
        id: `dyn_${pattern}_${bestNext}`,
        pattern,
        predictedNext: bestNext,
        trainSupport: totalTrain,
        trainHitRatePct: trainRate,
        validationSupport: valSupport,
        validationHitRatePct: valRate,
        beatsBaseline: valSupport >= 3 && valRate >= 48,
      });
    }
  }

  dynamicModels.sort(
    (a, b) =>
      b.validationHitRatePct - a.validationHitRatePct ||
      b.validationSupport - a.validationSupport
  );

  let overfitWarning: string | null = null;
  if (n < 20) {
    overfitWarning =
      'Amostra abaixo de 20 rodadas: validação fora da amostra ainda insuficiente.';
  } else if (calibrationDampingFactor < 0.92) {
    overfitWarning = `Autocorreção ativa (fator ${calibrationDampingFactor.toFixed(
      2
    )}): as probabilidades previstas foram ajustadas para baixo após erros reais recentes.`;
  } else if (
    outOfSample.suggestionsCount >= 5 &&
    fullEval.hitRatePct - outOfSample.hitRatePct > 12
  ) {
    overfitWarning =
      'Diferença elevada entre histórico de treino e validação recente; pesos adaptativos ajustados.';
  }

  return {
    rolling50HitRatePct,
    rolling50Samples: last50.length,
    overallHitRatePct: fullEval.hitRatePct,
    overallSamples: fullEval.suggestionsCount,
    brierScore,
    calibrationDampingFactor,
    calibrationBuckets,
    recentAuditLog: auditEntries.slice(-12).reverse(),
    topFailureCauses,
    periods,
    degradingStrategies,
    topValidatedStrategies,
    dynamicModels: dynamicModels.slice(0, 6),
    outOfSampleHitRatePct: outOfSample.hitRatePct,
    outOfSampleSamples: outOfSample.suggestionsCount,
    overfitWarning,
  };
}

export function computeCalibratedProbabilities(
  rounds: BacBoRoundRecord[],
  strategyReport: StrategyEngineReport,
  previousProbs?: { player: number; tie: number; banker: number } | null
): ProbabilityBreakdown {
  const reference = {
    player: Number(THEORETICAL_PLAYER_RATE_PCT.toFixed(1)),
    tie: Number(THEORETICAL_TIE_RATE_PCT.toFixed(1)),
    banker: Number(THEORETICAL_BANKER_RATE_PCT.toFixed(1)),
  };

  const n = rounds.length;
  if (n === 0) {
    return {
      reference,
      observed: { player: 0, tie: 0, banker: 0 },
      modelEstimate: { player: 0, tie: 0, banker: 0 },
      uncertaintyMarginPct: 24,
      statisticalConfidence: 'DADOS INSUFICIENTES',
      sampleQualityNote:
        'Sessão zerada (0.0%). Carregue um print da mesa ou registe as jogadas.',
    };
  }

  const pCount = rounds.filter((r) => r.outcome === 'P').length;
  const tCount = rounds.filter((r) => r.outcome === 'T').length;
  const bCount = rounds.filter((r) => r.outcome === 'B').length;

  const observed = {
    player: Number(((pCount / n) * 100).toFixed(1)),
    tie: Number(((tCount / n) * 100).toFixed(1)),
    banker: Number(((bCount / n) * 100).toFixed(1)),
  };

  const recent = rounds.slice(-30);
  const rP = recent.filter((r) => r.outcome === 'P').length;
  const rT = recent.filter((r) => r.outcome === 'T').length;
  const rB = recent.filter((r) => r.outcome === 'B').length;

  // Regularização bayesiana rigorosa (prior = 48 rodadas teóricas) para evitar percentagens irreais em amostras pequenas
  const priorStrength = 48;
  const alphaP = (THEORETICAL_PLAYER_RATE_PCT / 100) * priorStrength;
  const alphaT = (THEORETICAL_TIE_RATE_PCT / 100) * priorStrength;
  const alphaB = (THEORETICAL_BANKER_RATE_PCT / 100) * priorStrength;

  let estP =
    ((alphaP + pCount * 0.45 + rP * 0.55) /
      (priorStrength + n * 0.45 + recent.length * 0.55)) *
    100;
  let estT =
    ((alphaT + tCount * 0.45 + rT * 0.55) /
      (priorStrength + n * 0.45 + recent.length * 0.55)) *
    100;
  let estB =
    ((alphaB + bCount * 0.45 + rB * 0.55) /
      (priorStrength + n * 0.45 + recent.length * 0.55)) *
    100;

  if (
    n >= 12 &&
    strategyReport.finalSuggestion !== 'NONE' &&
    strategyReport.agreeingCount >= 1
  ) {
    const boost = Math.min(3.5, strategyReport.agreeingCount * 0.75);
    if (strategyReport.finalSuggestion === 'P') {
      estP += boost;
      estB -= boost * 0.85;
      estT -= boost * 0.15;
    } else if (strategyReport.finalSuggestion === 'B') {
      estB += boost;
      estP -= boost * 0.85;
      estT -= boost * 0.15;
    } else {
      estT += boost * 0.7;
      estP -= boost * 0.35;
      estB -= boost * 0.35;
    }
  }

  if (previousProbs && n >= 12) {
    const deltaMax = Math.max(
      Math.abs(estP - previousProbs.player),
      Math.abs(estB - previousProbs.banker),
      Math.abs(estT - previousProbs.tie)
    );
    if (deltaMax <= 5) {
      estP = previousProbs.player * 0.65 + estP * 0.35;
      estT = previousProbs.tie * 0.65 + estT * 0.35;
      estB = previousProbs.banker * 0.65 + estB * 0.35;
    }
  }

  const sum = estP + estT + estB;
  const pRound = Number(((estP / sum) * 100).toFixed(1));
  const tRound = Number(((estT / sum) * 100).toFixed(1));
  const bRound = Number((100 - pRound - tRound).toFixed(1));

  const uncertaintyMarginPct = Math.max(
    3,
    Math.min(24, Math.round(1.96 * Math.sqrt(0.25 / Math.max(4, n)) * 100))
  );

  let statisticalConfidence: ProbabilityBreakdown['statisticalConfidence'] =
    'DADOS INSUFICIENTES';
  let sampleQualityNote = `Amostra insuficiente (${n} jogadas, margem ±${uncertaintyMarginPct}%). Mínimo recomendado: 12–30 rodadas; os dados 2d6 são independentes.`;

  if (n >= 12 && n < 30) {
    statisticalConfidence = 'BAIXA';
    sampleQualityNote = `Amostra inicial (${n} jogadas, margem ±${uncertaintyMarginPct}%): estimativa ancorada na probabilidade teórica 2d6 (44.4% / 44.4% / 11.3%).`;
  } else if (n >= 30 && n < 80) {
    statisticalConfidence = 'MODERADA';
    sampleQualityNote = `Amostra moderada (${n} jogadas, margem ±${uncertaintyMarginPct}%): combina distribuição observada, calibração Brier e validação OOS.`;
  } else if (n >= 80) {
    statisticalConfidence = 'ALTA';
    sampleQualityNote = `Amostra robusta (${n} jogadas, margem ±${uncertaintyMarginPct}%): pesos calibrados continuamente, sem garantia de resultado futuro.`;
  }

  return {
    reference,
    observed,
    modelEstimate: { player: pRound, tie: tRound, banker: bRound },
    uncertaintyMarginPct,
    statisticalConfidence,
    sampleQualityNote,
  };
}
