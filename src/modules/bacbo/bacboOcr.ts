import { BacBoCellEvent } from '../../plugins/browserScanner';
import { validateAndBuildBacBoRound } from './bacboResultProcessor';
import { BacBoOutcome, BacBoPredictionSnapshot, BacBoRoundRecord } from './types';

export interface BacBoOcrIntakeResult {
  newRecords: BacBoRoundRecord[];
  ignoredCount: number;
  lastDetectedSummary: string;
}

export interface BacBoScannedCell {
  outcome: BacBoOutcome;
  total: number | null;
  row: number;
  col: number;
}

export interface BacBoScreenshotScanResult {
  cells: BacBoScannedCell[];
  outcomes: BacBoOutcome[];
  width: number;
  height: number;
  engine: 'ai-vision' | 'hsv-grid';
  notes?: string;
}

export interface BacBoBatchParseResult {
  items: { outcome: BacBoOutcome; total: number | null }[];
  invalidTokens: string[];
}

/**
 * Converte eventos do leitor nativo Android (mais recente no índice 0)
 * para novos registros cronológicos validados, evitando qualquer duplicação.
 */
export function processNativeBacBoDetection(
  itemsNewestFirst: BacBoCellEvent[],
  isFullPlate: boolean,
  existingRounds: BacBoRoundRecord[],
  currentPrediction?: BacBoPredictionSnapshot | null
): BacBoOcrIntakeResult {
  if (!itemsNewestFirst || itemsNewestFirst.length === 0) {
    return { newRecords: [], ignoredCount: 0, lastDetectedSummary: 'Sem leitura' };
  }

  // Inverte para cronológico: oldest -> newest
  const chronological = [...itemsNewestFirst].reverse();
  const sig = (o: BacBoOutcome, t: number | null) => `${o}:${t ?? -1}`;

  let toInsert = chronological;

  if (isFullPlate && existingRounds.length > 0) {
    // Tenta alinhar o fim do histórico atual com o início/meio da leitura da grelha completa
    const tail = existingRounds.slice(-Math.min(6, existingRounds.length));
    const tailSigs = tail.map((r) => sig(r.outcome, r.winningTotal));
    const incomingSigs = chronological.map((c) => sig(c.outcome, c.total > 0 ? c.total : null));

    let matchedEndIdx = -1;
    for (let endIdx = incomingSigs.length; endIdx >= tailSigs.length; endIdx--) {
      let ok = true;
      for (let k = 0; k < tailSigs.length; k++) {
        const inc = incomingSigs[endIdx - tailSigs.length + k];
        const prevSig = tailSigs[k];
        if (inc !== prevSig) {
          const [incOut, incTot] = inc.split(':');
          const [prevOut, prevTot] = prevSig.split(':');
          if (!(incOut === prevOut && (incTot === '-1' || prevTot === '-1'))) {
            ok = false;
            break;
          }
        }
      }
      if (ok) {
        matchedEndIdx = endIdx;
        break;
      }
    }

    if (matchedEndIdx >= 0) {
      toInsert = chronological.slice(matchedEndIdx);
    } else if (existingRounds.length >= 4) {
      const last = existingRounds[existingRounds.length - 1];
      const newest = itemsNewestFirst[0];
      const newestTotal = newest.total > 0 ? newest.total : null;
      if (
        last.outcome === newest.outcome &&
        (last.winningTotal === newestTotal || last.winningTotal === null || newestTotal === null)
      ) {
        toInsert = [];
      }
    }
  }

  const created: BacBoRoundRecord[] = [];
  let ignored = 0;
  const runningRounds = [...existingRounds];
  const isBatch = toInsert.length > 1;
  const baseNow = Date.now();

  for (let idx = 0; idx < toInsert.length; idx++) {
    const item = toInsert[idx];
    const validTotal = item.total >= 2 && item.total <= 12 ? item.total : null;
    const validP =
      typeof item.playerTotal === 'number' && item.playerTotal >= 2 && item.playerTotal <= 12
        ? item.playerTotal
        : null;
    const validB =
      typeof item.bankerTotal === 'number' && item.bankerTotal >= 2 && item.bankerTotal <= 12
        ? item.bankerTotal
        : null;

    let useP = validP;
    let useB = validB;
    if (useP !== null && useB !== null) {
      const derived = useP > useB ? 'P' : useB > useP ? 'B' : 'T';
      if (derived !== item.outcome) {
        useP = null;
        useB = null;
      }
    } else {
      useP = null;
      useB = null;
    }

    const roundTimestamp = isBatch
      ? new Date(baseNow - (toInsert.length - 1 - idx) * 20000).toISOString()
      : new Date(baseNow).toISOString();

    const res = validateAndBuildBacBoRound(
      {
        outcome: item.outcome,
        playerTotal: useP,
        bankerTotal: useB,
        winningTotal: validTotal,
        source: 'ocr',
        timestamp: roundTimestamp,
        skipDuplicateWindow: isBatch,
      },
      runningRounds,
      !isBatch ? currentPrediction : null
    );
    if (res.valid && res.record) {
      created.push(res.record);
      runningRounds.push(res.record);
    } else {
      ignored++;
    }
  }

  const head = itemsNewestFirst[0];
  const scorePart =
    typeof head.playerTotal === 'number' &&
    head.playerTotal >= 2 &&
    typeof head.bankerTotal === 'number' &&
    head.bankerTotal >= 2
      ? ` ${head.playerTotal}×${head.bankerTotal}`
      : head.total >= 2 && head.total <= 12
      ? ` (${head.total})`
      : '';
  const summary = `${head.outcome === 'P' ? 'Player' : head.outcome === 'B' ? 'Banker' : 'Tie'}${scorePart}`;

  return {
    newRecords: created,
    ignoredCount: ignored,
    lastDetectedSummary: summary,
  };
}

