import {
  BacBoRoundRecord,
  BigRoadColumn,
  BigRoadGridCell,
  DerivedRoadMark,
  DerivedRoadsReport,
} from './types';

/**
 * Constrói as colunas da Estrada Principal (Big Road) agrupando sequências de Azul (P) e Vermelho (B).
 * Empates (T) não quebram a coluna nem mudam o lado — ficam marcados na coluna ativa.
 */
export function buildBigRoad(rounds: BacBoRoundRecord[]): {
  columns: BigRoadColumn[];
  leadingTies: number;
} {
  const columns: BigRoadColumn[] = [];
  let leadingTies = 0;

  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    if (r.outcome === 'T') {
      if (columns.length === 0) {
        leadingTies++;
      } else {
        columns[columns.length - 1].tieCount++;
        columns[columns.length - 1].endRoundIndex = i;
      }
      continue;
    }

    const lastCol = columns.length > 0 ? columns[columns.length - 1] : null;
    if (!lastCol || lastCol.side !== r.outcome) {
      columns.push({
        side: r.outcome,
        length: 1,
        tieCount: 0,
        startRoundIndex: i,
        endRoundIndex: i,
      });
    } else {
      lastCol.length++;
      lastCol.endRoundIndex = i;
    }
  }

  return { columns, leadingTies };
}

/**
 * Computa uma Estrada Derivada padrão de Bacará/Bac Bo (Big Eye Boy, Small Road ou Cockroach Pig)
 * usando lookback k = 1, 2 ou 3 colunas atrás na Big Road.
 * - ESTAVEL (Vermelho nas estradas derivadas): simetria/previsibilidade estrutural
 * - CAOTICO (Azul nas estradas derivadas): alternância/irregularidade
 */
function computeSingleDerivedRoad(
  columns: BigRoadColumn[],
  lookback: 1 | 2 | 3
): DerivedRoadMark[] {
  const marks: DerivedRoadMark[] = [];
  if (columns.length <= lookback) return marks;

  for (let c = lookback; c < columns.length; c++) {
    const colLen = columns[c].length;
    for (let r = 0; r < colLen; r++) {
      // Primeira célula válida só começa na coluna (lookback, linha 1) ou (lookback + 1, linha 0)
      if (c === lookback && r === 0) continue;

      if (r === 0) {
        // Mudança de coluna: compara profundidade da coluna anterior (c - 1) vs (c - 1 - lookback)
        if (c - 1 - lookback < 0) continue;
        const lenA = columns[c - 1].length;
        const lenB = columns[c - 1 - lookback].length;
        marks.push(lenA === lenB ? 'ESTAVEL' : 'CAOTICO');
      } else {
        // Continuação vertical: compara linha r contra a coluna de referência (c - lookback)
        const refLen = columns[c - lookback].length;
        // Se refLen também tem entrada na linha r (refLen >= r + 1), OU se ambas já ultrapassaram em >1 (dragão): ESTAVEL
        // Se r === refLen (exatamente 1 casa além do fim da coluna de referência): CAOTICO
        if (refLen >= r + 1 || r >= refLen + 1) {
          marks.push('ESTAVEL');
        } else {
          marks.push('CAOTICO');
        }
      }
    }
  }

  return marks;
}

function detectMirrorInsight(columns: BigRoadColumn[]): {
  active: boolean;
  action: 'CONTINUE' | 'FLIP' | null;
  suggestedSide: 'P' | 'B' | null;
  description: string | null;
} {
  if (columns.length < 3) {
    return { active: false, action: null, suggestedSide: null, description: null };
  }
  const n = columns.length;
  const cur = columns[n - 1];
  const prev1 = columns[n - 2];
  const prev2 = columns[n - 3];

  // Espelho de 5 colunas: [A, B, C, B, A] -> cur tenta igualar A ou virar após atingir A
  if (n >= 5) {
    const prev3 = columns[n - 4];
    const prev4 = columns[n - 5];
    if (prev1.length === prev3.length && cur.length <= prev4.length) {
      if (cur.length < prev4.length && prev4.length >= 2) {
        return {
          active: true,
          action: 'CONTINUE',
          suggestedSide: cur.side,
          description: `Espelho simétrico 5 colunas (${prev4.length}-${prev3.length}-${prev2.length}-${prev1.length}-${cur.length}→${prev4.length}) aponta continuidade`,
        };
      }
      if (cur.length === prev4.length && prev4.length >= 2 && cur.length <= 4) {
        const opp: 'P' | 'B' = cur.side === 'P' ? 'B' : 'P';
        return {
          active: true,
          action: 'FLIP',
          suggestedSide: opp,
          description: `Espelho simétrico completou profundidade ${cur.length} (${prev4.length}-${prev3.length}-${prev2.length}-${prev1.length}-${cur.length}) → troca de coluna`,
        };
      }
    }
  }

  // Espelho simples de 3 colunas: [A, B, A]
  if (prev2.length >= 2 && prev1.length <= 2) {
    if (cur.length < prev2.length && cur.length >= 1 && prev2.length <= 4) {
      return {
        active: true,
        action: 'CONTINUE',
        suggestedSide: cur.side,
        description: `Espelho de colunas (${prev2.length}-${prev1.length}-${cur.length}) projeta igualar profundidade ${prev2.length}`,
      };
    }
    if (cur.length === prev2.length && cur.length >= 2 && cur.length <= 4) {
      const opp: 'P' | 'B' = cur.side === 'P' ? 'B' : 'P';
      return {
        active: true,
        action: 'FLIP',
        suggestedSide: opp,
        description: `Espelho (${prev2.length}-${prev1.length}-${cur.length}) fechado → sinal de retorno para cor oposta`,
      };
    }
  }

  return { active: false, action: null, suggestedSide: null, description: null };
}

