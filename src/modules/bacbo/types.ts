export type BacBoOutcome = 'P' | 'B' | 'T';
export type BacBoSuggestion = BacBoOutcome | 'NONE';
export type BacBoBetOption = 'P' | 'B' | 'T' | 'PT' | 'BT' | 'NONE';
export type DerivedRoadMark = 'ESTAVEL' | 'CAOTICO';
export type EntryDecision = 'PODES_APOSTAR' | 'NAO_APOSTAR';

export interface BigRoadColumn {
  side: 'P' | 'B';
  length: number;
  tieCount: number;
  startRoundIndex: number;
  endRoundIndex: number;
}

export interface BigRoadGridCell {
  col: number;
  row: number;
  side: 'P' | 'B';
  tieCount: number;
  colIndex: number;
  stepInCol: number;
}

export interface DerivedRoadsReport {
  bigRoadColumns: BigRoadColumn[];
  bigEyeBoy: DerivedRoadMark[];
  smallRoad: DerivedRoadMark[];
  cockroachPig: DerivedRoadMark[];
  lastBigEye: DerivedRoadMark | null;
  lastSmallRoad: DerivedRoadMark | null;
  lastCockroach: DerivedRoadMark | null;
  alignment: 'TODOS_ESTAVEIS' | 'TODOS_CAOTICOS' | 'DIVIDIDO' | 'INCOMPLETO';
  stabilityPct: number;
  choppyIndex: number; // 0..1 (>= 0.72 indica mesa errática/ruído)
  justBrokeLongStreak: boolean;
  avgWinMargin: number | null;
  mirrorInsight: string | null;
  mirrorAction: 'CONTINUE' | 'FLIP' | null;
  mirrorSuggestedSide: 'P' | 'B' | null;
  summary: string;
}

export interface EntryGateCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export type SurfStatus =
  | 'SURF_ATIVO'
  | 'INICIO_SURF'
  | 'PAUSA_EMPATE'
  | 'BLOQUEADO_6_MAIS'
  | 'RISCO_QUEBRA'
  | 'SEM_SURF';

export type MarketRegime =
  | 'SURF_TENDENCIA'
  | 'ALTERNANCIA'
  | 'BLOCOS_REPETICAO'
  | 'EQUILIBRADO';

export interface BacBoBankrollConfig {
  bancaInicial: number;
  bancaAtual: number;
  stakePct: number; // 1..5 (%)
  tieProtectionPct: number; // default 10 (% of main color stake)
  corteMinimoPct: number; // default 58 (%)
  stopGreenPct: number; // 4..6 (%)
  stopLossPct: number; // default 15 (%)
  maxGale: 0 | 1 | 2; // G0, G1, G2
  galeStep?: 0 | 1 | 2; // nível atual de recuperação (0=base, 1=G1 2x, 2=G2 4x)
  operandoGordura: boolean;
  autoGordura: boolean;
}

export interface BacBoBankrollSnapshot {
  bancaAtual: number;
  operandoGordura: boolean;
  galeStep: 0 | 1 | 2;
  deltaApplied: number;
}

export interface BacBoBankrollPlan {
  stakeCor: number;
  stakeEmpate: number;
  totalRisco: number;
  galeStep: 0 | 1 | 2;
  galeMultiplier: number;
  devolucaoCorEmpate: number;
  retornoEmpate4x: number;
  retornoEmpate88x: number;
  metaStopGreenValor: number;
  limiteStopLossValor: number;
  lucroSessao: number;
  lucroSessaoPct: number;
  status: 'OPERANDO' | 'STOP_GREEN_META' | 'MODO_GORDURA' | 'STOP_LOSS';
}

export interface BacBoPersistentStrategyRecord {
  hits: number;
  misses: number;
}

export interface BacBoPersistentMemory {
  version: 1;
  totalLearnedRounds: number;
  sessionsCount: number;
  outcomeCounts: Record<BacBoOutcome, number>;
  numberColorCounts: Record<string, number>; // ex: "8_P": 14
  numberColorTransitions: Record<string, Record<BacBoOutcome, number>>; // ex: "8_P" -> {P,B,T}
  strategyHistory: Record<string, BacBoPersistentStrategyRecord>;
  lastUpdatedAt: string;
}

