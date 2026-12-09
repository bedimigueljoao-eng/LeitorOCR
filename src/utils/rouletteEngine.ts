export type RouletteColor = 'green' | 'red' | 'black';
export type StrategyProfile = 'neighbors' | 'sectors' | 'balanced';

export type SuggestedColor = 'Vermelho' | 'Preto';
export type SuggestedParity = 'Par' | 'Ímpar';
export type SuggestedHalf = '1–18 (Baixo)' | '19–36 (Alto)';
export type SignalConfidenceTier = 'Baixa' | 'Média' | 'Alta';

export interface FieldPredictionMeta {
  marketKey: string;
  strategyLabel: string;
  backtestRatePct: number;
  expectedPct: number;
  confidenceScore: number;
  confidenceTier: SignalConfidenceTier;
}

export interface FieldSuggestions {
  color: SuggestedColor;
  colorReason: string;
  parity: SuggestedParity;
  parityReason: string;
  half: SuggestedHalf;
  halfReason: string;
  dozenIndex: 1 | 2 | 3;
  dozenLabel: string;
  dozenReason: string;
  columnIndex: 1 | 2 | 3;
  columnLabel: string;
  columnReason: string;
  anchorNumber: number;
  neighbors: number[];
  sectorName: string;
  dualDozenLabel?: string;
  dualColumnLabel?: string;
  dominantWheelJump?: number | null;
  fieldMeta?: FieldPredictionMeta[];
}

export interface MarketEvaluation {
  market: string;
  predicted: string;
  actual: string;
  hit: boolean;
}

export interface RoundEvaluation {
  spinIndex: number;
  actualNumber: number;
  actualColor: RouletteColor;
  markets: MarketEvaluation[];
  hitsCount: number;
  totalMarkets: number;
}

export interface MarketAccuracy {
  market: string;
  hits: number;
  misses: number;
  attempts: number;
  ratePct: number;
  errorRatePct: number;
  expectedRandomPct: number;
}

export interface AccuracySummary {
  evaluatedRounds: number;
  totalHits: number;
  totalMisses: number;
  totalAttempts: number;
  overallRatePct: number;
  overallErrorRatePct: number;
  levelLabel: string;
  byMarket: MarketAccuracy[];
  lastRound: RoundEvaluation | null;
  recentRounds: RoundEvaluation[];
  tableHistoryRounds: number;
  tableHistoryHits: number;
  tableHistoryAttempts: number;
  tableHistoryRatePct: number;
}

export interface RouletteAnalysis {
  totalSpins: number;
  lastNumber: number | null;
  recommendedAnchor: number;
  neighbors: number[];
  recommendedSector: {
    name: string;
    numbers: number[];
    hitRatePct: number;
  };
  dozens: {
    index: 1 | 2 | 3;
    label: string;
    shortLabel: string;
    delay: number;
    count: number;
  }[];
  columns: {
    index: 1 | 2 | 3;
    label: string;
    delay: number;
    count: number;
  }[];
  outsideStats: {
    redPct: number;
    blackPct: number;
    greenPct: number;
    evenPct: number;
    oddPct: number;
    lowPct: number;
    highPct: number;
  };
  hotNumbers: { number: number; count: number }[];
  coldNumbers: { number: number; count: number }[];
  learnedFollowups: { number: number; count: number }[];
  suggestedChips: number[];
  coveragePct: number;
  stakePerUnitAoa: number;
  totalRoundStakeAoa: number;
  fieldSuggestions: FieldSuggestions;
  accuracy: AccuracySummary;
}

export const WHEEL_ORDER: number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const WHEEL_POS = new Int8Array(37);
WHEEL_ORDER.forEach((num, idx) => {
  WHEEL_POS[num] = idx;
});

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export const VOISINS_NUMBERS = [
  22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25,
];
export const TIERS_NUMBERS = [27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33];
export const ORPHELINS_NUMBERS = [1, 20, 14, 31, 9, 17, 34, 6];

const VOISINS_SET = new Set(VOISINS_NUMBERS);
const TIERS_SET = new Set(TIERS_NUMBERS);
const ORPHELINS_SET = new Set(ORPHELINS_NUMBERS);

export const INITIAL_SCREENSHOT_SPINS: number[] = [
  0, 28, 9, 17, 12, 3, 30, 25, 20, 2, 32, 12, 28,
];