/**
 * Converte RGB (0..255) para HSV (H: 0..360, S: 0..1, V: 0..1).
 */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const maxC = Math.max(rf, gf, bf);
  const minC = Math.min(rf, gf, bf);
  const delta = maxC - minC;

  let h = 0;
  if (delta > 0.0001) {
    if (maxC === rf) {
      h = 60 * (((gf - bf) / delta) % 6);
    } else if (maxC === gf) {
      h = 60 * ((bf - rf) / delta + 2);
    } else {
      h = 60 * ((rf - gf) / delta + 4);
    }
    if (h < 0) h += 360;
  }

  const s = maxC > 0 ? delta / maxC : 0;
  return [h, s, maxC];
}

/**
 * Classifica um pixel de círculo Bac Bo (P = Azul, B = Vermelho, T = Dourado/Mostarda/Verde)
 * filtrando tinta branca de dígitos, fundo branco/cinza da grelha e feltro castanho escuro.
 */
export function classifyBacBoPixelHsv(r: number, g: number, b: number): BacBoOutcome | null {
  const [h, s, v] = rgbToHsv(r, g, b);
  if (s < 0.16 || v < 0.16) return null;
  if (s < 0.22 && v > 0.65) return null;

  // Player (Azul vivo ou esmaecido na vinheta esquerda)
  if (h >= 186 && h <= 255 && s >= 0.17 && v >= 0.22) {
    return 'P';
  }
  // Banker (Vermelho vivo ou levemente esmaecido à esquerda — separado do castanho/dourado)
  if ((h <= 20 || h >= 330) && s >= 0.24 && v >= 0.22) {
    return 'B';
  }
  // Tie (Dourado/Mostarda brilhante da grelha ou Verde — exclui castanho escuro <= 0.59 val)
  if ((h >= 24 && h <= 62 && s >= 0.40 && v >= 0.60) || (h >= 82 && h <= 165 && s >= 0.26)) {
    return 'T';
  }
  return null;
}

function isWhiteGridBackgroundPixel(r: number, g: number, b: number): boolean {
  const [, s, v] = rgbToHsv(r, g, b);
  return s <= 0.22 && v >= 0.72;
}

function isWhiteGlyphPixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const lum = (r + g + b) / 3;
  // Tinta branca brilhante dentro de bola colorida (baixa saturação, alta luminância)
  return lum >= 182 && maxC >= 195 && maxC - minC <= 64;
}

const GLYPH_TEMPLATES_5X7: Record<string, string[]> = {
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '1': ['00100', '01100', '10100', '00100', '00100', '00100', '11111'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  // Letras de rejeição para grelhas tipo P/B/T não confundirem com dígitos
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
};

function scoreGlyphPatch(
  grid: Uint8Array,
  gw: number,
  xStart: number,
  xEnd: number,
  yStart: number,
  yEnd: number,
  candidates: string[]
): { char: string; score: number } | null {
  const bw = xEnd - xStart + 1;
  const bh = yEnd - yStart + 1;
  if (bw < 2 || bh < 4) return null;

  const sampled = new Float32Array(35);
  for (let ty = 0; ty < 7; ty++) {
    const sy0 = yStart + Math.floor((ty * bh) / 7);
    const sy1 = Math.max(sy0, yStart + Math.floor(((ty + 1) * bh) / 7) - 1);
    for (let tx = 0; tx < 5; tx++) {
      const sx0 = xStart + Math.floor((tx * bw) / 5);
      const sx1 = Math.max(sx0, xStart + Math.floor(((tx + 1) * bw) / 5) - 1);
      let sum = 0;
      let cnt = 0;
      for (let yy = sy0; yy <= sy1; yy++) {
        for (let xx = sx0; xx <= sx1; xx++) {
          sum += grid[yy * gw + xx];
          cnt++;
        }
      }
      sampled[ty * 5 + tx] = cnt > 0 ? (sum / cnt >= 0.36 ? 1 : 0) : 0;
    }
  }

  let bestChar = '';
  let bestScore = -999;

  for (const ch of candidates) {
    const tpl = GLYPH_TEMPLATES_5X7[ch];
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        const tVal = tpl[r][c] === '1' ? 1 : 0;
        const sVal = sampled[r * 5 + c];
        if (tVal === 1 && sVal === 1) tp++;
        else if (tVal === 0 && sVal === 1) fp++;
        else if (tVal === 1 && sVal === 0) fn++;
      }
    }
    const union = tp + fp + fn;
    const iou = union > 0 ? tp / union : 0;
    if (iou > bestScore) {
      bestScore = iou;
      bestChar = ch;
    }
  }

  return bestChar ? { char: bestChar, score: bestScore } : null;
}

/**
 * Reconhece números brancos (2..12) impressos dentro de uma bola colorida do Bead Plate.
 * Retorna null se a célula contiver apenas letras (P/B/T) ou baixa nitidez.
 */