export interface DualBetRiskSummary {
  betOption: 'PT' | 'BT';
  primaryLabel: string;
  winProbPct: number;
  primaryColorProbPct: number;
  tieCoverProbPct: number;
  lossProbPct: number;
  netOnColorWin: number;
  netOnTieCoverMin: number; // 4x
  netOnTieCoverMax: number; // 88x
  netOnLoss: number;
  expectedValuePct: number;
  riskSummary: string;
}

export interface ChessScenarioBranch {
  action: BacBoBetOption;
  actionLabel: string;
  winCoverProbPct: number;
  expectedValuePct: number;
  worstCaseImpactPct: number;
  lookaheadScore: number; // -100..+100
  note: string;
}

export interface BacBoRoundRecord {
  id: string;
  roundNumber: number;
  timestamp: string; // ISO 8601
  outcome: BacBoOutcome;
  playerTotal: number | null; // 2..12
  bankerTotal: number | null; // 2..12
  winningTotal: number | null; // 2..12
  playerDice: [number, number] | null; // [1..6, 1..6]
  bankerDice: [number, number] | null; // [1..6, 1..6]
  source: 'ocr' | 'manual' | 'import';
  betPlaced?: boolean; // true = aposta efetivamente realizada pelo utilizador
  predictionBefore?: BacBoPredictionSnapshot | null;
  bankrollSnapshotBefore?: BacBoBankrollSnapshot | null;
  externalSource?: 'edge-extension' | 'manual-panel' | 'android-ocr' | 'web';
  readingStatus?: 'confirmed' | 'dubious' | 'corrected';
  originalReading?: {
    outcome: BacBoOutcome;
    playerTotal: number | null;
    bankerTotal: number | null;
    winningTotal: number | null;
    reason?: string;
    recordedAt: string;
  } | null;
  correctedAt?: string | null;
  correctionNote?: string | null;
}

export interface BacBoPredictionSnapshot {
  entryDecision?: EntryDecision;
  suggestion: BacBoSuggestion;
  recommendedBet: BacBoBetOption;
  tieHedgeRecommended: boolean;
  stakeSplitLabel: string;
  confidencePct: number; // Convergência estrutural dos sinais (0..100)
  realisticProbPct: number; // Probabilidade realista calibrada do desfecho escolhido (%)
  uncertaintyPct: number; // Margem de incerteza (± p.p.)
  sampleSufficient: boolean;
  surfStatus: SurfStatus;
  surfSide: 'P' | 'B' | null;
  surfLength: number;
  reasons: string[];
  activeStrategies: string[];
  agreeingStrategies: string[];
  totalEvaluatedStrategies: number;
  probabilities: {
    player: number;
    tie: number;
    banker: number;
  };
  detectedPatterns: string[];
  streakLabel: string;
  confidenceLabel: string;
  galeAdvice?: string;
  flipHandAlert?: string | null;
  dualBetRisk?: DualBetRiskSummary | null;
}

export interface BacBoBeadCell {
  roundNumber: number;
  outcome: BacBoOutcome;
  winningTotal: number | null;
  row: number; // 0..5
  col: number; // 0..N
  recordId: string;
}

export interface StreakLengthStats {
  length: number;
  label: string;
  occurrences: number;
  endedCount: number;
  followedBy: Record<BacBoOutcome, number>;
}

export interface SideStreakSummary {
  outcome: BacBoOutcome;
  label: string;
  currentStreak: number;
  maxHistoricalStreak: number;
  byLength: StreakLengthStats[];
}

export interface SurfAnalysis {
  status: SurfStatus;
  side: 'P' | 'B' | null;
  length: number;
  tieBridged: boolean;
  tiePaused: boolean;
  blockedBySixRule: boolean;
  continuationProbPct: number;
  breakProbPct: number;
  sampleCount: number;
  recommendation: 'SURFAR' | 'QUEBRAR' | 'PAUSAR_EMPATE' | 'BLOQUEADO' | 'NEUTRO';
  summary: string;
}

export interface StreakReport {
  currentSide: BacBoOutcome | null;
  currentLength: number;
  bySide: Record<BacBoOutcome, SideStreakSummary>;
  recentRuns: { outcome: BacBoOutcome; length: number; endedAtRound: number }[];
  surf: SurfAnalysis;
}

