import {
  BacBoOutcome,
  BacBoRoundRecord,
  DerivedRoadsReport,
  LearningReport,
  ProbabilityBreakdown,
  QuantumResonanceReport,
  QuantumStateStatus,
  StrategyEngineReport,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function computeSeedFromRounds(rounds: BacBoRoundRecord[]): number {
  let hash = 2166136261 ^ rounds.length;
  const tail = rounds.slice(-12);
  for (let i = 0; i < tail.length; i++) {
    const r = tail[i];
    const code = r.outcome === 'P' ? 3 : r.outcome === 'B' ? 7 : 13;
    const tot = r.winningTotal ?? 7;
    hash = Math.imul(hash ^ (code * 31 + tot), 16777619);
  }
  return hash >>> 0;
}

function computeMarkovMultiOrderBlend(rounds: BacBoRoundRecord[]): {
  probP: number;
  probT: number;
  probB: number;
  edgeLabel: string;
} {
  const n = rounds.length;
  if (n < 4) {
    return {
      probP: 44.35,
      probT: 11.3,
      probB: 44.35,
      edgeLabel: 'Base teórica (amostra < 4)',
    };
  }

  // Ordem-1 + Ordem-2 + Ordem-3 com suavização Bayesiana rigorosa (prior teórico 2d6)
  const priorP = 8.0 * 0.4435;
  const priorT = 8.0 * 0.113;
  const priorB = 8.0 * 0.4435;

  let accP = 0;
  let accT = 0;
  let accB = 0;
  let totalWeight = 0;
  let strongestCtx = 'Ordem-1';
  let strongestEdge = 0;

  for (const order of [1, 2, 3]) {
    if (n <= order + 1) continue;
    const key = rounds
      .slice(n - order)
      .map((r) => r.outcome)
      .join('-');
    let cntP = 0;
    let cntT = 0;
    let cntB = 0;
    for (let i = order; i < n; i++) {
      const prefix = rounds
        .slice(i - order, i)
        .map((r) => r.outcome)
        .join('-');
      if (prefix === key) {
        const out = rounds[i].outcome;
        if (out === 'P') cntP++;
        else if (out === 'B') cntB++;
        else cntT++;
      }
    }
    const matches = cntP + cntT + cntB;
    if (matches === 0) continue;

    const denom = matches + priorP + priorT + priorB;
    const pP = (cntP + priorP) / denom;
    const pT = (cntT + priorT) / denom;
    const pB = (cntB + priorB) / denom;
    const w = order * Math.min(3, matches);

    accP += pP * w;
    accT += pT * w;
    accB += pB * w;
    totalWeight += w;

    const edge = Math.abs(pP - pB);
    if (edge > strongestEdge) {
      strongestEdge = edge;
      strongestCtx = `Markov-${order} (${key}: n=${matches})`;
    }
  }

  if (totalWeight <= 0) {
    return {
      probP: 44.35,
      probT: 11.3,
      probB: 44.35,
      edgeLabel: 'Markov neutro (equilíbrio 2d6)',
    };
  }

  const rawP = (accP / totalWeight) * 100;
  const rawT = (accT / totalWeight) * 100;
  const rawB = (accB / totalWeight) * 100;
  const sum = rawP + rawT + rawB;
  return {
    probP: Number(((rawP / sum) * 100).toFixed(2)),
    probT: Number(((rawT / sum) * 100).toFixed(2)),
    probB: Number(((rawB / sum) * 100).toFixed(2)),
    edgeLabel: strongestCtx,
  };
}

export function runQuantumResonanceEngine(
  rounds: BacBoRoundRecord[],
  derivedRoads: DerivedRoadsReport,
  strategies: StrategyEngineReport,
  probabilities: ProbabilityBreakdown,
  learning: LearningReport,
  tieProtectionPct: number
): QuantumResonanceReport {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const n = rounds.length;

  // 1. Entropia de Shannon sobre janela recente (24 jogadas)
  const window = rounds.slice(-24);
  const wn = Math.max(1, window.length);
  let cntP = 0;
  let cntB = 0;
  let cntT = 0;
  for (let i = 0; i < window.length; i++) {
    const o: BacBoOutcome = window[i].outcome;
    if (o === 'P') cntP++;
    else if (o === 'B') cntB++;
    else cntT++;
  }
  let entropyBits = 1.38; // próximo da entropia teórica Bac Bo (~1.38 bits)
  if (window.length >= 4) {
    const probs = [cntP / wn, cntB / wn, cntT / wn].filter((p) => p > 0);
    entropyBits = Number(
      probs.reduce((acc, p) => acc - p * Math.log2(p), 0).toFixed(3)
    );
  }
  // Entropia máxima 3 estados = log2(3) = 1.585 bits
  const maxEntropy = Math.log2(3);
  const orderIndexPct = Number(
    clamp((1 - entropyBits / maxEntropy) * 100 * 2.2, 8, 96).toFixed(1)
  );

  // 2. Tensor Markov Multi-Ordem + Superposição com Estimativa Bayesiana
  const markov = computeMarkovMultiOrderBlend(rounds);
  const blendP = probabilities.modelEstimate.player * 0.65 + markov.probP * 0.35;
  const blendT = probabilities.modelEstimate.tie * 0.72 + markov.probT * 0.28;
  const blendB = probabilities.modelEstimate.banker * 0.65 + markov.probB * 0.35;
  const ampSum = Math.max(1e-6, blendP + blendT + blendB);
  const amplitudes = {
    playerPct: Number(((blendP / ampSum) * 100).toFixed(1)),
    tiePct: Number(((blendT / ampSum) * 100).toFixed(1)),
    bankerPct: Number(((blendB / ampSum) * 100).toFixed(1)),
  };

  // 3. Gradiente médio da margem nos dados (|Jogador - Banca| nas últimas 12 com placar)
  const scoredRecent = rounds
    .slice(-12)
    .filter((r) => typeof r.playerTotal === 'number' && typeof r.bankerTotal === 'number');
  const avgDiceMargin =
    scoredRecent.length >= 2
      ? Number(
          (
            scoredRecent.reduce(
              (acc, r) => acc + Math.abs((r.playerTotal ?? 0) - (r.bankerTotal ?? 0)),
              0
            ) / scoredRecent.length
          ).toFixed(2)
        )
      : null;

  // 4. Coerência de Fase (%) combinando Estradas Derivadas, baixa caoticidade e consenso
  const roadStability = derivedRoads.stabilityPct;
  const antiChaos = (1 - derivedRoads.choppyIndex) * 100;
  const alignmentBonus =
    derivedRoads.alignment === 'TODOS_ESTAVEIS'
      ? 14
      : derivedRoads.alignment === 'TODOS_CAOTICOS'
      ? -18
      : 0;
  const phaseCoherencePct = Number(
    clamp(
      roadStability * 0.45 + antiChaos * 0.35 + strategies.confidencePct * 0.2 + alignmentBonus,
      5,
      98
    ).toFixed(1)
  );

  // 5. Simulação Monte Carlo Quântica (1.000 trajetórias paralelas de 5 mãos fixas recorrentes)
  const trajectories = 1000;
  const horizonHands = 5;
  const rng = mulberry32(computeSeedFromRounds(rounds));
  const pProb = amplitudes.playerPct / 100;
  const tProb = amplitudes.tiePct / 100;
  const betChoice = strategies.recommendedBet;
  const targetIsP = betChoice === 'P' || betChoice === 'PT';
  const targetIsB = betChoice === 'B' || betChoice === 'BT';
  const tieFrac = clamp(tieProtectionPct / 100, 0, 0.3);
  const useTieCover = betChoice === 'PT' || betChoice === 'BT' || tieFrac > 0;
  const effectiveTieFrac = useTieCover ? tieFrac : 0;

  let positiveCount = 0;
  let totalNetSum = 0;
  const drawdowns: number[] = [];

  for (let tr = 0; tr < trajectories; tr++) {
    let bankUnits = 0;
    let peak = 0;
    let maxDd = 0;
    for (let h = 0; h < horizonHands; h++) {
      if (betChoice === 'NONE') {
        continue;
      }
      const u = rng();
      const simOut: BacBoOutcome =
        u < pProb ? 'P' : u < pProb + tProb ? 'T' : 'B';

      if (betChoice === 'T') {
        bankUnits += simOut === 'T' ? 4.0 : -1.0;
      } else if ((targetIsP && simOut === 'P') || (targetIsB && simOut === 'B')) {
        bankUnits += 1.0 - effectiveTieFrac;
      } else if (simOut === 'T') {
        // Devolução de 90% na cor (-0.1) + multiplicador médio ponderado de empate (~4.8x)
        bankUnits += -0.1 + effectiveTieFrac * 4.8;
      } else {
        bankUnits -= 1.0 + effectiveTieFrac;
      }

      if (bankUnits > peak) peak = bankUnits;
      const dd = peak - bankUnits;
      if (dd > maxDd) maxDd = dd;
    }
    if (bankUnits >= 0) positiveCount++;
    totalNetSum += bankUnits;
    drawdowns.push(maxDd);
  }

  drawdowns.sort((a, b) => a - b);
  const p95DrawdownUnits = Number(
    (drawdowns[Math.floor(drawdowns.length * 0.95)] ?? 0).toFixed(2)
  );
  const positiveHorizonPct =
    betChoice === 'NONE'
      ? 100
      : Number(((positiveCount / trajectories) * 100).toFixed(1));
  const expectedNetUnits =
    betChoice === 'NONE' ? 0 : Number((totalNetSum / trajectories).toFixed(2));

  // 6. Quarter-Kelly Conservador (dimensionamento recorrente sem dobras Martingale)
  const winProbDec = clamp(strategies.realisticProbPct / 100, 0.35, 0.72);
  const rawKelly = Math.max(0, 2 * winProbDec - 1);
  const quarterKellyStakePct = Number(clamp(rawKelly * 25, 1.0, 5.0).toFixed(2));

  // 7. Índice Q-Resonance Global (0..100)
  const oosFactor =
    learning.outOfSampleSamples >= 5
      ? clamp((learning.outOfSampleHitRatePct - 42) * 1.6, 0, 25)
      : 10;
  const sampleFactor = n >= 12 ? 12 : Math.round((n / 12) * 12);
  const gateRatio =
    strategies.entryGateChecks.length > 0
      ? strategies.entryGateChecks.filter((g) => g.passed).length /
        strategies.entryGateChecks.length
      : 0;
  const rawQ =
    strategies.confidencePct * 0.34 +
    phaseCoherencePct * 0.28 +
    orderIndexPct * 0.14 +
    gateRatio * 24 +
    (oosFactor - 10) * 0.6 +
    (sampleFactor - 8);

  const qScore = Number(clamp(rawQ, 8, 97).toFixed(1));

  let status: QuantumStateStatus = 'COLAPSO_RUIDO';
  let statusLabel = 'COLAPSO DE RUÍDO — AGUARDAR';
  if (strategies.entryDecision === 'PODES_APOSTAR' && qScore >= 72 && phaseCoherencePct >= 62) {
    status = 'COERENTE_CRISTALINO';
    statusLabel = 'COERÊNCIA CRISTALINA — SINAL ALINHADO';
  } else if (strategies.entryDecision === 'PODES_APOSTAR' || qScore >= 60) {
    status = 'INTERFERENCIA_CONSTRUTIVA';
    statusLabel = 'INTERFERÊNCIA CONSTRUTIVA';
  } else if (qScore >= 46 && derivedRoads.choppyIndex < 0.72) {
    status = 'SUPERPOSICAO_INSTAVEL';
    statusLabel = 'SUPERPOSIÇÃO INSTÁVEL — OBSERVAR';
  }

  const recurrentDirective =
    strategies.entryDecision === 'PODES_APOSTAR'
      ? `Aposta Recorrente Fixa (1× · Zero Martingale) — ${
          tieProtectionPct > 0
            ? `mão principal + ${tieProtectionPct}% Empate`
            : 'mão seca sem dobras'
        } · Kelly 1/4 sugerido: ${quarterKellyStakePct}% da banca.`
      : `Proteção Recorrente Ativa: aguardar coerência mínima ≥ ${strategies.corteMinimoPct}% antes de expor 1× da banca.`;

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const computeLatencyMs = Number(Math.max(0.01, t1 - t0).toFixed(2));

  return {
    qScore,
    status,
    statusLabel,
    phaseCoherencePct,
    entropyBits,
    orderIndexPct,
    markovEdgeLabel: markov.edgeLabel,
    avgDiceMargin,
    quarterKellyStakePct,
    amplitudes,
    horizonSimulation: {
      trajectories,
      horizonHands,
      positiveHorizonPct,
      expectedNetUnits,
      p95DrawdownUnits,
      flatStakeLabel: 'Mão Fixa 1× Recorrente (Sem Martingale)',
    },
    recurrentDirective,
    computeLatencyMs,
  };
}