export function recognizeBeadBallNumber(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number
): number | null {
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  if (cw < 10 || ch < 10) return null;

  const padX = Math.max(1, Math.floor(cw * 0.04));
  const padY = Math.max(1, Math.floor(ch * 0.04));
  const rx0 = Math.max(0, x0 + padX);
  const rx1 = Math.min(width - 1, x1 - padX);
  const ry0 = Math.max(0, y0 + padY);
  const ry1 = Math.min(height - 1, y1 - padY);
  const rw = rx1 - rx0 + 1;
  const rh = ry1 - ry0 + 1;
  if (rw < 7 || rh < 7) return null;

  const mask = new Uint8Array(rw * rh);
  let whiteCount = 0;
  let minGX = rw;
  let maxGX = -1;
  let minGY = rh;
  let maxGY = -1;

  for (let y = ry0; y <= ry1; y++) {
    for (let x = rx0; x <= rx1; x++) {
      const idx = (y * width + x) * 4;
      if (isWhiteGlyphPixel(data[idx], data[idx + 1], data[idx + 2])) {
        const lx = x - rx0;
        const ly = y - ry0;
        mask[ly * rw + lx] = 1;
        whiteCount++;
        if (lx < minGX) minGX = lx;
        if (lx > maxGX) maxGX = lx;
        if (ly < minGY) minGY = ly;
        if (ly > maxGY) maxGY = ly;
      }
    }
  }

  if (whiteCount < 6 || maxGX <= minGX || maxGY <= minGY) return null;
  const gw = maxGX - minGX + 1;
  const gh = maxGY - minGY + 1;
  if (gh < 5 || gh > rh * 0.92 || gw > rw * 0.95) return null;

  // Projeção vertical para detetar dois dígitos (10, 11, 12)
  const colCounts = new Array<number>(gw).fill(0);
  for (let lx = minGX; lx <= maxGX; lx++) {
    let c = 0;
    for (let ly = minGY; ly <= maxGY; ly++) {
      c += mask[ly * rw + lx];
    }
    colCounts[lx - minGX] = c;
  }

  let splitRel = -1;
  if (gw >= 7 && gw / gh >= 0.68) {
    let minColVal = 999;
    const searchStart = Math.max(2, Math.floor(gw * 0.16));
    const searchEnd = Math.min(gw - 3, Math.floor(gw * 0.68));
    for (let k = searchStart; k <= searchEnd; k++) {
      if (colCounts[k] < minColVal) {
        minColVal = colCounts[k];
        splitRel = k;
      }
    }
    if (minColVal > Math.max(1, Math.floor(gh * 0.22))) {
      splitRel = -1;
    }
  }

  if (splitRel > 0) {
    let leftEnd = minGX + splitRel - (colCounts[splitRel] === 0 ? 1 : 0);
    let rightStart = minGX + splitRel + 1;
    while (leftEnd > minGX && colCounts[leftEnd - minGX] === 0) leftEnd--;
    while (rightStart < maxGX && colCounts[rightStart - minGX] === 0) rightStart++;
    if (leftEnd >= minGX + 1 && maxGX >= rightStart + 1) {
      const leftRes = scoreGlyphPatch(mask, rw, minGX, leftEnd, minGY, maxGY, ['1', '7', '2']);
      const rightRes = scoreGlyphPatch(mask, rw, rightStart, maxGX, minGY, maxGY, [
        '0',
        '1',
        '2',
        '8',
      ]);
      if (
        leftRes &&
        rightRes &&
        leftRes.char === '1' &&
        (rightRes.char === '0' || rightRes.char === '1' || rightRes.char === '2') &&
        leftRes.score >= 0.36 &&
        rightRes.score >= 0.38
      ) {
        const val = 10 + Number(rightRes.char);
        if (val >= 10 && val <= 12) return val;
      }
    }
  }

  // Caso especial: '11' colado sem vale fundo mas largo ou estreito duplo
  const singleRes = scoreGlyphPatch(mask, rw, minGX, maxGX, minGY, maxGY, [
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    'P',
    'B',
    'T',
  ]);
  if (!singleRes || singleRes.score < 0.42) return null;
  if (singleRes.char === 'P' || singleRes.char === 'B' || singleRes.char === 'T') {
    return null;
  }
  const num = Number(singleRes.char);
  return Number.isInteger(num) && num >= 2 && num <= 9 ? num : null;
}

/**
 * Detetor determinístico offline da grelha Bead Plate (6 linhas) sobre buffer RGBA.
 * 1) Isola âncoras Azuis (P) e Vermelhas (B) para eliminar bordas externas castanhas/douradas
 * 2) Segmenta colunas preenchidas e até 6 linhas da grelha
 * 3) Valida contexto de grelha branca para colunas puramente Tie
 * 4) Extrai cor (P/B/T) E número branco interno (2..12) em ordem cronológica (esq->dir, topo->base).
 */