export interface DiscoveredPattern {
  id: string;
  name: string;
  category: 'alternation' | 'two_one' | 'block' | 'row_col' | 'totals' | 'irregular';
  sequence: string;
  occurrences: number;
  repeatRatePct: number;
  lastOccurrenceRound: number | null;
  nextCounts: Record<BacBoOutcome, number>;
  mostFrequentNext: BacBoOutcome | null;
  sampleSufficient: boolean;
  confidenceLabel: 'INSUFICIENTE' | 'BAIXA' | 'MODERADA' | 'CONSISTENTE';
}

export interface RowColInsight {
  rowOrCol: string;
  sampleCount: number;
  playerCount: number;
  bankerCount: number;
  tieCount: number;
  description: string;
}

export interface TotalsAnalysis {
  validTotalsCount: number;
  total2Count: number;
  total12Count: number;
  consecutiveEqualTotals: number;
  mostFrequentTotals: { total: number; count: number }[];
  leastFrequentTotals: { total: number; count: number }[];
  avgAbsDiff: number | null;
  outcomeFrequency: Record<BacBoOutcome, number>;
  alerts: string[];
}

export interface PatternReport {
  discoveredPatterns: DiscoveredPattern[];
  rowPatterns: RowColInsight[];
  colPatterns: RowColInsight[];
  totals: TotalsAnalysis;
  activePatternSummary: string;
}

export interface TieTotalStat {
  total: number; // 2..12
  count: number;
  observedPct: number;
  theoreticalPct: number;
}

export interface TieAlert {
  code:
    | 'RECENT_TIE'
    | 'ABOVE_AVG_INTERVAL'
    | 'UNUSUAL_STAT'
    | 'DELAYED_20_PLUS';
  title: string;
  description: string;
}

export interface TieAnalysisReport {
  totalRounds: number;
  totalTies: number;
  roundsSinceLastTie: number;
  observedTieRatePct: number;
  theoreticalTieRatePct: number;
  meanInterval: number | null;
  maxInterval: number;
  last50TiePct: number;
  last100TiePct: number;
  last500TiePct: number;
  byTotal: TieTotalStat[];
  alerts: TieAlert[];
  independenceNote: string;
}

export interface StrategySignal {
  strategyId: string;
  strategyName: string;
  active: boolean;
  suggestion: BacBoSuggestion;
  reason: string;
  patternTag: string;
  confidenceScore: number; // 0..1
}

export interface StrategyPerformance {
  id: string;
  name: string;
  description: string;
  activationConditions: string;
  suggestionsCount: number;
  hits: number;
  misses: number;
  hitRatePct: number;
  last50HitRatePct: number;
  last50Samples: number;
  recent25HitRatePct: number;
  recent25Samples: number;
  adaptiveWeight: number;
  bestSequences: string[];
  worstSequences: string[];
  currentSignal: StrategySignal;
}

export interface StrategyEngineReport {
  strategies: StrategyPerformance[];
  entryDecision: EntryDecision;
  entryGateChecks: EntryGateCheck[];
  finalSuggestion: BacBoSuggestion;
  recommendedBet: BacBoBetOption;
  recommendedLabel: string;
  tieHedgeActive: boolean;
  stakeSplitLabel: string;
  confidencePct: number; // Índice de convergência estrutural (0..100)
  realisticProbPct: number; // Probabilidade realista calibrada (%)
  uncertaintyPct: number; // Margem estatística (± p.p.)
  sampleSufficient: boolean;
  corteMinimoPct: number;
  blockedReason: string | null;
  flipHandAlert: string | null;
  galeAdvice: string;
  dualBetRisk: DualBetRiskSummary | null;
  chessScenarios: ChessScenarioBranch[];
  numberColorSequenceInsight: string | null;
  marketRegime: MarketRegime;
  marketRegimeLabel: string;
  reasons: string[];
  activeCount: number;
  agreeingCount: number;
  totalStrategies: number;
  agreeingNames: string[];
  bestStrategyName: string | null;
  statusLabel:
    | 'PODES APOSTAR'
    | 'PADRÃO IDENTIFICADO'
    | 'NÃO APOSTAR (AGUARDAR)'
    | 'SINAIS CONTRADITÓRIOS'
    | 'CORTE ABAIXO DO MÍNIMO'
    | 'BLOQUEADO (SURF 6+)'
    | 'DADOS INSUFICIENTES';
}

