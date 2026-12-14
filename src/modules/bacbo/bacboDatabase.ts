import {
  BacBoBankrollConfig,
  BacBoBankrollPlan,
  BacBoBankrollSnapshot,
  BacBoBetOption,
  BacBoOutcome,
  BacBoPersistentMemory,
  BacBoRoundRecord,
  StrategySignal,
} from './types';
import { didBetOptionHit } from './bacboHistory';

const LS_KEY_ROUNDS = 'roletavision_bacbo_rounds_v1';
const LS_KEY_META = 'roletavision_bacbo_meta_v1';
const LS_KEY_PERSISTENT_MEMORY = 'roletavision_bacbo_persistent_memory_v1';
const LS_KEY_BANKROLL_CFG = 'roletavision_bacbo_bankroll_cfg_v1';
const IDB_NAME = 'RoletaVisionBacBoDB';
const IDB_VERSION = 1;
const IDB_STORE = 'rounds';

const memoryStorageMap = new Map<string, string>();
const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        return window.localStorage.getItem(key);
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return memoryStorageMap.get(key) ?? null;
    } catch {
      return memoryStorageMap.get(key) ?? null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        window.localStorage.setItem(key, value);
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
        return;
      }
      memoryStorageMap.set(key, value);
    } catch {
      memoryStorageMap.set(key, value);
    }
  },
  removeItem(key: string): void {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        window.localStorage.removeItem(key);
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
        return;
      }
      memoryStorageMap.delete(key);
    } catch {
      memoryStorageMap.delete(key);
    }
  },
};

export const DEFAULT_BANKROLL_CONFIG: BacBoBankrollConfig = {
  bancaInicial: 1000,
  bancaAtual: 1000,
  stakePct: 3,
  tieProtectionPct: 10,
  corteMinimoPct: 64,
  stopGreenPct: 5,
  stopLossPct: 15,
  maxGale: 0,
  galeStep: 0,
  operandoGordura: false,
  autoGordura: true,
};

export interface BacBoDatabaseBackup {
  version: 1;
  exportedAt: string;
  rounds: BacBoRoundRecord[];
  persistentMemory?: BacBoPersistentMemory;
}

function isValidRecord(item: unknown): item is BacBoRoundRecord {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  const validOutcome = r.outcome === 'P' || r.outcome === 'B' || r.outcome === 'T';
  return (
    typeof r.id === 'string' &&
    typeof r.roundNumber === 'number' &&
    typeof r.timestamp === 'string' &&
    validOutcome
  );
}

function openIndexedDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function syncRoundsToIndexedDb(rounds: BacBoRoundRecord[]): Promise<void> {
  const db = await openIndexedDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      for (const r of rounds) {
        store.put(r);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } finally {
    db.close();
  }
}

export async function loadRoundsFromIndexedDb(): Promise<BacBoRoundRecord[] | null> {
  const db = await openIndexedDb();
  if (!db) return null;
  try {
    return await new Promise<BacBoRoundRecord[] | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const res = Array.isArray(req.result) ? req.result.filter(isValidRecord) : [];
        res.sort((a, b) => a.roundNumber - b.roundNumber);
        resolve(res);
      };
      req.onerror = () => resolve(null);
    });
  } finally {
    db.close();
  }
}

export function loadRoundsSync(): BacBoRoundRecord[] {
  try {
    const raw = safeLocalStorage.getItem(LS_KEY_ROUNDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord).sort((a, b) => a.roundNumber - b.roundNumber);
  } catch {
    return [];
  }
}

export function saveRounds(rounds: BacBoRoundRecord[]): void {
  const ordered = [...rounds].sort((a, b) => a.roundNumber - b.roundNumber);
  try {
    safeLocalStorage.setItem(LS_KEY_ROUNDS, JSON.stringify(ordered));
    safeLocalStorage.setItem(
      LS_KEY_META,
      JSON.stringify({ updatedAt: new Date().toISOString(), count: ordered.length })
    );
  } catch {
    try {
      safeLocalStorage.setItem(LS_KEY_ROUNDS, JSON.stringify(ordered.slice(-2500)));
    } catch {
      // ignore
    }
  }
  void syncRoundsToIndexedDb(ordered);
}