export function scanBacBoBeadPlateCanvasData(
  data: Uint8ClampedArray,
  width: number,
  height: number
): BacBoScannedCell[] {
  if (width < 48 || height < 24) return [];

  const step = Math.max(1, Math.floor(Math.min(width, height) / 90));
  let anchorMinX = width;
  let anchorMaxX = -1;
  let anchorMinY = height;
  let anchorMaxY = -1;
  let anchorCount = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const [h, s, v] = rgbToHsv(data[idx], data[idx + 1], data[idx + 2]);
      const anyP = h >= 188 && h <= 254 && s >= 0.18 && v >= 0.22;
      const anyB = (h <= 20 || h >= 330) && s >= 0.24 && v >= 0.22;
      if (anyP || anyB) {
        anchorCount++;
        if (x < anchorMinX) anchorMinX = x;
        if (x > anchorMaxX) anchorMaxX = x;
        if (y < anchorMinY) anchorMinY = y;
        if (y > anchorMaxY) anchorMaxY = y;
      }
    }
  }

  let gridTop = 0;
  let gridBottom = height - 1;
  let scanLeft = 0;
  let scanRight = width - 1;

  if (anchorCount >= 10 && anchorMaxY > anchorMinY + 12 && anchorMaxX > anchorMinX + 12) {
    const spanY = anchorMaxY - anchorMinY;
    const padY = Math.max(2, Math.round(spanY * 0.045));
    gridTop = Math.max(0, anchorMinY - padY);
    gridBottom = Math.min(height - 1, anchorMaxY + padY);
    const estRowH = Math.max(8, Math.floor((gridBottom - gridTop) / 6));
    scanLeft = Math.max(0, anchorMinX - Math.round(estRowH * 0.25));
    scanRight = Math.min(width - 1, anchorMaxX + Math.round(estRowH * 1.15));
  }

  const gridH = gridBottom - gridTop + 1;
  const rows = gridH >= 48 ? 6 : 1;
  const rowH = gridH / rows;
  const colStep = Math.max(1, Math.round(rowH / 12));
  const yStep = Math.max(1, Math.round(rowH / 10));

  const xBins = Math.max(1, Math.floor((scanRight - scanLeft) / colStep) + 1);
  const colHits = new Array<number>(xBins).fill(0);
  let yRowsChecked = 0;

  const yStartScan = gridTop + Math.max(1, Math.round(rowH * 0.12));
  const yEndScan = gridBottom - Math.round(rowH * 0.12);
  for (let y = yStartScan; y <= yEndScan; y += yStep) {
    yRowsChecked++;
    for (let bi = 0; bi < xBins; bi++) {
      const x = Math.min(scanRight, scanLeft + bi * colStep);
      const idx = (y * width + x) * 4;
      if (classifyBacBoPixelHsv(data[idx], data[idx + 1], data[idx + 2])) {
        colHits[bi]++;
      }
    }
  }
  if (yRowsChecked < 3) return [];

  const minColBinHits = Math.max(2, Math.floor(yRowsChecked / 7));
  const rawBands: { xStart: number; xEnd: number }[] = [];
  let inBand = false;
  let bandStart = scanLeft;

  for (let bi = 0; bi < xBins; bi++) {
    const x = Math.min(scanRight, scanLeft + bi * colStep);
    if (colHits[bi] >= minColBinHits) {
      if (!inBand) {
        inBand = true;
        bandStart = x;
      }
    } else if (inBand) {
      if (x - bandStart >= Math.max(4, rowH * 0.35)) {
        rawBands.push({ xStart: bandStart, xEnd: x });
      }
      inBand = false;
    }
  }
  if (inBand && scanRight - bandStart >= Math.max(4, rowH * 0.35)) {
    rawBands.push({ xStart: bandStart, xEnd: scanRight });
  }

  const colIntervals: { xStart: number; xEnd: number }[] = [];
  for (const band of rawBands) {
    const bw = band.xEnd - band.xStart;
    // Ignora meia-bola cortada na borda extrema esquerda
    if (band.xStart <= 2 && bw < rowH * 0.45) {
      continue;
    }
    const subCols = bw < rowH * 1.45 ? 1 : Math.max(1, Math.round(bw / Math.max(6, rowH * 0.98)));
    const subW = bw / subCols;
    for (let sc = 0; sc < subCols; sc++) {
      const c0 = Math.round(band.xStart + sc * subW);
      const c1 = Math.round(band.xStart + (sc + 1) * subW);
      if (c1 - c0 >= 4) {
        colIntervals.push({ xStart: c0, xEnd: c1 });
      }
    }
  }

  const cells: BacBoScannedCell[] = [];
  let acceptedColIdx = 0;
  for (const col of colIntervals) {
    const marginX = Math.max(1, Math.floor((col.xEnd - col.xStart) / 6));
    const x0 = Math.max(0, col.xStart + marginX);
    const x1 = Math.min(width - 1, col.xEnd - marginX);
    if (x1 <= x0) continue;

    // Verifica se a faixa da coluna pertence ao cartão branco (evita feltro castanho puro)
    const cxCol = Math.floor((x0 + x1) / 2);
    let whiteBgSamples = 0;
    let colPbCount = 0;
    for (let y = gridTop; y <= gridBottom; y += Math.max(1, Math.floor(rowH / 6))) {
      const idx = (y * width + cxCol) * 4;
      if (isWhiteGridBackgroundPixel(data[idx], data[idx + 1], data[idx + 2])) {
        whiteBgSamples++;
      }
      const out = classifyBacBoPixelHsv(data[idx], data[idx + 1], data[idx + 2]);
      if (out === 'P' || out === 'B') colPbCount++;
    }
    if (colPbCount === 0 && whiteBgSamples < 2) {
      continue;
    }

    const colCells: BacBoScannedCell[] = [];
    for (let r = 0; r < rows; r++) {
      const y0 = Math.max(0, Math.round(gridTop + r * rowH + rowH * 0.14));
      const y1 = Math.min(height - 1, Math.round(gridTop + (r + 1) * rowH - rowH * 0.14));
      if (y1 <= y0) continue;

      let votesP = 0;
      let votesB = 0;
      let votesT = 0;
      let totalSamples = 0;
      const sx = Math.max(1, Math.floor((x1 - x0) / 4));
      const sy = Math.max(1, Math.floor((y1 - y0) / 4));

      for (let y = y0; y <= y1; y += sy) {
        for (let x = x0; x <= x1; x += sx) {
          totalSamples++;
          const idx = (y * width + x) * 4;
          const rVal = data[idx];
          const gVal = data[idx + 1];
          const bVal = data[idx + 2];
          let out = classifyBacBoPixelHsv(rVal, gVal, bVal);
          if (!out && whiteBgSamples >= 2) {
            const [h, s, v] = rgbToHsv(rVal, gVal, bVal);
            if (h >= 20 && h <= 64 && s >= 0.36 && v >= 0.5) {
              out = 'T';
            }
          }
          if (out === 'P') votesP++;
          else if (out === 'B') votesB++;
          else if (out === 'T') votesT++;
        }
      }

      const best = Math.max(votesP, votesB, votesT);
      if (totalSamples >= 4 && best >= Math.max(3, Math.floor(totalSamples * 0.2))) {
        const outcome: BacBoOutcome =
          votesP === best ? 'P' : votesT === best ? 'T' : 'B';
        const detectedNumber = recognizeBeadBallNumber(data, width, height, x0, x1, y0, y1);
        colCells.push({
          outcome,
          total: detectedNumber,
          row: r,
          col: acceptedColIdx,
        });
      }
    }

    if (colCells.length > 0) {
      cells.push(...colCells);
      acceptedColIdx++;
    }
  }

  return cells;
}