export interface PeriodPerformance {
  label: string;
  roundsCount: number;
  suggestionsCount: number;
  hits: number;
  misses: number;
  hitRatePct: number;
}

export interface DynamicModelCandidate {
  id: string;
  pattern: string;
  predictedNext: BacBoOutcome;
  trainSupport: number;
  trainHitRatePct: number;
  validationSupport: number;
  validationHitRatePct: number;
  beatsBaseline: boolean;
}

export interface CalibrationBucket {
  band: string;
  samples: number;
  predictedAvgPct: number;
  actualHitRatePct: number;
  calibrationGapPct: number; // actual - predicted
}

export interface ErrorAuditEntry {
  roundNumber: number;
  predictedBet: BacBoBetOption;
  predictedLabel: string;
  assignedProbPct: number;
  actualOutcome: BacBoOutcome;
  actualWinningTotal: number | null;
  hit: boolean;
  brierError: number;
  failureCause: string | null;
}

export interface LearningReport {
  rolling50HitRatePct: number;
  rolling50Samples: number;
  overallHitRatePct: number;
  overallSamples: number;
  brierScore: number | null; // menor = melhor calibração (referência aleatória ~0.247)
  calibrationDampingFactor: number; // 0.60..1.00 — ajusta previsões se houver sobreconfiança
  calibrationBuckets: CalibrationBucket[];
  recentAuditLog: ErrorAuditEntry[];
  topFailureCauses: { cause: string; count: number }[];
  periods: PeriodPerformance[];
  degradingStrategies: string[];
  topValidatedStrategies: string[];
  dynamicModels: DynamicModelCandidate[];
  outOfSampleHitRatePct: number;
  outOfSampleSamples: number;
  overfitWarning: string | null;
}

export interface BreakdownStat {
  label: string;
  suggestions: number;
  hits: number;
  misses: number;
  hitRatePct: number;
  errorRatePct: number;
}

export interface LastRoundEvaluation {
  roundNumber: number;
  predictedBet: BacBoBetOption;
  predictedLabel: string;
  assignedProbPct: number;
  actualOutcome: BacBoOutcome;
  actualWinningTotal: number | null;
  actualLabel: string;
  hit: boolean;
  tieCovered: boolean;
  betPlaced: boolean;
  surfStatus: SurfStatus;
}

export interface TotalDistributionStat {
  total: number; // 2..12
  count: number;
  observedPct: number;
  theoreticalPct: number;
  tieMultiplier: number;
  winsP: number;
  winsB: number;
  ties: number;
}

export interface CutSensitivityStat {
  thresholdPct: number;
  entries: number;
  hits: number;
  misses: number;
  hitRatePct: number;
  selectivityPct: number;
}

export interface StatisticsReport {
  overall: BreakdownStat; // Apenas apostas/previsões reais ao vivo (NUNCA mistura histórico importado)
  placedBets: BreakdownStat; // Apenas jogadas marcadas como aposta efetivamente realizada
  livePredictions: BreakdownStat; // Todas as previsões feitas ao vivo na sessão
  historicalBacktest: BreakdownStat; // Simulação separada sobre rodadas históricas importadas
  importedCount: number;
  liveCount: number;
  last50: BreakdownStat;
  last100: BreakdownStat;
  byOption: Record<BacBoOutcome, BreakdownStat>;
  byBetOption: Record<BacBoBetOption, BreakdownStat>;
  last5Evaluations: LastRoundEvaluation[];
  byStrategy: BreakdownStat[];
  byStreakSide: {
    duringBankerRun: BreakdownStat;
    duringPlayerRun: BreakdownStat;
  };
  byStreakLength: {
    len2: BreakdownStat;
    len3: BreakdownStat;
    len4: BreakdownStat;
    len5Plus: BreakdownStat;
  };
  byPattern: BreakdownStat[];
  totalsDistribution: TotalDistributionStat[];
  cutSensitivity: CutSensitivityStat[];
}