/**
 * Analisa Big Road + 3 Estradas Derivadas (Big Eye Boy, Small Road, Cockroach Pig),
 * entropia/caos da mesa, simetria em espelho e pós-disrupção para decidir quando operar ou ficar de fora.
 */
export function analyzeDerivedRoads(rounds: BacBoRoundRecord[]): DerivedRoadsReport {
  const { columns } = buildBigRoad(rounds);
  const bigEyeBoy = computeSingleDerivedRoad(columns, 1);
  const smallRoad = computeSingleDerivedRoad(columns, 2);
  const cockroachPig = computeSingleDerivedRoad(columns, 3);

  const lastBigEye = bigEyeBoy.length > 0 ? bigEyeBoy[bigEyeBoy.length - 1] : null;
  const lastSmallRoad = smallRoad.length > 0 ? smallRoad[smallRoad.length - 1] : null;
  const lastCockroach = cockroachPig.length > 0 ? cockroachPig[cockroachPig.length - 1] : null;

  const lastMarks = [lastBigEye, lastSmallRoad, lastCockroach].filter(
    (m): m is DerivedRoadMark => m !== null
  );

  let alignment: DerivedRoadsReport['alignment'] = 'INCOMPLETO';
  if (lastMarks.length >= 2) {
    const estCount = lastMarks.filter((m) => m === 'ESTAVEL').length;
    const caoCount = lastMarks.filter((m) => m === 'CAOTICO').length;
    if (estCount === lastMarks.length) alignment = 'TODOS_ESTAVEIS';
    else if (caoCount === lastMarks.length) alignment = 'TODOS_CAOTICOS';
    else alignment = 'DIVIDIDO';
  }

  const combinedRecent = [
    ...bigEyeBoy.slice(-6),
    ...smallRoad.slice(-6),
    ...cockroachPig.slice(-6),
  ];
  const stabilityPct =
    combinedRecent.length > 0
      ? Number(
          (
            (combinedRecent.filter((m) => m === 'ESTAVEL').length / combinedRecent.length) *
            100
          ).toFixed(1)
        )
      : 50;

  // Índice de caos / entropia sobre as últimas 10 colunas da Big Road
  const recentCols = columns.slice(-10);
  let choppyIndex = 0.5;
  if (recentCols.length >= 4) {
    const lengths = recentCols.map((c) => c.length);
    const meanLen = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    let transitions = 0;
    let nonPeriodicTransitions = 0;
    for (let i = 1; i < lengths.length; i++) {
      if (lengths[i] !== lengths[i - 1]) transitions++;
      if (i >= 2 && lengths[i] !== lengths[i - 1] && lengths[i] !== lengths[i - 2]) {
        nonPeriodicTransitions++;
      }
    }
    const irregularity = transitions / Math.max(1, lengths.length - 1);
    const nonPeriodicIrregularity =
      lengths.length >= 3 ? nonPeriodicTransitions / Math.max(1, lengths.length - 2) : irregularity;
    const tieHeavy =
      recentCols.reduce((acc, c) => acc + c.tieCount, 0) / Math.max(1, rounds.slice(-16).length);

    const cleanAlternation = lengths.filter((l) => l === 1).length >= lengths.length - 1;
    const cleanSurf = meanLen >= 2.3 && irregularity <= 0.65;
    const periodicRhythm =
      alignment === 'TODOS_ESTAVEIS' && nonPeriodicIrregularity <= 0.25 && tieHeavy < 0.2;

    if (cleanAlternation || cleanSurf || periodicRhythm) {
      choppyIndex = Number(
        Math.min(0.38, tieHeavy * 1.2 + nonPeriodicIrregularity * 0.3 + (1 - stabilityPct / 100) * 0.25).toFixed(2)
      );
    } else {
      const instabilityPenalty = (1 - stabilityPct / 100) * 0.35;
      const dividedPenalty = alignment === 'DIVIDIDO' ? 0.24 : alignment === 'TODOS_CAOTICOS' ? 0.1 : 0.04;
      choppyIndex = Number(
        Math.min(1, nonPeriodicIrregularity * 0.55 + dividedPenalty + instabilityPenalty + tieHeavy * 0.85).toFixed(2)
      );
    }
  }

  // Disrupção imediata: uma sequência longa (>=5) acabou de quebrar há 1 rodada em meio a empate/indefinição
  const justBrokeLongStreak =
    columns.length >= 2 &&
    columns[columns.length - 2].length >= 5 &&
    columns[columns.length - 1].length === 1;

  // Coerência recente de margem numérica dos dados (quando houver totais P vs B)
  const marginRounds = rounds
    .slice(-8)
    .filter((r) => r.playerTotal !== null && r.bankerTotal !== null);
  const avgWinMargin =
    marginRounds.length >= 3
      ? Number(
          (
            marginRounds.reduce(
              (acc, r) => acc + Math.abs((r.playerTotal ?? 0) - (r.bankerTotal ?? 0)),
              0
            ) / marginRounds.length
          ).toFixed(2)
        )
      : null;

  const mirror = detectMirrorInsight(columns);

  let summary = 'Estradas derivadas ainda em formação.';
  if (alignment === 'TODOS_ESTAVEIS') {
    summary = `Estradas Derivadas 100% Estáveis (${lastMarks.length}/${lastMarks.length}): padrão estrutural regular na Big Road.`;
  } else if (alignment === 'TODOS_CAOTICOS') {
    summary = `Estradas Derivadas em Contra-Ritmo (${lastMarks.length}/${lastMarks.length} Azuis): favorece alternância limpa ou espelho.`;
  } else if (alignment === 'DIVIDIDO') {
    summary = `Estradas Derivadas divididas (Big Eye/Small/Barata em conflito · caos ${(choppyIndex * 100).toFixed(0)}%) — risco de ruído.`;
  }

  return {
    bigRoadColumns: columns,
    bigEyeBoy,
    smallRoad,
    cockroachPig,
    lastBigEye,
    lastSmallRoad,
    lastCockroach,
    alignment,
    stabilityPct,
    choppyIndex,
    justBrokeLongStreak,
    avgWinMargin,
    mirrorInsight: mirror.description,
    mirrorAction: mirror.action,
    mirrorSuggestedSide: mirror.suggestedSide,
    summary,
  };
}

