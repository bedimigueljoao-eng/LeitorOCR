import { getTieMultiplier } from './bacboDatabase';
import {
  didBetOptionHit,
  formatBetOptionShort,
  formatOutcomeShort,
} from './bacboHistory';
import { ConsensusEvaluation, evaluateCurrentConsensus } from './strategyEngine';
import {
  BacBoBetOption,
  BacBoOutcome,
  BacBoRoundRecord,
  BreakdownStat,
  CutSensitivityStat,
  LastRoundEvaluation,
  StatisticsReport,
  StrategyPerformance,
  SurfStatus,
  TotalDistributionStat,
} from './types';

// Distribuição teórica exata de soma vencedora aproximada por 2d6 (1..11 maneiras em 36)
const SUM_2D6_WAYS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
};

function makeStat(label: string): BreakdownStat {
  return {
    label,
    suggestions: 0,
    hits: 0,
    misses: 0,
    hitRatePct: 0,
    errorRatePct: 0,
  };
}

function addOutcome(stat: BreakdownStat, hit: boolean): void {
  stat.suggestions++;
  if (hit) stat.hits++;
  else stat.misses++;
  stat.hitRatePct = stat.suggestions > 0 ? (stat.hits / stat.suggestions) * 100 : 0;
  stat.errorRatePct = stat.suggestions > 0 ? (stat.misses / stat.suggestions) * 100 : 0;
}