export function clearAllRounds(): void {
  try {
    safeLocalStorage.removeItem(LS_KEY_ROUNDS);
    safeLocalStorage.removeItem(LS_KEY_META);
  } catch {
    // ignore
  }
  void syncRoundsToIndexedDb([]);
}

export function createEmptyPersistentMemory(): BacBoPersistentMemory {
  return {
    version: 1,
    totalLearnedRounds: 0,
    sessionsCount: 1,
    outcomeCounts: { P: 0, B: 0, T: 0 },
    numberColorCounts: {},
    numberColorTransitions: {},
    strategyHistory: {},
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function loadPersistentMemorySync(): BacBoPersistentMemory {
  try {
    const raw = safeLocalStorage.getItem(LS_KEY_PERSISTENT_MEMORY);
    if (!raw) return createEmptyPersistentMemory();
    const parsed = JSON.parse(raw) as Partial<BacBoPersistentMemory>;
    if (!parsed || typeof parsed !== 'object') return createEmptyPersistentMemory();
    return {
      version: 1,
      totalLearnedRounds:
        typeof parsed.totalLearnedRounds === 'number' ? parsed.totalLearnedRounds : 0,
      sessionsCount: typeof parsed.sessionsCount === 'number' ? parsed.sessionsCount : 1,
      outcomeCounts: {
        P: parsed.outcomeCounts?.P ?? 0,
        B: parsed.outcomeCounts?.B ?? 0,
        T: parsed.outcomeCounts?.T ?? 0,
      },
      numberColorCounts: parsed.numberColorCounts ?? {},
      numberColorTransitions: parsed.numberColorTransitions ?? {},
      strategyHistory: parsed.strategyHistory ?? {},
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string'
          ? parsed.lastUpdatedAt
          : new Date().toISOString(),
    };
  } catch {
    return createEmptyPersistentMemory();
  }
}

export function savePersistentMemory(memory: BacBoPersistentMemory): void {
  try {
    safeLocalStorage.setItem(LS_KEY_PERSISTENT_MEMORY, JSON.stringify(memory));
  } catch {
    // ignore storage quota errors
  }
}

export function clearPersistentMemory(): BacBoPersistentMemory {
  const empty = createEmptyPersistentMemory();
  savePersistentMemory(empty);
  return empty;
}

export function makeNumberColorKey(
  winningTotal: number | null,
  outcome: BacBoOutcome
): string {
  const numPart =
    typeof winningTotal === 'number' && winningTotal >= 2 && winningTotal <= 12
      ? String(winningTotal)
      : 'ANY';
  return `${numPart}_${outcome}`;
}

/**
 * Atualiza a memória contínua global com uma nova rodada registada (mantida mesmo após Zerar Sessão).
 */
export function updatePersistentMemoryWithRound(
  memory: BacBoPersistentMemory,
  newRound: BacBoRoundRecord,
  prevRound?: BacBoRoundRecord | null,
  activeSignalsBefore?: StrategySignal[]
): BacBoPersistentMemory {
  const next: BacBoPersistentMemory = {
    ...memory,
    totalLearnedRounds: memory.totalLearnedRounds + 1,
    outcomeCounts: {
      ...memory.outcomeCounts,
      [newRound.outcome]: (memory.outcomeCounts[newRound.outcome] ?? 0) + 1,
    },
    numberColorCounts: { ...memory.numberColorCounts },
    numberColorTransitions: { ...memory.numberColorTransitions },
    strategyHistory: { ...memory.strategyHistory },
    lastUpdatedAt: new Date().toISOString(),
  };

  const ncKey = makeNumberColorKey(newRound.winningTotal, newRound.outcome);
  next.numberColorCounts[ncKey] = (next.numberColorCounts[ncKey] ?? 0) + 1;

  if (prevRound) {
    const prevKey = makeNumberColorKey(prevRound.winningTotal, prevRound.outcome);
    const existingTrans = next.numberColorTransitions[prevKey] ?? { P: 0, B: 0, T: 0 };
    next.numberColorTransitions[prevKey] = {
      ...existingTrans,
      [newRound.outcome]: (existingTrans[newRound.outcome] ?? 0) + 1,
    };
  }

  if (activeSignalsBefore && activeSignalsBefore.length > 0) {
    for (const sig of activeSignalsBefore) {
      if (!sig.active || sig.suggestion === 'NONE') continue;
      const cur = next.strategyHistory[sig.strategyId] ?? { hits: 0, misses: 0 };
      const isHit = sig.suggestion === newRound.outcome;
      next.strategyHistory[sig.strategyId] = {
        hits: cur.hits + (isHit ? 1 : 0),
        misses: cur.misses + (isHit ? 0 : 1),
      };
    }
  }

  savePersistentMemory(next);
  return next;
}

export function learnBatchIntoPersistentMemory(
  memory: BacBoPersistentMemory,
  importedRounds: BacBoRoundRecord[]
): BacBoPersistentMemory {
  let acc = memory;
  for (let i = 0; i < importedRounds.length; i++) {
    const r = importedRounds[i];
    const prev = i > 0 ? importedRounds[i - 1] : null;
    acc = {
      ...acc,
      totalLearnedRounds: acc.totalLearnedRounds + 1,
      outcomeCounts: {
        ...acc.outcomeCounts,
        [r.outcome]: (acc.outcomeCounts[r.outcome] ?? 0) + 1,
      },
      numberColorCounts: {
        ...acc.numberColorCounts,
        [makeNumberColorKey(r.winningTotal, r.outcome)]:
          (acc.numberColorCounts[makeNumberColorKey(r.winningTotal, r.outcome)] ?? 0) + 1,
      },
      numberColorTransitions: prev
        ? {
            ...acc.numberColorTransitions,
            [makeNumberColorKey(prev.winningTotal, prev.outcome)]: {
              ...(acc.numberColorTransitions[makeNumberColorKey(prev.winningTotal, prev.outcome)] ?? {
                P: 0,
                B: 0,
                T: 0,
              }),
              [r.outcome]:
                ((acc.numberColorTransitions[makeNumberColorKey(prev.winningTotal, prev.outcome)] ?? {
                  P: 0,
                  B: 0,
                  T: 0,
                })[r.outcome] ?? 0) + 1,
            },
          }
        : acc.numberColorTransitions,
      lastUpdatedAt: new Date().toISOString(),
    };
  }
  savePersistentMemory(acc);
  return acc;
}

export function incrementPersistentSessionCount(
  memory: BacBoPersistentMemory
): BacBoPersistentMemory {
  const next: BacBoPersistentMemory = {
    ...memory,
    sessionsCount: memory.sessionsCount + 1,
    lastUpdatedAt: new Date().toISOString(),
  };
  savePersistentMemory(next);
  return next;
}

export function loadBankrollConfigSync(): BacBoBankrollConfig {
  try {
    const raw = safeLocalStorage.getItem(LS_KEY_BANKROLL_CFG);
    if (!raw) return DEFAULT_BANKROLL_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BacBoBankrollConfig>;
    return {
      bancaInicial:
        typeof parsed.bancaInicial === 'number' && parsed.bancaInicial > 0
          ? parsed.bancaInicial
          : DEFAULT_BANKROLL_CONFIG.bancaInicial,
      bancaAtual:
        typeof parsed.bancaAtual === 'number' && parsed.bancaAtual >= 0
          ? parsed.bancaAtual
          : DEFAULT_BANKROLL_CONFIG.bancaAtual,
      stakePct:
        typeof parsed.stakePct === 'number' && parsed.stakePct >= 0.5 && parsed.stakePct <= 10
          ? parsed.stakePct
          : DEFAULT_BANKROLL_CONFIG.stakePct,
      tieProtectionPct:
        typeof parsed.tieProtectionPct === 'number' &&
        parsed.tieProtectionPct >= 0 &&
        parsed.tieProtectionPct <= 30
          ? parsed.tieProtectionPct
          : DEFAULT_BANKROLL_CONFIG.tieProtectionPct,
      corteMinimoPct:
        typeof parsed.corteMinimoPct === 'number' &&
        parsed.corteMinimoPct >= 45 &&
        parsed.corteMinimoPct <= 85
          ? parsed.corteMinimoPct
          : DEFAULT_BANKROLL_CONFIG.corteMinimoPct,
      stopGreenPct:
        typeof parsed.stopGreenPct === 'number' &&
        parsed.stopGreenPct >= 1 &&
        parsed.stopGreenPct <= 30
          ? parsed.stopGreenPct
          : DEFAULT_BANKROLL_CONFIG.stopGreenPct,
      stopLossPct:
        typeof parsed.stopLossPct === 'number' &&
        parsed.stopLossPct >= 5 &&
        parsed.stopLossPct <= 50
          ? parsed.stopLossPct
          : DEFAULT_BANKROLL_CONFIG.stopLossPct,
      maxGale: 0,
      galeStep: 0,
      operandoGordura: Boolean(parsed.operandoGordura),
      autoGordura: parsed.autoGordura !== false,
    };
  } catch {
    return DEFAULT_BANKROLL_CONFIG;
  }
}

export function saveBankrollConfig(cfg: BacBoBankrollConfig): void {
  try {
    safeLocalStorage.setItem(LS_KEY_BANKROLL_CFG, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

/**
 * Tabela oficial de multiplicadores do Empate no Bac Bo:
 * 6/7/8 -> 4x | 5/9 -> 6x | 4/10 -> 10x | 3/11 -> 25x | 2/12 -> 88x
 */
export function getTieMultiplier(sum: number | null | undefined): number {
  if (sum === 2 || sum === 12) return 88;
  if (sum === 3 || sum === 11) return 25;
  if (sum === 4 || sum === 10) return 10;
  if (sum === 5 || sum === 9) return 6;
  return 4;
}

export function computeBankrollPlan(
  cfg: BacBoBankrollConfig,
  _betOption: BacBoBetOption = 'NONE'
): BacBoBankrollPlan {
  const fator = cfg.operandoGordura ? 0.5 : 1.0;
  const activeGale = Math.min(cfg.galeStep ?? 0, cfg.maxGale) as 0 | 1 | 2;
  const galeMultiplier = Math.pow(2, activeGale);
  const stakeCor = Number(
    (cfg.bancaAtual * (cfg.stakePct / 100) * fator * galeMultiplier).toFixed(2)
  );
  const stakeEmpate = Number((stakeCor * (cfg.tieProtectionPct / 100)).toFixed(2));
  const totalRisco = Number((stakeCor + stakeEmpate).toFixed(2));
  const devolucaoCorEmpate = Number((stakeCor * 0.9).toFixed(2));
  const retornoEmpate4x = Number((devolucaoCorEmpate + stakeEmpate * 4).toFixed(2));
  const retornoEmpate88x = Number((devolucaoCorEmpate + stakeEmpate * 88).toFixed(2));

  const metaStopGreenValor = Number(
    (cfg.bancaInicial * (1 + cfg.stopGreenPct / 100)).toFixed(2)
  );
  const limiteStopLossValor = Number(
    (cfg.bancaInicial * (1 - cfg.stopLossPct / 100)).toFixed(2)
  );
  const lucroSessao = Number((cfg.bancaAtual - cfg.bancaInicial).toFixed(2));
  const lucroSessaoPct =
    cfg.bancaInicial > 0
      ? Number(((lucroSessao / cfg.bancaInicial) * 100).toFixed(2))
      : 0;

  let status: BacBoBankrollPlan['status'] = 'OPERANDO';
  if (cfg.bancaAtual <= limiteStopLossValor) {
    status = 'STOP_LOSS';
  } else if (cfg.operandoGordura) {
    status = 'MODO_GORDURA';
  } else if (cfg.bancaAtual >= metaStopGreenValor) {
    status = 'STOP_GREEN_META';
  }

  return {
    stakeCor,
    stakeEmpate,
    totalRisco,
    galeStep: activeGale,
    galeMultiplier,
    devolucaoCorEmpate,
    retornoEmpate4x,
    retornoEmpate88x,
    metaStopGreenValor,
    limiteStopLossValor,
    lucroSessao,
    lucroSessaoPct,
    status,
  };
}

/**
 * Calcula variação líquida real da banca considerando devolução de 90% na cor e multiplicador do Empate.
 */
export function computeRoundBankrollDelta(
  cfg: BacBoBankrollConfig,
  betOption: BacBoBetOption,
  actualOutcome: BacBoOutcome,
  winningTotal: number | null
): number {
  if (betOption === 'NONE') return 0;
  const plan = computeBankrollPlan(cfg, betOption);
  const stakeCor = plan.stakeCor;
  const stakeEmp =
    betOption === 'PT' || betOption === 'BT' || cfg.tieProtectionPct > 0
      ? plan.stakeEmpate
      : 0;

  if (betOption === 'T') {
    const tieOnlyStake = stakeCor;
    if (actualOutcome === 'T') {
      return Number((tieOnlyStake * getTieMultiplier(winningTotal)).toFixed(2));
    }
    return Number((-tieOnlyStake).toFixed(2));
  }

  const targetColor: 'P' | 'B' = betOption === 'P' || betOption === 'PT' ? 'P' : 'B';
  if (actualOutcome === targetColor) {
    // Ganha 1:1 na cor principal, perde a pequena proteção do Empate
    return Number((stakeCor - stakeEmp).toFixed(2));
  }
  if (actualOutcome === 'T') {
    // Devolve 90% da cor (custo -10% da cor) + retorna stakeEmp * multiplicador
    const mult = getTieMultiplier(winningTotal);
    const retornoLiquido = -stakeCor * 0.1 + stakeEmp * mult;
    return Number(retornoLiquido.toFixed(2));
  }
  return Number((-(stakeCor + stakeEmp)).toFixed(2));
}

/**
 * Atualiza banca, Modo Gordura e próximo passo de Gale (G0 -> G1 -> G2 -> reset) após uma jogada real,
 * devolvendo o snapshot anterior para Desfazer (Undo) atómico e exato.
 */
export function advanceBankrollAfterRound(
  cfg: BacBoBankrollConfig,
  betOption: BacBoBetOption,
  actualOutcome: BacBoOutcome,
  winningTotal: number | null,
  betPlaced: boolean
): { nextConfig: BacBoBankrollConfig; snapshotBefore: BacBoBankrollSnapshot } {
  const prevGale = Math.min(cfg.galeStep ?? 0, cfg.maxGale) as 0 | 1 | 2;
  const snapshotBefore: BacBoBankrollSnapshot = {
    bancaAtual: cfg.bancaAtual,
    operandoGordura: cfg.operandoGordura,
    galeStep: prevGale,
    deltaApplied: 0,
  };

  if (!betPlaced || betOption === 'NONE') {
    return { nextConfig: cfg, snapshotBefore };
  }

  const delta = computeRoundBankrollDelta(cfg, betOption, actualOutcome, winningTotal);
  const nextBanca = Math.max(0, Number((cfg.bancaAtual + delta).toFixed(2)));
  const plan = computeBankrollPlan(cfg, betOption);
  const hitGreen = cfg.autoGordura && nextBanca >= plan.metaStopGreenValor;
  const isHit = didBetOptionHit(betOption, actualOutcome);

  let nextGale: 0 | 1 | 2 = 0;
  if (!isHit && delta < 0 && cfg.maxGale > 0 && prevGale < cfg.maxGale) {
    nextGale = (prevGale + 1) as 0 | 1 | 2;
  }

  snapshotBefore.deltaApplied = delta;

  return {
    snapshotBefore,
    nextConfig: {
      ...cfg,
      bancaAtual: nextBanca,
      operandoGordura: cfg.operandoGordura || hitGreen,
      galeStep: nextGale,
    },
  };
}

export function createBackupPayload(
  rounds: BacBoRoundRecord[],
  persistentMemory?: BacBoPersistentMemory
): BacBoDatabaseBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    rounds: [...rounds].sort((a, b) => a.roundNumber - b.roundNumber),
    persistentMemory,
  };
}

export function parseBackupPayload(jsonText: string): BacBoRoundRecord[] {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray(parsed.rounds)
    ? parsed.rounds
    : null;
  if (!list) {
    throw new Error('Formato de cópia de segurança inválido.');
  }
  const valid = list.filter(isValidRecord);
  return valid
    .sort((a: BacBoRoundRecord, b: BacBoRoundRecord) => a.roundNumber - b.roundNumber)
    .map((item: BacBoRoundRecord, idx: number) => ({
      ...item,
      roundNumber: idx + 1,
    }));
}

export function exportRoundsToCsv(rounds: BacBoRoundRecord[]): string {
  const header = [
    'Rodada',
    'DataHora',
    'Resultado',
    'TotalPlayer',
    'TotalBanker',
    'TotalVencedor',
    'DadosPlayer',
    'DadosBanker',
    'SugestaoAnterior',
    'Acerto',
    'Origem',
  ].join(',');

  const rows = rounds.map((r) => {
    const sug = r.predictionBefore?.suggestion ?? 'NONE';
    const hit =
      sug === 'NONE' ? 'N/A' : sug === r.outcome ? 'ACERTO' : 'ERRO';
    const pDice = r.playerDice ? `${r.playerDice[0]}+${r.playerDice[1]}` : '';
    const bDice = r.bankerDice ? `${r.bankerDice[0]}+${r.bankerDice[1]}` : '';
    return [
      r.roundNumber,
      r.timestamp,
      r.outcome,
      r.playerTotal ?? '',
      r.bankerTotal ?? '',
      r.winningTotal ?? '',
      pDice,
      bDice,
      sug,
      hit,
      r.source,
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function filterRounds(
  rounds: BacBoRoundRecord[],
  options: {
    dateFrom?: string;
    dateTo?: string;
    outcomeFilter?: BacBoOutcome | 'ALL';
    patternQuery?: string;
  }
): BacBoRoundRecord[] {
  const q = (options.patternQuery ?? '').trim().toUpperCase();
  const fromMs = options.dateFrom ? Date.parse(options.dateFrom) : NaN;
  const toMs = options.dateTo ? Date.parse(`${options.dateTo}T23:59:59.999Z`) : NaN;

  let filtered = rounds.filter((r) => {
    if (options.outcomeFilter && options.outcomeFilter !== 'ALL' && r.outcome !== options.outcomeFilter) {
      return false;
    }
    const ts = Date.parse(r.timestamp);
    if (!Number.isNaN(fromMs) && !Number.isNaN(ts) && ts < fromMs) return false;
    if (!Number.isNaN(toMs) && !Number.isNaN(ts) && ts > toMs) return false;
    return true;
  });

  if (q.length > 0) {
    const normalizedSeq = q.replace(/[^PBT]/g, '');
    if (normalizedSeq.length >= 2 && /^[PBT-]+$/.test(q.replace(/\s+/g, ''))) {
      const seqStr = rounds.map((r) => r.outcome).join('');
      const matchedIds = new Set<string>();
      let idx = seqStr.indexOf(normalizedSeq);
      while (idx !== -1) {
        for (let k = idx; k < idx + normalizedSeq.length; k++) {
          if (rounds[k]) matchedIds.add(rounds[k].id);
        }
        idx = seqStr.indexOf(normalizedSeq, idx + 1);
      }
      filtered = filtered.filter((r) => matchedIds.has(r.id));
    } else {
      filtered = filtered.filter((r) => {
        const patterns = r.predictionBefore?.detectedPatterns.join(' ').toUpperCase() ?? '';
        const totalStr = r.winningTotal !== null ? `TOTAL ${r.winningTotal}` : '';
        return (
          patterns.includes(q) ||
          totalStr.includes(q) ||
          r.outcome.includes(q)
        );
      });
    }
  }

  return filtered;
}
