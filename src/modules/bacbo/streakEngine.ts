import {
  BacBoOutcome,
  BacBoRoundRecord,
  SideStreakSummary,
  StreakLengthStats,
  StreakReport,
  SurfAnalysis,
} from './types';

function createEmptySide(outcome: BacBoOutcome, label: string): SideStreakSummary {
  const buckets = [
    { length: 2, label: '2x' },
    { length: 3, label: '3x' },
    { length: 4, label: '4x' },
    { length: 5, label: '5x+' },
  ];
  return {
    outcome,
    label,
    currentStreak: 0,
    maxHistoricalStreak: 0,
    byLength: buckets.map((b) => ({
      length: b.length,
      label: b.label,
      occurrences: 0,
      endedCount: 0,
      followedBy: { P: 0, B: 0, T: 0 },
    })),
  };
}

function getBucket(byLength: StreakLengthStats[], len: number): StreakLengthStats | null {
  if (len < 2) return null;
  if (len === 2) return byLength[0];
  if (len === 3) return byLength[1];
  if (len === 4) return byLength[2];
  return byLength[3];
}

export function analyzeSurf(
  rounds: BacBoRoundRecord[],
  bySide: Record<BacBoOutcome, SideStreakSummary>
): SurfAnalysis {
  if (rounds.length < 2) {
    return {
      status: 'SEM_SURF',
      side: null,
      length: 0,
      tieBridged: false,
      tiePaused: false,
      blockedBySixRule: false,
      continuationProbPct: 0,
      breakProbPct: 0,
      sampleCount: 0,
      recommendation: 'NEUTRO',
      summary: 'Aguardando mais rodadas para leitura de Surf (sequência da mesma cor).',
    };
  }

  let idx = rounds.length - 1;
  let tieBridged = false;
  let tiePaused = false;
  let side: 'P' | 'B' | null = null;
  let effectiveLen = 0;

  if (rounds[idx].outcome === 'T') {
    let k = idx - 1;
    if (k >= 0 && rounds[k].outcome !== 'T') {
      const candidate = rounds[k].outcome as 'P' | 'B';
      let runBeforeTie = 0;
      while (k >= 0 && rounds[k].outcome === candidate) {
        runBeforeTie++;
        k--;
      }
      if (runBeforeTie >= 2) {
        side = candidate;
        effectiveLen = runBeforeTie;
        tieBridged = true;
        tiePaused = true;
      }
    }
  } else {
    side = rounds[idx].outcome as 'P' | 'B';
    while (idx >= 0) {
      const out = rounds[idx].outcome;
      if (out === side) {
        effectiveLen++;
        idx--;
      } else if (
        out === 'T' &&
        !tieBridged &&
        idx - 1 >= 0 &&
        rounds[idx - 1].outcome === side
      ) {
        tieBridged = true;
        idx--;
      } else {
        break;
      }
    }
  }

  if (!side || effectiveLen < 2) {
    return {
      status: 'SEM_SURF',
      side: null,
      length: effectiveLen,
      tieBridged: false,
      tiePaused: false,
      blockedBySixRule: false,
      continuationProbPct: 0,
      breakProbPct: 0,
      sampleCount: 0,
      recommendation: 'NEUTRO',
      summary: 'Sem Surf ativo no momento (mesa sem corrida 2x+ na mesma cor).',
    };
  }

  const opp: 'P' | 'B' = side === 'P' ? 'B' : 'P';
  const sideName = side === 'P' ? 'Azul (Jogador)' : 'Vermelho (Banca)';

  if (tiePaused) {
    return {
      status: 'PAUSA_EMPATE',
      side,
      length: effectiveLen,
      tieBridged: true,
      tiePaused: true,
      blockedBySixRule: false,
      continuationProbPct: 50,
      breakProbPct: 50,
      sampleCount: 0,
      recommendation: 'PAUSAR_EMPATE',
      summary: `Empate saiu após ${effectiveLen}x ${sideName}. Pausar 1 jogada para confirmar se o Surf continua.`,
    };
  }

  // Regra estrita do Surf: a partir da 6ª casa da mesma cor, proibido apostar a favor ou contra
  if (effectiveLen >= 6) {
    return {
      status: 'BLOQUEADO_6_MAIS',
      side,
      length: effectiveLen,
      tieBridged,
      tiePaused: false,
      blockedBySixRule: true,
      continuationProbPct: 50,
      breakProbPct: 50,
      sampleCount: 0,
      recommendation: 'BLOQUEADO',
      summary: `BLOQUEADO (${effectiveLen}ª casa seguida de ${sideName}): a partir da 6ª casa fica proibido apostar a favor ou contra.`,
    };
  }

  const checkLen = Math.min(effectiveLen, 4);
  let continued = 0;
  let broke = 0;
  let run = 0;
  for (let i = 0; i < rounds.length - 1; i++) {
    const out = rounds[i].outcome;
    if (out === side) {
      run++;
    } else if (out !== 'T') {
      run = 0;
    }
    if (run >= checkLen && rounds[i].outcome === side) {
      const next = rounds[i + 1].outcome;
      if (next === side) continued++;
      else if (next === opp) broke++;
    }
  }

  const totalSamples = continued + broke;
  const maxHist = Math.max(2, bySide[side].maxHistoricalStreak);
  const continuationProbPct =
    totalSamples > 0
      ? Number(((continued / totalSamples) * 100).toFixed(1))
      : effectiveLen >= 3
      ? 62
      : 50;
  const breakProbPct =
    totalSamples > 0
      ? Number(((broke / totalSamples) * 100).toFixed(1))
      : 100 - continuationProbPct;

  const twoBucket = bySide[side].byLength[0];
  const twoToThreeCount =
    bySide[side].byLength[1].occurrences +
    bySide[side].byLength[2].occurrences +
    bySide[side].byLength[3].occurrences;
  const twoEndedAtTwo = twoBucket.endedCount;
  const surfBirthRate =
    twoToThreeCount + twoEndedAtTwo > 0
      ? twoToThreeCount / (twoToThreeCount + twoEndedAtTwo)
      : 0.48;

  if (effectiveLen >= 3) {
    const atExhaustion =
      effectiveLen === 5 ||
      (totalSamples >= 3 && breakProbPct >= 62) ||
      (effectiveLen >= Math.max(5, maxHist) && totalSamples >= 2 && broke > continued);

    if (atExhaustion) {
      return {
        status: 'RISCO_QUEBRA',
        side,
        length: effectiveLen,
        tieBridged,
        tiePaused: false,
        blockedBySixRule: false,
        continuationProbPct,
        breakProbPct,
        sampleCount: totalSamples,
        recommendation: 'QUEBRAR',
        summary: `Alerta de Quebra (${effectiveLen}ª casa ${sideName}): zona de exaustão antes do bloqueio da 6ª casa (${breakProbPct.toFixed(0)}% quebras).`,
      };
    }

    return {
      status: 'SURF_ATIVO',
      side,
      length: effectiveLen,
      tieBridged,
      tiePaused: false,
      blockedBySixRule: false,
      continuationProbPct,
      breakProbPct,
      sampleCount: totalSamples,
      recommendation: 'SURFAR',
      summary: `Surf ideal de ${sideName} na ${effectiveLen}ª casa${tieBridged ? ' (pós-ponte Empate)' : ''} · continuação ${continuationProbPct.toFixed(0)}%.`,
    };
  }

  if (surfBirthRate >= 0.45 || (totalSamples >= 2 && continued >= broke)) {
    return {
      status: 'INICIO_SURF',
      side,
      length: effectiveLen,
      tieBridged,
      tiePaused: false,
      blockedBySixRule: false,
      continuationProbPct: Math.max(continuationProbPct, Number((surfBirthRate * 100).toFixed(1))),
      breakProbPct: 100 - Math.max(continuationProbPct, Number((surfBirthRate * 100).toFixed(1))),
      sampleCount: totalSamples,
      recommendation: 'SURFAR',
      summary: `Início de Surf em ${sideName} (2x seguidas · histórico virou 3x+ em ${(surfBirthRate * 100).toFixed(0)}%).`,
    };
  }

  return {
    status: 'SEM_SURF',
    side,
    length: effectiveLen,
    tieBridged,
    tiePaused: false,
    blockedBySixRule: false,
    continuationProbPct,
    breakProbPct,
    sampleCount: totalSamples,
    recommendation: 'QUEBRAR',
    summary: `${sideName} 2x tende a quebrar nesta mesa (virou 3x+ apenas ${(surfBirthRate * 100).toFixed(0)}%).`,
  };
}