/**
 * Converte colunas lógicas da Big Road em coordenadas visuais 2D (6 linhas × N colunas),
 * aplicando dobra em cauda de dragão (Dragon Tail) para a direita quando >6 linhas ou colisão.
 */
export function buildBigRoadGridCells(
  columns: BigRoadColumn[],
  maxRows = 6
): { cells: BigRoadGridCell[]; totalCols: number } {
  const occupied = new Set<string>();
  const cells: BigRoadGridCell[] = [];
  let maxColUsed = 0;

  for (let colIdx = 0; colIdx < columns.length; colIdx++) {
    const colDef = columns[colIdx];
    let baseCol = colIdx;
    while (occupied.has(`${baseCol},0`)) {
      baseCol++;
    }

    let curCol = baseCol;
    let curRow = 0;

    for (let step = 0; step < colDef.length; step++) {
      if (step > 0) {
        const nextRow = curRow + 1;
        if (nextRow < maxRows && !occupied.has(`${curCol},${nextRow}`)) {
          curRow = nextRow;
        } else {
          curCol++;
        }
      }
      occupied.add(`${curCol},${curRow}`);
      if (curCol > maxColUsed) maxColUsed = curCol;

      cells.push({
        col: curCol,
        row: curRow,
        side: colDef.side,
        tieCount: step === colDef.length - 1 ? colDef.tieCount : 0,
        colIndex: colIdx,
        stepInCol: step,
      });
    }
  }

  return { cells, totalCols: columns.length > 0 ? maxColUsed + 1 : 0 };
}

export interface DerivedRoadGridCell {
  col: number;
  row: number;
  mark: DerivedRoadMark;
}

/**
 * Organiza marcas de uma Estrada Derivada (ESTAVEL=Vermelho / CAOTICO=Azul) numa matriz de 6 linhas
 * com dobra em dragão, idêntica às telas da Evolution Gaming.
 */
export function buildDerivedRoadGridCells(
  marks: DerivedRoadMark[],
  maxRows = 6
): { cells: DerivedRoadGridCell[]; totalCols: number } {
  if (marks.length === 0) return { cells: [], totalCols: 0 };

  const runs: { mark: DerivedRoadMark; length: number }[] = [];
  for (const m of marks) {
    const last = runs[runs.length - 1];
    if (!last || last.mark !== m) {
      runs.push({ mark: m, length: 1 });
    } else {
      last.length++;
    }
  }

  const occupied = new Set<string>();
  const cells: DerivedRoadGridCell[] = [];
  let maxColUsed = 0;

  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    let baseCol = i;
    while (occupied.has(`${baseCol},0`)) {
      baseCol++;
    }

    let curCol = baseCol;
    let curRow = 0;
    for (let step = 0; step < run.length; step++) {
      if (step > 0) {
        const nextRow = curRow + 1;
        if (nextRow < maxRows && !occupied.has(`${curCol},${nextRow}`)) {
          curRow = nextRow;
        } else {
          curCol++;
        }
      }
      occupied.add(`${curCol},${curRow}`);
      if (curCol > maxColUsed) maxColUsed = curCol;
      cells.push({ col: curCol, row: curRow, mark: run.mark });
    }
  }

  return { cells, totalCols: maxColUsed + 1 };
}