export function computeBacBoStatistics(
  rounds: BacBoRoundRecord[],
  strategiesPerf: StrategyPerformance[],
  roundEvaluations?: (ConsensusEvaluation | undefined)[]
): StatisticsReport {
  const overall = makeStat('Previsões Ao Vivo');
  const placedBets = makeStat('Apostas Efetivamente Realizadas');
  const livePredictions = makeStat('Previsões Ao Vivo');
  const historicalBacktest = makeStat('Backtest Histórico (Simulação)');
  const last50 = makeStat('Últimas 50 Previsões Ao Vivo');
  const last100 = makeStat('Últimas 100 Previsões Ao Vivo');

  const byOption: Record<BacBoOutcome, BreakdownStat> = {
    P: makeStat('Azul (Jogador)'),
    B: makeStat('Vermelho (Banca)'),
    T: makeStat('Amarelo (Empate)'),
  };

  const byBetOption: Record<BacBoBetOption, BreakdownStat> = {
    P: makeStat('Azul (Jogador)'),
    B: makeStat('Vermelho (Banca)'),
    T: makeStat('Amarelo (Empate)'),
    PT: makeStat('Dupla: Azul + Amarelo'),
    BT: makeStat('Dupla: Vermelho + Amarelo'),
    NONE: makeStat('Aguardar'),
  };

  const duringBankerRun = makeStat('Durante Corridas Vermelho');
  const duringPlayerRun = makeStat('Durante Corridas Azul');

  const len2 = makeStat('Corridas 2x');
  const len3 = makeStat('Corridas 3x');
  const len4 = makeStat('Corridas 4x');
  const len5Plus = makeStat('Corridas 5x+');

  const patternCategories = [
    'Sniper 2x2x2',
    'Escadinha 3-2-1',
    'Surf',
    'Quebra de Surf',
    'Estradas Derivadas',
    'Espelho Big Road',
    'Números Iguais',
    'Números Opostos',
    'Sequências 2–12',
    'Xadrez',
    'Ping-Pong',
    'Padrão 2-1',
    'Repetição',
    'Alternância',
    'Aprendizagem',
    'Empates',
  ];
  const byPatternMap = new Map<string, BreakdownStat>();
  for (const cat of patternCategories) byPatternMap.set(cat, makeStat(cat));

  const evaluatedLiveEvents: { bet: BacBoBetOption; hit: boolean }[] = [];
  const evalHistory: LastRoundEvaluation[] = [];

  let importedCount = 0;
  let liveCount = 0;

  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    const isImported = r.source === 'import';
    if (isImported) importedCount++;
    else liveCount++;

    // 1) Rodadas históricas importadas: vão APENAS para historicalBacktest (nunca para overall / apostas reais / últimas 5)
    if (isImported) {
      if (i >= 8) {
        const evalPrev =
          roundEvaluations?.[i] ??
          (roundEvaluations
            ? undefined
            : evaluateCurrentConsensus(rounds.slice(Math.max(0, i - 90), i)));
        if (evalPrev && evalPrev.recommendedBet !== 'NONE') {
          const isHistHit = didBetOptionHit(evalPrev.recommendedBet, r.outcome);
          addOutcome(historicalBacktest, isHistHit);
        }
      }
      continue;
    }

    // 2) Rodadas ao vivo: só contabilizam se havia uma previsão real registada antes da jogada
    if (!r.predictionBefore) {
      continue;
    }

    const betOption: BacBoBetOption =
      r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
    if (betOption === 'NONE') continue;

    const patternTags = r.predictionBefore.detectedPatterns ?? [];
    const surfStatus: SurfStatus = r.predictionBefore.surfStatus ?? 'SEM_SURF';
    const assignedProbPct = Number(
      (
        r.predictionBefore.realisticProbPct ??
        r.predictionBefore.confidencePct ??
        50
      ).toFixed(1)
    );
    const isHit = didBetOptionHit(betOption, r.outcome);
    const wasBetPlaced = r.betPlaced !== false;

    addOutcome(overall, isHit);
    addOutcome(livePredictions, isHit);
    if (wasBetPlaced) {
      addOutcome(placedBets, isHit);
    }

    addOutcome(byBetOption[betOption], isHit);

    if (betOption === 'P') {
      addOutcome(byOption.P, r.outcome === 'P');
    } else if (betOption === 'B') {
      addOutcome(byOption.B, r.outcome === 'B');
    } else if (betOption === 'T') {
      addOutcome(byOption.T, r.outcome === 'T');
    } else if (betOption === 'PT') {
      addOutcome(byOption.P, r.outcome === 'P' || r.outcome === 'T');
      addOutcome(byOption.T, r.outcome === 'T');
    } else if (betOption === 'BT') {
      addOutcome(byOption.B, r.outcome === 'B' || r.outcome === 'T');
      addOutcome(byOption.T, r.outcome === 'T');
    }

    evaluatedLiveEvents.push({ bet: betOption, hit: isHit });
    evalHistory.push({
      roundNumber: r.roundNumber,
      predictedBet: betOption,
      predictedLabel: formatBetOptionShort(betOption),
      assignedProbPct,
      actualOutcome: r.outcome,
      actualWinningTotal: r.winningTotal,
      actualLabel: formatOutcomeShort(r.outcome),
      hit: isHit,
      tieCovered: (betOption === 'PT' || betOption === 'BT') && r.outcome === 'T',
      betPlaced: wasBetPlaced,
      surfStatus,
    });

    if (i > 0) {
      const prevOutcome = rounds[i - 1].outcome;
      let runLen = 0;
      for (let k = i - 1; k >= 0 && rounds[k].outcome === prevOutcome; k--) {
        runLen++;
      }
      if (runLen >= 2) {
        if (prevOutcome === 'B') addOutcome(duringBankerRun, isHit);
        if (prevOutcome === 'P') addOutcome(duringPlayerRun, isHit);
        if (runLen === 2) addOutcome(len2, isHit);
        else if (runLen === 3) addOutcome(len3, isHit);
        else if (runLen === 4) addOutcome(len4, isHit);
        else if (runLen >= 5) addOutcome(len5Plus, isHit);
      }
    }

    const uniqueTags = new Set(patternTags);
    for (const tag of uniqueTags) {
      const pStat = byPatternMap.get(tag);
      if (pStat) addOutcome(pStat, isHit);
    }
  }

  for (const ev of evaluatedLiveEvents.slice(-50)) {
    addOutcome(last50, ev.hit);
  }
  for (const ev of evaluatedLiveEvents.slice(-100)) {
    addOutcome(last100, ev.hit);
  }

  const byStrategy: BreakdownStat[] = strategiesPerf.map((s) => ({
    label: s.name,
    suggestions: s.suggestionsCount,
    hits: s.hits,
    misses: s.misses,
    hitRatePct: s.hitRatePct,
    errorRatePct: s.suggestionsCount > 0 ? (s.misses / s.suggestionsCount) * 100 : 0,
  }));

  // Distribuição 2..12 de totais vencedores e multiplicadores Empate
  const totalBuckets = new Map<
    number,
    { count: number; winsP: number; winsB: number; ties: number }
  >();
  for (let n = 2; n <= 12; n++) {
    totalBuckets.set(n, { count: 0, winsP: 0, winsB: 0, ties: 0 });
  }
  let validTotalsCount = 0;
  for (const r of rounds) {
    if (r.winningTotal !== null && r.winningTotal >= 2 && r.winningTotal <= 12) {
      validTotalsCount++;
      const entry = totalBuckets.get(r.winningTotal)!;
      entry.count++;
      if (r.outcome === 'P') entry.winsP++;
      else if (r.outcome === 'B') entry.winsB++;
      else entry.ties++;
    }
  }
  const totalsDistribution: TotalDistributionStat[] = [];
  for (let n = 2; n <= 12; n++) {
    const entry = totalBuckets.get(n)!;
    const theoreticalPct = Number((((SUM_2D6_WAYS[n] ?? 1) / 36) * 100).toFixed(1));
    totalsDistribution.push({
      total: n,
      count: entry.count,
      observedPct:
        validTotalsCount > 0 ? Number(((entry.count / validTotalsCount) * 100).toFixed(1)) : 0,
      theoreticalPct,
      tieMultiplier: getTieMultiplier(n),
      winsP: entry.winsP,
      winsB: entry.winsB,
      ties: entry.ties,
    });
  }

  // Simulador rápido de corte (58% / 64% / 70%) sobre as avaliações walk-forward disponíveis
  const cutThresholds = [58, 64, 70];
  const cutEvaluatedDenominator = rounds.filter((_, idx) => Boolean(roundEvaluations?.[idx])).length;
  const cutSensitivity: CutSensitivityStat[] = cutThresholds.map((th) => {
    let entries = 0;
    let hits = 0;
    let misses = 0;
    for (let idx = 0; idx < rounds.length; idx++) {
      const ev = roundEvaluations?.[idx];
      if (!ev) continue;
      const candBet = ev.candidateBet ?? ev.recommendedBet;
      const rawConf = ev.rawConvergencePct ?? ev.confidencePct;
      if (candBet === 'NONE') continue;
      const nonCutFailed = ev.entryGateChecks.some(
        (g) => g.id !== 'corte_confianca' && !g.passed
      );
      if (!nonCutFailed && rawConf >= th) {
        entries++;
        if (didBetOptionHit(candBet, rounds[idx].outcome)) hits++;
        else misses++;
      }
    }
    const denom = Math.max(1, cutEvaluatedDenominator);
    return {
      thresholdPct: th,
      entries,
      hits,
      misses,
      hitRatePct: entries > 0 ? Number(((hits / entries) * 100).toFixed(1)) : 0,
      selectivityPct:
        cutEvaluatedDenominator > 0 ? Number(((entries / denom) * 100).toFixed(1)) : 0,
    };
  });

  return {
    overall,
    placedBets,
    livePredictions,
    historicalBacktest,
    importedCount,
    liveCount,
    last50,
    last100,
    byOption,
    byBetOption,
    last5Evaluations: evalHistory.slice(-5),
    byStrategy,
    byStreakSide: {
      duringBankerRun,
      duringPlayerRun,
    },
    byStreakLength: {
      len2,
      len3,
      len4,
      len5Plus,
    },
    byPattern: Array.from(byPatternMap.values()),
    totalsDistribution,
    cutSensitivity,
  };
}