export function getRouletteColor(num: number): RouletteColor {
  if (num === 0) return 'green';
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

export function getWheelNeighbors(anchor: number, radius = 2): number[] {
  const idx = anchor >= 0 && anchor <= 36 ? WHEEL_POS[anchor] : -1;
  if (idx === -1) return [anchor];
  const result: number[] = [];
  for (let offset = -radius; offset <= radius; offset++) {
    const pos = ((idx + offset) % 37 + 37) % 37;
    result.push(WHEEL_ORDER[pos]);
  }
  return result;
}

export function getDozenOf(num: number): 0 | 1 | 2 | 3 {
  if (num === 0) return 0;
  if (num <= 12) return 1;
  if (num <= 24) return 2;
  return 3;
}

export function getColumnOf(num: number): 0 | 1 | 2 | 3 {
  if (num === 0) return 0;
  return (((num - 1) % 3) + 1) as 1 | 2 | 3;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function tierFromScore(score: number): SignalConfidenceTier {
  if (score >= 68) return 'Alta';
  if (score >= 46) return 'Média';
  return 'Baixa';
}

// Lookup rápido de paridade, cor e metade: 0 = zero, 1 = lado A, 2 = lado B
function getBinarySide(num: number, kind: 'color' | 'parity' | 'half'): 0 | 1 | 2 {
  if (num === 0) return 0;
  if (kind === 'color') return RED_NUMBERS.has(num) ? 1 : 2;
  if (kind === 'parity') return num % 2 === 0 ? 1 : 2;
  return num <= 18 ? 1 : 2;
}

function predictBinaryStrategy(
  spinsNewestFirst: number[],
  startIdx: number,
  kind: 'color' | 'parity' | 'half',
  mode: 0 | 1 | 2 | 3
): 1 | 2 {
  const len = spinsNewestFirst.length - startIdx;
  if (len <= 0) return 1;

  const first = getBinarySide(spinsNewestFirst[startIdx], kind);
  let streak = 0;
  if (first !== 0) {
    for (let i = startIdx; i < spinsNewestFirst.length; i++) {
      if (getBinarySide(spinsNewestFirst[i], kind) === first) streak++;
      else break;
    }
  }

  let c1 = 0;
  let c2 = 0;
  const winLimit = Math.min(spinsNewestFirst.length, startIdx + 14);
  for (let i = startIdx; i < winLimit; i++) {
    const s = getBinarySide(spinsNewestFirst[i], kind);
    if (s === 1) c1++;
    else if (s === 2) c2++;
  }

  if (mode === 0) {
    // Reversão à média / quebra de sequência
    if (streak >= 2 && first !== 0) return first === 1 ? 2 : 1;
    return c1 <= c2 ? 1 : 2;
  }

  if (mode === 1) {
    // Momentum / surf na tendência recente
    if (streak >= 2 && first !== 0) return first;
    return c1 >= c2 ? 1 : 2;
  }

  if (mode === 2) {
    // Markov 1ª ordem: o que mais saiu após o estado atual
    if (first !== 0) {
      let trans1 = 0;
      let trans2 = 0;
      const maxScan = Math.min(spinsNewestFirst.length, startIdx + 65);
      for (let i = startIdx + 1; i < maxScan; i++) {
        const prev = getBinarySide(spinsNewestFirst[i], kind);
        if (prev === first) {
          const next = getBinarySide(spinsNewestFirst[i - 1], kind);
          if (next === 1) trans1++;
          else if (next === 2) trans2++;
        }
      }
      if (trans1 !== trans2) return trans1 > trans2 ? 1 : 2;
    }
    return c1 <= c2 ? 1 : 2;
  }

  // Modo 3: Fluxo exponencial ponderado (recência forte)
  let ema1 = 0;
  let ema2 = 0;
  let w = 1.0;
  const emaLimit = Math.min(spinsNewestFirst.length, startIdx + 20);
  for (let i = startIdx; i < emaLimit; i++) {
    const s = getBinarySide(spinsNewestFirst[i], kind);
    if (s === 1) ema1 += w;
    else if (s === 2) ema2 += w;
    w *= 0.86;
  }
  return ema1 <= ema2 ? 1 : 2;
}

function selectAdaptiveBinaryMarket(
  spinsNewestFirst: number[],
  kind: 'color' | 'parity' | 'half',
  labelA: string,
  labelB: string,
  marketKey: string
): {
  chosenSide: 1 | 2;
  reason: string;
  meta: FieldPredictionMeta;
} {
  const total = spinsNewestFirst.length;
  const modes: Array<{ id: 0 | 1 | 2 | 3; name: string }> = [
    { id: 0, name: 'Reversão' },
    { id: 1, name: 'Tendência' },
    { id: 2, name: 'Alternância/Markov' },
    { id: 3, name: 'Fluxo Recente' },
  ];

  // Walk-forward nos últimos até 32 giros (previsão fora da amostra)
  const evalSteps = total >= 10 ? Math.min(32, total - 5) : 0;
  let bestMode = modes[0];
  let bestAdjRate = -1;
  let bestRawRate = 48.65;

  if (evalSteps >= 4) {
    for (const m of modes) {
      let hits = 0;
      let attempts = 0;
      let recent10Hits = 0;
      let recent10Att = 0;
      for (let t = 0; t < evalSteps; t++) {
        const actual = getBinarySide(spinsNewestFirst[t], kind);
        const pred = predictBinaryStrategy(spinsNewestFirst, t + 1, kind, m.id);
        attempts++;
        const hit = actual === pred;
        if (hit) hits++;
        if (t < 10) {
          recent10Att++;
          if (hit) recent10Hits++;
        }
      }
      // Suavização bayesiana (prior = 48.65% com peso 6) + recência nos últimos 10
      const smoothed = (hits + 6 * 0.4865) / (attempts + 6);
      const recentRate = recent10Att > 0 ? recent10Hits / recent10Att : smoothed;
      const combined = smoothed * 0.65 + recentRate * 0.35;
      if (combined > bestAdjRate) {
        bestAdjRate = combined;
        bestMode = m;
        bestRawRate = (hits / attempts) * 100;
      }
    }
  }

  const chosenSide = predictBinaryStrategy(spinsNewestFirst, 0, kind, bestMode.id);
  const chosenLabel = chosenSide === 1 ? labelA : labelB;

  // Mede atraso, sequência e contagem recente para explicação e confiança
  let delay = 0;
  for (let i = 0; i < total; i++) {
    if (getBinarySide(spinsNewestFirst[i], kind) === chosenSide) break;
    delay++;
  }
  const first = total > 0 ? getBinarySide(spinsNewestFirst[0], kind) : 0;
  let oppStreak = 0;
  if (first !== 0 && first !== chosenSide) {
    for (let i = 0; i < total; i++) {
      if (getBinarySide(spinsNewestFirst[i], kind) === first) oppStreak++;
      else break;
    }
  }

  let recentA = 0;
  let recentB = 0;
  const win14 = Math.min(total, 14);
  for (let i = 0; i < win14; i++) {
    const s = getBinarySide(spinsNewestFirst[i], kind);
    if (s === 1) recentA++;
    else if (s === 2) recentB++;
  }

  const sampleFactor = clamp(total / 35, 0.35, 1.0);
  const wfEdge = bestRawRate - 48.65;
  const pressure = delay * 5.2 + oppStreak * 3.8;
  const confidenceScore = Math.round(
    clamp((40 + pressure + Math.max(-8, wfEdge * 1.15)) * sampleFactor, 18, 93)
  );

  const reason =
    evalSteps >= 4
      ? `${bestMode.name} (${bestRawRate.toFixed(0)}% em ${evalSteps}g) · ${recentA}/${recentB} (14g)`
      : oppStreak >= 3
      ? `Quebra após ${oppStreak} seguidos`
      : `Equilíbrio recente (${recentA}/${recentB})`;

  return {
    chosenSide,
    reason,
    meta: {
      marketKey,
      strategyLabel: `${bestMode.name} → ${chosenLabel}`,
      backtestRatePct: Number(bestRawRate.toFixed(1)),
      expectedPct: 48.65,
      confidenceScore,
      confidenceTier: tierFromScore(confidenceScore),
    },
  };
}

function predictTernaryStrategy(
  spinsNewestFirst: number[],
  startIdx: number,
  kind: 'dozen' | 'column',
  mode: 0 | 1 | 2
): 1 | 2 | 3 {
  const getCat = kind === 'dozen' ? getDozenOf : getColumnOf;
  const delays = [0, 0, 0];
  const counts18 = [0, 0, 0];
  const found = [false, false, false];
  const total = spinsNewestFirst.length;

  for (let i = startIdx; i < total; i++) {
    const c = getCat(spinsNewestFirst[i]);
    if (c >= 1 && c <= 3) {
      if (!found[c - 1]) {
        delays[c - 1] = i - startIdx;
        found[c - 1] = true;
      }
      if (i - startIdx < 18) counts18[c - 1]++;
    }
  }
  for (let k = 0; k < 3; k++) {
    if (!found[k]) delays[k] = total - startIdx;
  }

  if (mode === 0) {
    // Maior atraso
    let best = 0;
    if (delays[1] > delays[best]) best = 1;
    if (delays[2] > delays[best]) best = 2;
    return (best + 1) as 1 | 2 | 3;
  }

  if (mode === 1) {
    // Mais quente nos últimos 18 giros
    let best = 0;
    if (counts18[1] > counts18[best]) best = 1;
    if (counts18[2] > counts18[best]) best = 2;
    return (best + 1) as 1 | 2 | 3;
  }

  // Modo 2: Transição Markov após a categoria atual
  const lastCat = startIdx < total ? getCat(spinsNewestFirst[startIdx]) : 0;
  if (lastCat >= 1 && lastCat <= 3) {
    const trans = [0, 0, 0];
    const limit = Math.min(total, startIdx + 80);
    for (let i = startIdx + 1; i < limit; i++) {
      if (getCat(spinsNewestFirst[i]) === lastCat) {
        const next = getCat(spinsNewestFirst[i - 1]);
        if (next >= 1 && next <= 3) trans[next - 1]++;
      }
    }
    let best = 0;
    if (trans[1] > trans[best]) best = 1;
    if (trans[2] > trans[best]) best = 2;
    if (trans[best] > 0) return (best + 1) as 1 | 2 | 3;
  }

  let best = 0;
  if (delays[1] > delays[best]) best = 1;
  if (delays[2] > delays[best]) best = 2;
  return (best + 1) as 1 | 2 | 3;
}

function selectAdaptiveTernaryMarket(
  spinsNewestFirst: number[],
  kind: 'dozen' | 'column',
  marketKey: string
): {
  chosenIndex: 1 | 2 | 3;
  secondIndex: 1 | 2 | 3;
  strategyName: string;
  backtestRatePct: number;
  confidenceScore: number;
  reasonSuffix: string;
} {
  const total = spinsNewestFirst.length;
  const modes: Array<{ id: 0 | 1 | 2; name: string }> = [
    { id: 0, name: 'Atraso' },
    { id: 1, name: 'Quente (18g)' },
    { id: 2, name: 'Transição Markov' },
  ];
  const getCat = kind === 'dozen' ? getDozenOf : getColumnOf;

  const evalSteps = total >= 10 ? Math.min(34, total - 5) : 0;
  let bestMode = modes[0];
  let bestAdj = -1;
  let bestRawPct = 32.43;

  if (evalSteps >= 4) {
    for (const m of modes) {
      let hits = 0;
      let attempts = 0;
      let r10Hits = 0;
      let r10Att = 0;
      for (let t = 0; t < evalSteps; t++) {
        const actual = getCat(spinsNewestFirst[t]);
        const pred = predictTernaryStrategy(spinsNewestFirst, t + 1, kind, m.id);
        attempts++;
        const hit = actual === pred;
        if (hit) hits++;
        if (t < 10) {
          r10Att++;
          if (hit) r10Hits++;
        }
      }
      const smoothed = (hits + 6 * 0.3243) / (attempts + 6);
      const recentRate = r10Att > 0 ? r10Hits / r10Att : smoothed;
      const combined = smoothed * 0.65 + recentRate * 0.35;
      if (combined > bestAdj) {
        bestAdj = combined;
        bestMode = m;
        bestRawPct = (hits / attempts) * 100;
      }
    }
  }

  const chosenIndex = predictTernaryStrategy(spinsNewestFirst, 0, kind, bestMode.id);

  // Rank dos outros 2 para cobertura dupla (64.9%)
  const counts = [0, 0, 0];
  const delays = [0, 0, 0];
  const found = [false, false, false];
  for (let i = 0; i < total; i++) {
    const c = getCat(spinsNewestFirst[i]);
    if (c >= 1 && c <= 3) {
      if (i < 24) counts[c - 1]++;
      if (!found[c - 1]) {
        delays[c - 1] = i;
        found[c - 1] = true;
      }
    }
  }
  let secondIndex: 1 | 2 | 3 = chosenIndex === 1 ? 2 : 1;
  let bestSecondScore = -1;
  for (const idx of [1, 2, 3] as const) {
    if (idx === chosenIndex) continue;
    const sc = counts[idx - 1] * 1.1 + delays[idx - 1] * 0.5;
    if (sc > bestSecondScore) {
      bestSecondScore = sc;
      secondIndex = idx;
    }
  }

  const chosenDelay = found[chosenIndex - 1] ? delays[chosenIndex - 1] : total;
  const sampleFactor = clamp(total / 36, 0.35, 1.0);
  const wfEdge = bestRawPct - 32.43;
  const confidenceScore = Math.round(
    clamp((34 + chosenDelay * 4.4 + Math.max(-6, wfEdge * 1.3)) * sampleFactor, 16, 91)
  );

  return {
    chosenIndex,
    secondIndex,
    strategyName: bestMode.name,
    backtestRatePct: Number(bestRawPct.toFixed(1)),
    confidenceScore,
    reasonSuffix:
      evalSteps >= 4
        ? `${bestMode.name} (${bestRawPct.toFixed(0)}% em ${evalSteps}g) · ${chosenDelay}g atraso`
        : `${chosenDelay} giros sem sair`,
  };
}

function predictAnchorByMode(
  spinsNewestFirst: number[],
  startIdx: number,
  mode: 0 | 1 | 2
): { anchor: number; dominantJump: number | null } {
  const total = spinsNewestFirst.length;
  const last = startIdx < total ? spinsNewestFirst[startIdx] : 0;

  if (mode === 0) {
    // Kernel físico na roda com decaimento exponencial
    const wheelScores = new Float64Array(37);
    const limit = Math.min(total, startIdx + 36);
    let weight = 1.0;
    for (let i = startIdx; i < limit; i++) {
      const n = spinsNewestFirst[i];
      if (n >= 0 && n <= 36) {
        const pos = WHEEL_POS[n];
        wheelScores[n] += 1.35 * weight;
        wheelScores[WHEEL_ORDER[(pos + 1) % 37]] += 0.65 * weight;
        wheelScores[WHEEL_ORDER[(pos + 36) % 37]] += 0.65 * weight;
        wheelScores[WHEEL_ORDER[(pos + 2) % 37]] += 0.28 * weight;
        wheelScores[WHEEL_ORDER[(pos + 35) % 37]] += 0.28 * weight;
      }
      weight *= 0.92;
    }
    let bestNum = last;
    let bestVal = -1;
    for (let n = 0; n <= 36; n++) {
      if (wheelScores[n] > bestVal) {
        bestVal = wheelScores[n];
        bestNum = n;
      }
    }
    return { anchor: bestNum, dominantJump: null };
  }

  if (mode === 1) {
    // Salto físico na roda (ritmo / assinatura do dealer)
    const jumpScores = new Float64Array(37);
    const limit = Math.min(total, startIdx + 70);
    let weight = 1.0;
    let pairs = 0;
    for (let i = startIdx + 1; i < limit; i++) {
      const prev = spinsNewestFirst[i];
      const next = spinsNewestFirst[i - 1];
      if (prev >= 0 && prev <= 36 && next >= 0 && next <= 36) {
        const delta = (WHEEL_POS[next] - WHEEL_POS[prev] + 37) % 37;
        jumpScores[delta] += 1.2 * weight;
        jumpScores[(delta + 1) % 37] += 0.65 * weight;
        jumpScores[(delta + 36) % 37] += 0.65 * weight;
        jumpScores[(delta + 2) % 37] += 0.25 * weight;
        jumpScores[(delta + 35) % 37] += 0.25 * weight;
        pairs++;
      }
      weight *= 0.95;
    }
    if (pairs >= 4 && last >= 0 && last <= 36) {
      let bestDelta = 0;
      let bestScore = -1;
      for (let d = 0; d < 37; d++) {
        if (jumpScores[d] > bestScore) {
          bestScore = jumpScores[d];
          bestDelta = d;
        }
      }
      const projectedPos = (WHEEL_POS[last] + bestDelta) % 37;
      return { anchor: WHEEL_ORDER[projectedPos], dominantJump: bestDelta };
    }
  }

  // Modo 2: Transição Markov do último número + vizinhos
  const transScores = new Float64Array(37);
  const limit = Math.min(total, startIdx + 120);
  for (let i = startIdx + 1; i < limit; i++) {
    if (spinsNewestFirst[i] === last) {
      const next = spinsNewestFirst[i - 1];
      if (next >= 0 && next <= 36) {
        const pos = WHEEL_POS[next];
        transScores[next] += 1.5;
        transScores[WHEEL_ORDER[(pos + 1) % 37]] += 0.6;
        transScores[WHEEL_ORDER[(pos + 36) % 37]] += 0.6;
      }
    }
  }
  let best = last;
  let bestVal = 0;
  for (let n = 0; n <= 36; n++) {
    if (transScores[n] > bestVal) {
      bestVal = transScores[n];
      best = n;
    }
  }
  if (bestVal > 0) return { anchor: best, dominantJump: null };
  return predictAnchorByMode(spinsNewestFirst, startIdx, 0);
}

/**
 * Gera a sugestão adaptativa para TODOS os campos da mesa usando um histórico (mais recente em index 0).
 */
export function computeFieldSuggestions(
  spinsNewestFirst: number[],
  profile: StrategyProfile = 'neighbors'
): {
  suggestions: FieldSuggestions;
  suggestedChips: number[];
  topSector: { name: string; numbers: number[]; hitRatePct: number };
  dozens: { index: 1 | 2 | 3; label: string; shortLabel: string; delay: number; count: number }[];
  columns: { index: 1 | 2 | 3; label: string; delay: number; count: number }[];
  hotNumbers: { number: number; count: number }[];
  coldNumbers: { number: number; count: number }[];
  learnedFollowups: { number: number; count: number }[];
} {
  const total = spinsNewestFirst.length;
  const freq = new Array<number>(37).fill(0);
  for (const n of spinsNewestFirst) {
    if (n >= 0 && n <= 36) freq[n]++;
  }

  const last = total > 0 ? spinsNewestFirst[0] : 0;

  // Transições aprendidas: o que costuma sair após o número atual
  const transitions = new Array<number>(37).fill(0);
  for (let i = 1; i < total; i++) {
    const prev = spinsNewestFirst[i];
    const next = spinsNewestFirst[i - 1];
    if (prev === last && next >= 0 && next <= 36) {
      transitions[next]++;
    }
  }

  const learnedFollowups = Array.from({ length: 37 }, (_, n) => ({
    number: n,
    count: transitions[n],
  }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  // 1) Seleção Walk-Forward para âncora e vizinhos ±2 (Kernel Roda vs Salto do Dealer vs Markov)
  const wheelEvalSteps = total >= 12 ? Math.min(34, total - 7) : 0;
  const wheelModes: Array<{ id: 0 | 1 | 2; name: string }> = [
    { id: 0, name: 'Zona Quente da Roda' },
    { id: 1, name: 'Salto Físico da Roda' },
    { id: 2, name: 'Pós-Número (Markov)' },
  ];
  let bestWheelMode = wheelModes[0];
  let bestWheelAdj = -1;
  let bestWheelRawPct = 13.51;

  if (wheelEvalSteps >= 4) {
    for (const wm of wheelModes) {
      let hits = 0;
      let attempts = 0;
      for (let t = 0; t < wheelEvalSteps; t++) {
        const actual = spinsNewestFirst[t];
        const pred = predictAnchorByMode(spinsNewestFirst, t + 1, wm.id);
        const posA = WHEEL_POS[pred.anchor];
        const posB = actual >= 0 && actual <= 36 ? WHEEL_POS[actual] : -99;
        const diff = Math.abs(posA - posB);
        const wheelDist = Math.min(diff, 37 - diff);
        attempts++;
        if (wheelDist <= 2) hits++;
      }
      const smoothed = (hits + 6 * 0.1351) / (attempts + 6);
      if (smoothed > bestWheelAdj) {
        bestWheelAdj = smoothed;
        bestWheelMode = wm;
        bestWheelRawPct = (hits / attempts) * 100;
      }
    }
  }

  const anchorRes = predictAnchorByMode(spinsNewestFirst, 0, bestWheelMode.id);
  const anchor = anchorRes.anchor;
  const neighbors = getWheelNeighbors(anchor, 2);

  // Detecta também o salto dominante atual para exibir na UI
  const jumpRes = predictAnchorByMode(spinsNewestFirst, 0, 1);
  const dominantWheelJump = jumpRes.dominantJump;

  // 2) Setores físicos (avalia janela quente vs setor atrasado)
  const recentWindow = spinsNewestFirst.slice(0, 24);
  const sectors = [
    { name: 'Voisins du Zéro', numbers: VOISINS_NUMBERS, set: VOISINS_SET },
    { name: 'Tiers du Cylindre', numbers: TIERS_NUMBERS, set: TIERS_SET },
    { name: 'Orphelins', numbers: ORPHELINS_NUMBERS, set: ORPHELINS_SET },
  ].map((s) => {
    const hits = recentWindow.filter((n) => s.set.has(n)).length;
    const hitRatePct = recentWindow.length > 0 ? (hits / recentWindow.length) * 100 : 0;
    const expectedPct = (s.numbers.length / 37) * 100;
    const delayIdx = spinsNewestFirst.findIndex((n) => s.set.has(n));
    const delay = delayIdx === -1 ? total : delayIdx;
    return {
      name: s.name,
      numbers: s.numbers,
      hitRatePct,
      expectedPct,
      delay,
      normalizedLift: hitRatePct - expectedPct + delay * 1.4,
    };
  });
  sectors.sort((a, b) => b.normalizedLift - a.normalizedLift);
  const topSector = sectors[0];

  // 3) Dúzias e Colunas com seleção Walk-Forward adaptativa + Dupla Cobertura (64.9%)
  const dozens = ([1, 2, 3] as const).map((dz) => {
    const delayIdx = spinsNewestFirst.findIndex((n) => getDozenOf(n) === dz);
    const count = spinsNewestFirst.filter((n) => getDozenOf(n) === dz).length;
    const label =
      dz === 1 ? '1ª Dúzia (1–12)' : dz === 2 ? '2ª Dúzia (13–24)' : '3ª Dúzia (25–36)';
    const shortLabel = dz === 1 ? '1st 12' : dz === 2 ? '2nd 12' : '3rd 12';
    return {
      index: dz,
      label,
      shortLabel,
      delay: delayIdx === -1 ? total : delayIdx,
      count,
    };
  });
  const dozenAdaptive = selectAdaptiveTernaryMarket(spinsNewestFirst, 'dozen', 'Dúzias (Blocos)');
  const chosenDozen = dozens[dozenAdaptive.chosenIndex - 1];
  const secondDozen = dozens[dozenAdaptive.secondIndex - 1];
  const dualDozenLabel = `${Math.min(chosenDozen.index, secondDozen.index)}ª + ${Math.max(
    chosenDozen.index,
    secondDozen.index
  )}ª Dúzia (64.9%)`;

  const columns = ([1, 2, 3] as const).map((col) => {
    const delayIdx = spinsNewestFirst.findIndex((n) => getColumnOf(n) === col);
    const count = spinsNewestFirst.filter((n) => getColumnOf(n) === col).length;
    return {
      index: col,
      label: `Coluna ${col}`,
      delay: delayIdx === -1 ? total : delayIdx,
      count,
    };
  });
  const colAdaptive = selectAdaptiveTernaryMarket(spinsNewestFirst, 'column', 'Colunas (2to1)');
  const chosenColumn = columns[colAdaptive.chosenIndex - 1];
  const secondColumn = columns[colAdaptive.secondIndex - 1];
  const dualColumnLabel = `Col ${Math.min(chosenColumn.index, secondColumn.index)} + Col ${Math.max(
    chosenColumn.index,
    secondColumn.index
  )} (64.9%)`;

  // 4) Mercados Binários com Walk-Forward Adaptativo (Cor, Paridade, Força)
  const colorSel = selectAdaptiveBinaryMarket(
    spinsNewestFirst,
    'color',
    'Vermelho',
    'Preto',
    'Vermelho / Preto'
  );
  const suggestedColor: SuggestedColor = colorSel.chosenSide === 1 ? 'Vermelho' : 'Preto';

  const paritySel = selectAdaptiveBinaryMarket(
    spinsNewestFirst,
    'parity',
    'Par',
    'Ímpar',
    'Par / Ímpar'
  );
  const suggestedParity: SuggestedParity = paritySel.chosenSide === 1 ? 'Par' : 'Ímpar';

  const halfSel = selectAdaptiveBinaryMarket(
    spinsNewestFirst,
    'half',
    '1–18 (Baixo)',
    '19–36 (Alto)',
    '1–18 / 19–36'
  );
  const suggestedHalf: SuggestedHalf =
    halfSel.chosenSide === 1 ? '1–18 (Baixo)' : '19–36 (Alto)';

  const hotNumbers = Array.from({ length: 37 }, (_, n) => ({
    number: n,
    count: freq[n],
  }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const coldNumbers = Array.from({ length: 37 }, (_, n) => ({
    number: n,
    count: freq[n],
  }))
    .sort((a, b) => a.count - b.count)
    .slice(0, 6);

  // Fichas sugeridas mesclando âncora ±2 + salto físico + transições aprendidas
  let suggestedChips: number[];
  if (profile === 'neighbors') {
    const jumpAnchor = jumpRes.anchor;
    const extraJump = getWheelNeighbors(jumpAnchor, 1);
    suggestedChips = Array.from(
      new Set([
        ...neighbors,
        ...learnedFollowups.slice(0, 2).map((x) => x.number),
        ...extraJump.slice(0, 2),
      ])
    ).slice(0, 8);
  } else if (profile === 'sectors') {
    suggestedChips = topSector.numbers.slice(0, 8);
  } else {
    const hotTop = hotNumbers.slice(0, 3).map((x) => x.number);
    suggestedChips = Array.from(new Set([...neighbors.slice(0, 4), ...hotTop, 0])).slice(0, 8);
  }

  const sampleFactor = clamp(total / 36, 0.35, 1.0);
  const wheelConfidence = Math.round(
    clamp((34 + (bestWheelRawPct - 13.51) * 1.9 + learnedFollowups.length * 4) * sampleFactor, 18, 90)
  );
  const sectorConfidence = Math.round(
    clamp((36 + (topSector.hitRatePct - topSector.expectedPct) * 1.5 + topSector.delay * 2.5) * sampleFactor, 18, 88)
  );

  const fieldMeta: FieldPredictionMeta[] = [
    colorSel.meta,
    paritySel.meta,
    halfSel.meta,
    {
      marketKey: 'Dúzias (Blocos)',
      strategyLabel: `${dozenAdaptive.strategyName} → ${chosenDozen.label}`,
      backtestRatePct: dozenAdaptive.backtestRatePct,
      expectedPct: 32.43,
      confidenceScore: dozenAdaptive.confidenceScore,
      confidenceTier: tierFromScore(dozenAdaptive.confidenceScore),
    },
    {
      marketKey: 'Colunas (2to1)',
      strategyLabel: `${colAdaptive.strategyName} → ${chosenColumn.label}`,
      backtestRatePct: colAdaptive.backtestRatePct,
      expectedPct: 32.43,
      confidenceScore: colAdaptive.confidenceScore,
      confidenceTier: tierFromScore(colAdaptive.confidenceScore),
    },
    {
      marketKey: 'Setor da Roda',
      strategyLabel: `Densidade/Atraso → ${topSector.name}`,
      backtestRatePct: Number(topSector.hitRatePct.toFixed(1)),
      expectedPct: Number(topSector.expectedPct.toFixed(1)),
      confidenceScore: sectorConfidence,
      confidenceTier: tierFromScore(sectorConfidence),
    },
    {
      marketKey: 'Vizinhos (±2)',
      strategyLabel: `${bestWheelMode.name} → Âncora ${anchor}`,
      backtestRatePct: Number(bestWheelRawPct.toFixed(1)),
      expectedPct: 13.51,
      confidenceScore: wheelConfidence,
      confidenceTier: tierFromScore(wheelConfidence),
    },
  ];

  return {
    suggestions: {
      color: suggestedColor,
      colorReason: colorSel.reason,
      parity: suggestedParity,
      parityReason: paritySel.reason,
      half: suggestedHalf,
      halfReason: halfSel.reason,
      dozenIndex: chosenDozen.index,
      dozenLabel: chosenDozen.label,
      dozenReason: dozenAdaptive.reasonSuffix,
      columnIndex: chosenColumn.index,
      columnLabel: chosenColumn.label,
      columnReason: colAdaptive.reasonSuffix,
      anchorNumber: anchor,
      neighbors,
      sectorName: topSector.name,
      dualDozenLabel,
      dualColumnLabel,
      dominantWheelJump,
      fieldMeta,
    },
    suggestedChips,
    topSector: {
      name: topSector.name,
      numbers: topSector.numbers,
      hitRatePct: topSector.hitRatePct,
    },
    dozens,
    columns,
    hotNumbers,
    coldNumbers,
    learnedFollowups,
  };
}

/**
 * Avalia passo a passo (walk-forward) o nível de acerto real em todos os campos:
 * para cada giro i, usa apenas os giros anteriores a i para prever e testa se acertou em i.
 */
export function evaluateAccuracy(
  sessionSpinsNewestFirst: number[],
  profile: StrategyProfile = 'neighbors',
  learnedPriorSpinsNewestFirst: number[] = []
): AccuracySummary {
  const emptyMarkets: MarketAccuracy[] = [
    { market: 'Vermelho / Preto', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 48.6 },
    { market: 'Par / Ímpar', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 48.6 },
    { market: '1–18 / 19–36', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 48.6 },
    { market: 'Dúzias (Blocos)', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 32.4 },
    { market: 'Colunas (2to1)', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 32.4 },
    { market: 'Vizinhos (±2)', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 13.5 },
    { market: 'Setor da Roda', hits: 0, misses: 0, attempts: 0, ratePct: 0, errorRatePct: 0, expectedRandomPct: 32.4 },
  ];

  // Backtest imediato sobre o histórico já lido da mesa (até últimas 40 rodadas)
  let tableHistoryRounds = 0;
  let tableHistoryHits = 0;
  let tableHistoryAttempts = 0;
  if (learnedPriorSpinsNewestFirst.length >= 4) {
    const tableChrono = [...learnedPriorSpinsNewestFirst.slice(0, 40)].reverse();
    for (let i = 1; i < tableChrono.length; i++) {
      const priorNewestFirst = tableChrono.slice(0, i).reverse();
      const { suggestions, topSector } = computeFieldSuggestions(priorNewestFirst, profile);
      const actual = tableChrono[i];
      const actualColor = getRouletteColor(actual);
      const hitsArr = [
        (suggestions.color === 'Vermelho' && actualColor === 'red') ||
          (suggestions.color === 'Preto' && actualColor === 'black'),
        actual !== 0 &&
          ((suggestions.parity === 'Par' && actual % 2 === 0) ||
            (suggestions.parity === 'Ímpar' && actual % 2 === 1)),
        actual !== 0 &&
          ((suggestions.half.startsWith('1–18') && actual <= 18) ||
            (suggestions.half.startsWith('19–36') && actual >= 19)),
        getDozenOf(actual) === suggestions.dozenIndex,
        getColumnOf(actual) === suggestions.columnIndex,
        suggestions.neighbors.includes(actual),
        topSector.numbers.includes(actual),
      ];
      tableHistoryRounds++;
      tableHistoryAttempts += hitsArr.length;
      tableHistoryHits += hitsArr.filter(Boolean).length;
    }
  }
  const tableHistoryRatePct =
    tableHistoryAttempts > 0 ? (tableHistoryHits / tableHistoryAttempts) * 100 : 0;

  if (sessionSpinsNewestFirst.length === 0) {
    return {
      evaluatedRounds: 0,
      totalHits: 0,
      totalMisses: 0,
      totalAttempts: 0,
      overallRatePct: 0,
      overallErrorRatePct: 0,
      levelLabel:
        learnedPriorSpinsNewestFirst.length > 0
          ? 'Sessão zerada (aprendizagem preservada)'
          : 'Sessão virgem (aguardando 1ª jogada)',
      byMarket: emptyMarkets,
      lastRound: null,
      recentRounds: [],
      tableHistoryRounds,
      tableHistoryHits,
      tableHistoryAttempts,
      tableHistoryRatePct,
    };
  }

  // Ordem cronológica da sessão atual: oldest -> newest (avalia últimas 200 rodadas)
  const boundedSession = sessionSpinsNewestFirst.slice(0, 200);
  const sessionChronological = [...boundedSession].reverse();

  const marketStats = [
    { market: 'Vermelho / Preto', hits: 0, attempts: 0, expectedRandomPct: 48.6 },
    { market: 'Par / Ímpar', hits: 0, attempts: 0, expectedRandomPct: 48.6 },
    { market: '1–18 / 19–36', hits: 0, attempts: 0, expectedRandomPct: 48.6 },
    { market: 'Dúzias (Blocos)', hits: 0, attempts: 0, expectedRandomPct: 32.4 },
    { market: 'Colunas (2to1)', hits: 0, attempts: 0, expectedRandomPct: 32.4 },
    { market: 'Vizinhos (±2)', hits: 0, attempts: 0, expectedRandomPct: 13.5 },
    { market: 'Setor da Roda', hits: 0, attempts: 0, expectedRandomPct: 32.4 },
  ];

  const roundEvaluations: RoundEvaluation[] = [];

  for (let i = 0; i < sessionChronological.length; i++) {
    const priorSessionNewestFirst = sessionChronological.slice(0, i).reverse();
    const combinedPriorNewestFirst = [
      ...priorSessionNewestFirst,
      ...learnedPriorSpinsNewestFirst,
    ].slice(0, 200);

    if (combinedPriorNewestFirst.length === 0) {
      continue;
    }

    const { suggestions, topSector } = computeFieldSuggestions(combinedPriorNewestFirst, profile);
    const actual = sessionChronological[i];
    const actualColor = getRouletteColor(actual);

    const colorActualLabel =
      actualColor === 'green' ? 'Zero (0)' : actualColor === 'red' ? 'Vermelho' : 'Preto';
    const colorHit =
      (suggestions.color === 'Vermelho' && actualColor === 'red') ||
      (suggestions.color === 'Preto' && actualColor === 'black');

    const parityActualLabel =
      actual === 0 ? 'Zero (0)' : actual % 2 === 0 ? 'Par' : 'Ímpar';
    const parityHit =
      actual !== 0 &&
      ((suggestions.parity === 'Par' && actual % 2 === 0) ||
        (suggestions.parity === 'Ímpar' && actual % 2 === 1));

    const halfActualLabel =
      actual === 0 ? 'Zero (0)' : actual <= 18 ? '1–18 (Baixo)' : '19–36 (Alto)';
    const halfHit =
      actual !== 0 &&
      ((suggestions.half.startsWith('1–18') && actual <= 18) ||
        (suggestions.half.startsWith('19–36') && actual >= 19));

    const actualDz = getDozenOf(actual);
    const dzActualLabel =
      actualDz === 0
        ? 'Zero (0)'
        : actualDz === 1
        ? '1ª Dúzia (1–12)'
        : actualDz === 2
        ? '2ª Dúzia (13–24)'
        : '3ª Dúzia (25–36)';
    const dzHit = actualDz === suggestions.dozenIndex;

    const actualCol = getColumnOf(actual);
    const colActualLabel = actualCol === 0 ? 'Zero (0)' : `Coluna ${actualCol}`;
    const colHit = actualCol === suggestions.columnIndex;

    const neighborsHit = suggestions.neighbors.includes(actual);

    const sectorHit = topSector.numbers.includes(actual);
    const actualSectorLabel = VOISINS_NUMBERS.includes(actual)
      ? 'Voisins du Zéro'
      : TIERS_NUMBERS.includes(actual)
      ? 'Tiers du Cylindre'
      : 'Orphelins';

    const evals: MarketEvaluation[] = [
      {
        market: 'Vermelho / Preto',
        predicted: suggestions.color,
        actual: colorActualLabel,
        hit: colorHit,
      },
      {
        market: 'Par / Ímpar',
        predicted: suggestions.parity,
        actual: parityActualLabel,
        hit: parityHit,
      },
      {
        market: '1–18 / 19–36',
        predicted: suggestions.half,
        actual: halfActualLabel,
        hit: halfHit,
      },
      {
        market: 'Dúzias (Blocos)',
        predicted: suggestions.dozenLabel,
        actual: dzActualLabel,
        hit: dzHit,
      },
      {
        market: 'Colunas (2to1)',
        predicted: suggestions.columnLabel,
        actual: colActualLabel,
        hit: colHit,
      },
      {
        market: 'Vizinhos (±2)',
        predicted: suggestions.neighbors.join(', '),
        actual: String(actual),
        hit: neighborsHit,
      },
      {
        market: 'Setor da Roda',
        predicted: topSector.name,
        actual: actualSectorLabel,
        hit: sectorHit,
      },
    ];

    evals.forEach((ev, mIdx) => {
      marketStats[mIdx].attempts++;
      if (ev.hit) marketStats[mIdx].hits++;
    });

    roundEvaluations.push({
      spinIndex: i + 1,
      actualNumber: actual,
      actualColor,
      markets: evals,
      hitsCount: evals.filter((e) => e.hit).length,
      totalMarkets: evals.length,
    });
  }

  if (roundEvaluations.length === 0) {
    return {
      evaluatedRounds: 0,
      totalHits: 0,
      totalMisses: 0,
      totalAttempts: 0,
      overallRatePct: 0,
      overallErrorRatePct: 0,
      levelLabel: '1º giro lido · Aguardando próxima rodada para medir acerto',
      byMarket: emptyMarkets,
      lastRound: null,
      recentRounds: [],
      tableHistoryRounds,
      tableHistoryHits,
      tableHistoryAttempts,
      tableHistoryRatePct,
    };
  }

  const totalHits = marketStats.reduce((acc, m) => acc + m.hits, 0);
  const totalAttempts = marketStats.reduce((acc, m) => acc + m.attempts, 0);
  const totalMisses = totalAttempts - totalHits;
  const overallRatePct = totalAttempts > 0 ? (totalHits / totalAttempts) * 100 : 0;
  const overallErrorRatePct = totalAttempts > 0 ? (totalMisses / totalAttempts) * 100 : 0;

  let levelLabel = 'Leitura em Calibração';
  if (roundEvaluations.length >= 3) {
    if (overallRatePct >= 46) levelLabel = 'Nível Alto (Acima da Média Teórica)';
    else if (overallRatePct >= 34) levelLabel = 'Nível Equilibrado (Dentro do Esperado)';
    else levelLabel = 'Nível Baixo (Variância Desfavorável)';
  }

  const newestRounds = [...roundEvaluations].reverse();

  return {
    evaluatedRounds: roundEvaluations.length,
    totalHits,
    totalMisses,
    totalAttempts,
    overallRatePct,
    overallErrorRatePct,
    levelLabel,
    byMarket: marketStats.map((m) => {
      const misses = m.attempts - m.hits;
      return {
        ...m,
        misses,
        ratePct: m.attempts > 0 ? (m.hits / m.attempts) * 100 : 0,
        errorRatePct: m.attempts > 0 ? (misses / m.attempts) * 100 : 0,
      };
    }),
    lastRound: newestRounds[0] ?? null,
    recentRounds: newestRounds.slice(0, 8),
    tableHistoryRounds,
    tableHistoryHits,
    tableHistoryAttempts,
    tableHistoryRatePct,
  };
}

export function analyzeSpins(
  sessionSpinsNewestFirst: number[],
  profile: StrategyProfile = 'neighbors',
  bankrollAoa = 238.39,
  unitStakeAoa = 10,
  learnedPriorSpinsNewestFirst: number[] = []
): RouletteAnalysis {
  const combinedForPrediction = [...sessionSpinsNewestFirst, ...learnedPriorSpinsNewestFirst];
  const total = combinedForPrediction.length;
  const computed = computeFieldSuggestions(combinedForPrediction, profile);
  const accuracy = evaluateAccuracy(
    sessionSpinsNewestFirst,
    profile,
    learnedPriorSpinsNewestFirst
  );

  if (total === 0) {
    return {
      totalSpins: 0,
      lastNumber: null,
      recommendedAnchor: 0,
      neighbors: computed.suggestions.neighbors,
      recommendedSector: computed.topSector,
      dozens: computed.dozens,
      columns: computed.columns,
      outsideStats: {
        redPct: 0,
        blackPct: 0,
        greenPct: 0,
        evenPct: 0,
        oddPct: 0,
        lowPct: 0,
        highPct: 0,
      },
      hotNumbers: [],
      coldNumbers: [],
      learnedFollowups: [],
      suggestedChips: [],
      coveragePct: 0,
      stakePerUnitAoa: unitStakeAoa,
      totalRoundStakeAoa: 0,
      fieldSuggestions: computed.suggestions,
      accuracy,
    };
  }

  const redCount = combinedForPrediction.filter((n) => getRouletteColor(n) === 'red').length;
  const blackCount = combinedForPrediction.filter((n) => getRouletteColor(n) === 'black').length;
  const greenCount = combinedForPrediction.filter((n) => n === 0).length;
  const evenCount = combinedForPrediction.filter((n) => n !== 0 && n % 2 === 0).length;
  const oddCount = combinedForPrediction.filter((n) => n !== 0 && n % 2 === 1).length;
  const lowCount = combinedForPrediction.filter((n) => n >= 1 && n <= 18).length;
  const highCount = combinedForPrediction.filter((n) => n >= 19 && n <= 36).length;

  const safeMaxRound = Math.max(unitStakeAoa, Math.floor(bankrollAoa * 0.25));
  const affordableChipsCount = Math.min(
    computed.suggestedChips.length,
    Math.max(1, Math.floor(safeMaxRound / Math.max(1, unitStakeAoa)))
  );
  const finalChips = computed.suggestedChips.slice(0, Math.max(5, affordableChipsCount));
  const cappedStake =
    finalChips.length * unitStakeAoa > bankrollAoa
      ? Math.max(1, Math.floor(bankrollAoa / Math.max(1, finalChips.length)))
      : unitStakeAoa;

  return {
    totalSpins: total,
    lastNumber: combinedForPrediction[0],
    recommendedAnchor: computed.suggestions.anchorNumber,
    neighbors: computed.suggestions.neighbors,
    recommendedSector: computed.topSector,
    dozens: computed.dozens,
    columns: computed.columns,
    outsideStats: {
      redPct: (redCount / total) * 100,
      blackPct: (blackCount / total) * 100,
      greenPct: (greenCount / total) * 100,
      evenPct: (evenCount / total) * 100,
      oddPct: (oddCount / total) * 100,
      lowPct: (lowCount / total) * 100,
      highPct: (highCount / total) * 100,
    },
    hotNumbers: computed.hotNumbers,
    coldNumbers: computed.coldNumbers,
    learnedFollowups: computed.learnedFollowups,
    suggestedChips: finalChips,
    coveragePct: (finalChips.length / 37) * 100,
    stakePerUnitAoa: cappedStake,
    totalRoundStakeAoa: finalChips.length * cappedStake,
    fieldSuggestions: computed.suggestions,
    accuracy,
  };
}