async function fileToBase64DataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Erro ao ler ficheiro.'));
    reader.readAsDataURL(file);
  });
}

function parseJsonSafe(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('<')) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Scanner de imagem de Bead Plate Bac Bo para pré-carregar mesas ou prints:
 * - Suporta recorte apenas dos resultados anteriores OU print completo da mesa
 * - Tenta extração via servidor Vision se disponível (browser/PC), com parse seguro sem nunca quebrar com HTML
 * - Fallback imediato para o motor local HSV 2D offline (incluindo recorte automático inferior-esquerdo se necessário).
 */
export async function scanBacBoScreenshotImage(
  file: File,
  options?: {
    fullImage?: boolean;
    roiTopPct?: number;
    roiHeightPct?: number;
    tryServerVision?: boolean;
  }
): Promise<BacBoScreenshotScanResult> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return { cells: [], outcomes: [], width: bitmap.width, height: bitmap.height, engine: 'hsv-grid' };
  }

  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const looksLikeCroppedPlate = canvas.width / Math.max(1, canvas.height) >= 1.9;
  const useFullImage = options?.fullImage ?? looksLikeCroppedPlate;

  const topPct = useFullImage ? 0 : (options?.roiTopPct ?? 64);
  const heightPct = useFullImage ? 100 : (options?.roiHeightPct ?? 28);

  const topY = Math.max(0, Math.floor(canvas.height * (topPct / 100)));
  const cropH = Math.max(24, Math.min(canvas.height - topY, Math.floor(canvas.height * (heightPct / 100))));
  const imgData = ctx.getImageData(0, topY, canvas.width, cropH);

  const shouldTryServer =
    options?.tryServerVision !== false &&
    typeof window !== 'undefined' &&
    !window.location.protocol.startsWith('capacitor');

  if (shouldTryServer) {
    try {
      let imagePayload: string;
      if (!useFullImage) {
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = canvas.width;
        cropCanvas.height = cropH;
        const cropCtx = cropCanvas.getContext('2d');
        if (cropCtx) {
          cropCtx.putImageData(imgData, 0, 0);
          imagePayload = cropCanvas.toDataURL('image/jpeg', 0.92);
        } else {
          imagePayload = await fileToBase64DataUrl(file);
        }
      } else {
        imagePayload = await fileToBase64DataUrl(file);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch('/api/analyze-bacbo-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePayload,
          mimeType: file.type || 'image/jpeg',
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const rawText = await res.text();
        const json = parseJsonSafe(rawText) as {
          cellsChronological?: { outcome: BacBoOutcome; total: number | null }[];
          notes?: string;
        } | null;
        if (json && Array.isArray(json.cellsChronological) && json.cellsChronological.length >= 4) {
          const cells: BacBoScannedCell[] = json.cellsChronological.map((c, idx) => ({
            outcome: c.outcome,
            total: typeof c.total === 'number' && c.total >= 2 && c.total <= 12 ? c.total : null,
            row: idx % 6,
            col: Math.floor(idx / 6),
          }));
          return {
            cells,
            outcomes: cells.map((c) => c.outcome),
            width: canvas.width,
            height: canvas.height,
            engine: 'ai-vision',
            notes: json.notes,
          };
        }
      }
    } catch {
      // Fallback silencioso para o scanner local HSV 2D offline
    }
  }

  let cells = scanBacBoBeadPlateCanvasData(imgData.data, imgData.width, imgData.height);

  // Fallback automático: se o utilizador enviou captura completa com a opção de recorte ligada,
  // tenta varrer o quadrante inferior-esquerdo (onde fica o Bead Plate na Kwanzabet) e a imagem inteira.
  if (cells.length < 4 && canvas.width >= 200 && canvas.height >= 120) {
    const quadW = Math.floor(canvas.width * 0.45);
    const quadY = Math.floor(canvas.height * 0.62);
    const quadH = Math.max(24, canvas.height - quadY - Math.floor(canvas.height * 0.04));
    if (quadW >= 48 && quadH >= 24) {
      const quadData = ctx.getImageData(0, quadY, quadW, quadH);
      const quadCells = scanBacBoBeadPlateCanvasData(quadData.data, quadData.width, quadData.height);
      if (quadCells.length > cells.length) {
        cells = quadCells;
      }
    }
    if (cells.length < 4 && !useFullImage) {
      const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const fullCells = scanBacBoBeadPlateCanvasData(fullData.data, fullData.width, fullData.height);
      if (fullCells.length > cells.length) {
        cells = fullCells;
      }
    }
  }

  return {
    cells,
    outcomes: cells.map((c) => c.outcome),
    width: canvas.width,
    height: canvas.height,
    engine: 'hsv-grid',
  };
}