export interface ProbabilityBreakdown {
  reference: { player: number; tie: number; banker: number };
  observed: { player: number; tie: number; banker: number };
  modelEstimate: { player: number; tie: number; banker: number };
  uncertaintyMarginPct: number;
  statisticalConfidence: 'DADOS INSUFICIENTES' | 'BAIXA' | 'MODERADA' | 'ALTA';
  sampleQualityNote: string;
}

export type QuantumStateStatus =
  | 'COERENTE_CRISTALINO'
  | 'INTERFERENCIA_CONSTRUTIVA'
  | 'SUPERPOSICAO_INSTAVEL'
  | 'COLAPSO_RUIDO';

export interface QuantumHorizonSimulation {
  trajectories: number;
  horizonHands: number;
  positiveHorizonPct: number;
  expectedNetUnits: number;
  p95DrawdownUnits: number;
  flatStakeLabel: string;
}

export interface QuantumResonanceReport {
  qScore: number; // 0..100
  status: QuantumStateStatus;
  statusLabel: string;
  phaseCoherencePct: number; // 0..100
  entropyBits: number; // 0..1.585
  orderIndexPct: number; // 0..100 (1 - entropia normalizada)
  markovEdgeLabel: string;
  avgDiceMargin: number | null;
  quarterKellyStakePct: number;
  amplitudes: {
    playerPct: number;
    tiePct: number;
    bankerPct: number;
  };
  horizonSimulation: QuantumHorizonSimulation;
  recurrentDirective: string;
  computeLatencyMs: number;
}

export interface BacBoEngineAnalysis {
  totalRounds: number;
  lastOutcome: BacBoOutcome | null;
  beadPlate: BacBoBeadCell[];
  derivedRoads: DerivedRoadsReport;
  streaks: StreakReport;
  patterns: PatternReport;
  ties: TieAnalysisReport;
  strategies: StrategyEngineReport;
  learning: LearningReport;
  statistics: StatisticsReport;
  probabilities: ProbabilityBreakdown;
  quantum: QuantumResonanceReport;
  currentSnapshot: BacBoPredictionSnapshot;
  analysisDurationMs: number;
}

export interface BacBoTestCaseResult {
  name: string;
  passed: boolean;
  details: string;
}

export interface BacBoTestReport {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  cases: BacBoTestCaseResult[];
}

export type EdgeBridgeEventType =
  | 'history_batch'
  | 'live_round'
  | 'manual_round'
  | 'correct_last';

export interface EdgeBridgeSequenceHints {
  roadLength: number;
  lastRunSide: 'P' | 'B' | null;
  lastRunLength: number;
  alternatingCount: number;
  summary?: string;
}

export interface EdgeBridgeIngestEvent {
  clientEventId: string;
  type: EdgeBridgeEventType;
  timestamp: string;
  playerTotal: number | null;
  bankerTotal: number | null;
  winningTotal: number | null;
  outcome: BacBoOutcome | null;
  items?: { outcome: BacBoOutcome; total: number | null }[];
  sequenceHints?: EdgeBridgeSequenceHints | null;
  dubious?: boolean;
  dubiousReason?: string | null;
  betPlaced?: boolean;
  correctionNote?: string | null;
}

export interface EdgeAppSyncSnapshot {
  updatedAt: string;
  appActive: boolean;
  roundsCount: number;
  lastRound: {
    roundNumber: number;
    outcome: BacBoOutcome;
    playerTotal: number | null;
    bankerTotal: number | null;
    winningTotal: number | null;
    readingStatus?: 'confirmed' | 'dubious' | 'corrected';
    timestamp: string;
  } | null;
  lastReadingStatus: string;
  prediction: {
    entryDecision: EntryDecision;
    recommendedBet: BacBoBetOption;
    recommendedLabel: string;
    statusLabel: string;
    realisticProbPct: number;
    uncertaintyPct: number;
    confidencePct: number;
    blockedReason: string | null;
    stakeSplitLabel: string;
    analysisDurationMs: number;
    qScore?: number;
    quantumStateLabel?: string;
  };
  stats: {
    totalEvaluated: number;
    placedCount: number;
    hits: number;
    misses: number;
    hitRatePct: number;
    last4Evaluations: {
      roundNumber: number;
      predictedLabel: string;
      actualLabel: string;
      hit: boolean;
      tieCovered: boolean;
    }[];
  };
}