export function analyzeStreaks(rounds: BacBoRoundRecord[]): StreakReport {
  const bySide: Record<BacBoOutcome, SideStreakSummary> = {
    P: createEmptySide('P', 'Azul (Jogador)'),
    B: createEmptySide('B', 'Vermelho (Banca)'),
    T: createEmptySide('T', 'Amarelo (Empate)'),
  };

  if (rounds.length === 0) {
    return {
      currentSide: null,
      currentLength: 0,
      bySide,
      recentRuns: [],
      surf: analyzeSurf([], bySide),
    };
  }

  const runs: {
    outcome: BacBoOutcome;
    length: number;
    endedAtRound: number;
    nextOutcome: BacBoOutcome | null;
  }[] = [];
  let runOutcome = rounds[0].outcome;
  let runLen = 1;

  for (let i = 1; i < rounds.length; i++) {
    const cur = rounds[i].outcome;
    if (cur === runOutcome) {
      runLen++;
    } else {
      runs.push({
        outcome: runOutcome,
        length: runLen,
        endedAtRound: rounds[i - 1].roundNumber,
        nextOutcome: cur,
      });
      runOutcome = cur;
      runLen = 1;
    }
  }
  // Corrida atualmente em curso no final do histórico
  runs.push({
    outcome: runOutcome,
    length: runLen,
    endedAtRound: rounds[rounds.length - 1].roundNumber,
    nextOutcome: null,
  });

  for (const r of runs) {
    const side = bySide[r.outcome];
    if (r.length > side.maxHistoricalStreak) {
      side.maxHistoricalStreak = r.length;
    }
    if (r.length >= 2) {
      const bucket = getBucket(side.byLength, r.length);
      if (bucket) {
        bucket.occurrences++;
        if (r.nextOutcome !== null) {
          bucket.endedCount++;
          bucket.followedBy[r.nextOutcome]++;
        }
      }
    }
  }

  const lastRun = runs[runs.length - 1];
  bySide[lastRun.outcome].currentStreak = lastRun.length;

  return {
    currentSide: lastRun.outcome,
    currentLength: lastRun.length,
    bySide,
    recentRuns: runs
      .filter((r) => r.length >= 2)
      .slice(-8)
      .reverse()
      .map((r) => ({
        outcome: r.outcome,
        length: r.length,
        endedAtRound: r.endedAtRound,
      })),
    surf: analyzeSurf(rounds, bySide),
  };
}