/**
 * Analisa texto/lote de jogadas anteriores.
 * Suporta tanto formato compacto ("P8 B10 T7") quanto formato [NÚMERO, COR] ("8 AZUL, 10 VERMELHO, 7 EMPATE").
 */
export function parseBacBoBatchSequence(rawText: string): BacBoBatchParseResult {
  const items: { outcome: BacBoOutcome; total: number | null }[] = [];
  const invalidTokens: string[] = [];

  if (!rawText || !rawText.trim()) {
    return { items, invalidTokens };
  }

  const mapColorToken = (tok: string): BacBoOutcome | null => {
    const u = tok.trim().toUpperCase();
    if (u === 'P' || u === 'J' || u === 'AZUL' || u === 'PLAYER' || u === 'JOGADOR') return 'P';
    if (u === 'B' || u === 'VERMELHO' || u === 'BANKER' || u === 'BANCA') return 'B';
    if (u === 'T' || u === 'E' || u === 'EMPATE' || u === 'AMARELO' || u === 'TIE') return 'T';
    return null;
  };

  const tokens = rawText
    .trim()
    .split(/[\s,;|\n\r/[\]()]+/)
    .filter(Boolean);

  for (let i = 0; i < tokens.length; i++) {
    const upper = tokens[i].trim().toUpperCase();

    // Formato "8 AZUL" / "10 VERMELHO" / "7 EMPATE"
    if (/^\d{1,2}$/.test(upper) && i + 1 < tokens.length) {
      const nextColor = mapColorToken(tokens[i + 1]);
      if (nextColor) {
        const num = Number(upper);
        if (Number.isInteger(num) && num >= 2 && num <= 12) {
          items.push({ outcome: nextColor, total: num });
          i++;
          continue;
        }
        invalidTokens.push(`${tokens[i]} ${tokens[i + 1]}`);
        i++;
        continue;
      }
    }

    // Formato "AZUL 8" / "VERMELHO 10"
    const directColor = mapColorToken(upper);
    if (directColor) {
      let num: number | null = null;
      if (i + 1 < tokens.length && /^\d{1,2}$/.test(tokens[i + 1])) {
        const candidate = Number(tokens[i + 1]);
        if (Number.isInteger(candidate) && candidate >= 2 && candidate <= 12) {
          num = candidate;
          i++;
        }
      }
      items.push({ outcome: directColor, total: num });
      continue;
    }

    const match = /^([PBTEJ])[:\-]?(\d{1,2})?$/.exec(upper);
    if (!match) {
      invalidTokens.push(tokens[i]);
      continue;
    }

    const letter = match[1];
    const outcome: BacBoOutcome =
      letter === 'P' || letter === 'J' ? 'P' : letter === 'B' ? 'B' : 'T';

    let total: number | null = null;
    if (match[2] !== undefined) {
      const parsedNum = Number(match[2]);
      if (!Number.isInteger(parsedNum) || parsedNum < 2 || parsedNum > 12) {
        invalidTokens.push(tokens[i]);
        continue;
      }
      total = parsedNum;
    }

    items.push({ outcome, total });
  }

  return { items, invalidTokens };
}

/**
 * Converte uma sequência pré-sessão em registros cronológicos prontos para o motor do Bac Bo.
 */
export function buildPreSessionBacBoRounds(
  items: { outcome: BacBoOutcome; total: number | null }[],
  existingRounds: BacBoRoundRecord[],
  mode: 'replace' | 'append'
): BacBoRoundRecord[] {
  const baseRounds = mode === 'replace' ? [] : [...existingRounds];
  const running = [...baseRounds];
  const now = Date.now();
  const spacingMs = 20000;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const ts = new Date(now - (items.length - i) * spacingMs).toISOString();
    const res = validateAndBuildBacBoRound(
      {
        outcome: item.outcome,
        winningTotal:
          typeof item.total === 'number' && item.total >= 2 && item.total <= 12 ? item.total : null,
        source: 'import',
        timestamp: ts,
        skipDuplicateWindow: true,
      },
      running,
      null
    );
    if (res.valid && res.record) {
      running.push(res.record);
    }
  }

  return running;
}
