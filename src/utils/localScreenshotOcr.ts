import { BrowserScanner, isNativeAndroidApp } from '../plugins/browserScanner';
import { getRouletteColor } from './rouletteEngine';

export interface ScreenshotAnalysisResult {
  numbersNewestFirst: number[];
  gridDetected: boolean;
  balanceAoa: number | null;
  providerLabel: string;
  aurumActive: boolean;
  notes: string;
}

interface PillCandidate {
  number: number;
  leftX: number;
  centerY: number;
  boxHeight: number;
  colorMatched: boolean;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function sampleCanvasPillColor(
  ctx: CanvasRenderingContext2D,
  imgW: number,
  imgH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  num: number
): 'green' | 'red' | 'black' | null {
  const sx = Math.max(0, Math.floor(x0 - 2));
  const sy = Math.max(0, Math.floor(y0 - 2));
  const ex = Math.min(imgW - 1, Math.ceil(x1 + 2));
  const ey = Math.min(imgH - 1, Math.ceil(y1 + 2));
  const w = Math.max(1, ex - sx + 1);
  const h = Math.max(1, ey - sy + 1);
  const data = ctx.getImageData(sx, sy, w, h).data;

  let greenVotes = 0;
  let redVotes = 0;
  let blackVotes = 0;

  for (let r = 0; r < 5; r++) {
    const py = Math.min(h - 1, Math.floor((r * (h - 1)) / 4));
    for (let c = 0; c < 5; c++) {
      const px = Math.min(w - 1, Math.floor((c * (w - 1)) / 4));
      const idx = (py * w + px) * 4;
      const [hue, sat, val] = rgbToHsv(data[idx], data[idx + 1], data[idx + 2]);
      if (sat < 0.18 && val > 0.65) continue;

      if (hue >= 85 && hue <= 165 && sat >= 0.25 && val >= 0.20) {
        greenVotes++;
      } else if ((hue <= 22 || hue >= 332) && sat >= 0.30 && val >= 0.25) {
        redVotes++;
      } else if ((sat <= 0.35 && val <= 0.32) || val <= 0.24) {
        blackVotes++;
      }
    }
  }

  if (num === 0 && greenVotes >= 2) return 'green';
  if (greenVotes > redVotes && greenVotes >= blackVotes && greenVotes >= 2) return 'green';
  if (redVotes >= 2 && getRouletteColor(num) === 'red') return 'red';
  if (redVotes > greenVotes && redVotes >= blackVotes && redVotes >= 3) return 'red';
  if (blackVotes > redVotes && blackVotes > greenVotes && blackVotes >= 3) return 'black';
  return null;
}

function isSequentialHorizontalRow(row: PillCandidate[]): boolean {
  if (row.length < 6) return false;
  let step3 = 0;
  for (let i = 1; i < row.length; i++) {
    if (row[i].number - row[i - 1].number === 3) step3++;
  }
  return step3 >= 5;
}

function detectFeltRows(rows: PillCandidate[][]): Set<number> {
  const skip = new Set<number>();
  let streak = 0;
  let start = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const isTriple =
      r.length === 3 &&
      r[1].number === r[0].number + 1 &&
      r[2].number === r[1].number + 1 &&
      r[0].number % 3 === 1;
    if (isTriple) {
      if (streak === 0) start = i;
      streak++;
    } else {
      if (streak >= 3) {
        for (let k = start; k < i; k++) skip.add(k);
      }
      streak = 0;
    }
  }
  if (streak >= 3) {
    for (let k = start; k < rows.length; k++) skip.add(k);
  }
  return skip;
}

async function loadImageToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      const maxSide = Math.max(w, h);
      if (maxSide > 1600) {
        const scale = 1600 / maxSide;
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
      } else if (h < 140) {
        w *= 2;
        h *= 2;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas indisponível.'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem selecionada.'));
    img.src = dataUrl;
  });
}

async function analyzeWithLocalTesseract(imageBase64: string): Promise<ScreenshotAnalysisResult> {
  const canvas = await loadImageToCanvas(imageBase64);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      numbersNewestFirst: [],
      gridDetected: false,
      balanceAoa: null,
      providerLabel: 'OCR Local',
      aurumActive: false,
      notes: 'Contexto gráfico indisponível.',
    };
  }

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789',
    });
    const res = await worker.recognize(canvas, {}, { blocks: true });
    const candidates: PillCandidate[] = [];

    for (const block of res.data.blocks ?? []) {
      for (const para of block.paragraphs ?? []) {
        for (const line of para.lines ?? []) {
          for (const word of line.words ?? []) {
            const raw = (word.text || '').trim();
            if (!/^\d{1,2}$/.test(raw)) continue;
            const num = Number(raw);
            if (!Number.isInteger(num) || num < 0 || num > 36) continue;

            const { x0, y0, x1, y1 } = word.bbox;
            const bh = Math.max(1, y1 - y0);
            if (bh < 8 || bh > canvas.height * 0.45) continue;

            const sampled = sampleCanvasPillColor(ctx, canvas.width, canvas.height, x0, y0, x1, y1, num);
            if (num === 0 && sampled !== 'green') continue;
            if (sampled) {
              const expected = getRouletteColor(num);
              if (sampled !== expected) continue;
            }

            candidates.push({
              number: num,
              leftX: x0,
              centerY: (y0 + y1) / 2,
              boxHeight: bh,
              colorMatched: sampled !== null,
            });
          }
        }
      }
    }

    if (candidates.length === 0) {
      return {
        numbersNewestFirst: [],
        gridDetected: false,
        balanceAoa: null,
        providerLabel: 'OCR Local',
        aurumActive: false,
        notes: 'Nenhum número de roleta detetado localmente nesta captura.',
      };
    }

    const sortedY = [...candidates].sort((a, b) => a.centerY - b.centerY);
    const heights = sortedY.map((c) => c.boxHeight).sort((a, b) => a - b);
    const medianH = Math.max(12, heights[Math.floor(heights.length / 2)]);
    const rowTol = Math.max(10, Math.round(medianH * 0.7));

    const rows: PillCandidate[][] = [];
    for (const cand of sortedY) {
      const target = rows.find((r) => Math.abs(cand.centerY - r[0].centerY) <= rowTol);
      if (target) target.push(cand);
      else rows.push([cand]);
    }

    const cleanedRows: PillCandidate[][] = [];
    for (const row of rows) {
      row.sort((a, b) => a.leftX - b.leftX);
      const deduped: PillCandidate[] = [];
      let lastX = -9999;
      for (const p of row) {
        const minSpacing = Math.max(6, Math.round(p.boxHeight * 0.42));
        if (p.leftX - lastX >= minSpacing) {
          deduped.push(p);
          lastX = p.leftX;
        }
      }
      if (isSequentialHorizontalRow(deduped)) continue;
      if (deduped.length >= 2 || (deduped.length === 1 && deduped[0].colorMatched)) {
        cleanedRows.push(deduped);
      }
    }

    const feltRows = detectFeltRows(cleanedRows);
    const numbers: number[] = [];
    for (let i = 0; i < cleanedRows.length; i++) {
      if (feltRows.has(i)) continue;
      const row = cleanedRows[i];
      const coloredCount = row.filter((p) => p.colorMatched).length;
      if (row.length >= 3 && coloredCount === 0) continue;
      for (const p of row) {
        numbers.push(p.number);
        if (numbers.length >= 250) break;
      }
      if (numbers.length >= 250) break;
    }

    return {
      numbersNewestFirst: numbers,
      gridDetected: numbers.length >= 18,
      balanceAoa: null,
      providerLabel: 'OCR Local (Tesseract)',
      aurumActive: false,
      notes:
        numbers.length > 0
          ? `${numbers.length} jogadas lidas localmente sem servidor.`
          : 'Nenhum número de roleta detetado nesta captura.',
    };
  } finally {
    await worker.terminate();
  }
}

export async function analyzeRouletteScreenshot(
  imageBase64: string,
  mimeType: string
): Promise<ScreenshotAnalysisResult> {
  // 1) No APK Android nativo, usa Google ML Kit offline direto (sem chamar /api/*)
  if (isNativeAndroidApp()) {
    try {
      const nativeRes = await BrowserScanner.analyzeScreenshotImage({ imageBase64 });
      const cleanNumbers = Array.isArray(nativeRes.numbersNewestFirst)
        ? nativeRes.numbersNewestFirst.filter(
            (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 36
          )
        : [];
      if (cleanNumbers.length > 0) {
        return {
          numbersNewestFirst: cleanNumbers.slice(0, 250),
          gridDetected: Boolean(nativeRes.gridDetected) || cleanNumbers.length >= 18,
          balanceAoa: typeof nativeRes.balanceAoa === 'number' ? nativeRes.balanceAoa : null,
          providerLabel: nativeRes.providerLabel || 'ML Kit Offline (Android)',
          aurumActive: Boolean(nativeRes.aurumActive),
          notes: nativeRes.notes || `${cleanNumbers.length} jogadas extraídas offline.`,
        };
      }
    } catch {
      // Fallback para OCR local no WebView caso o plugin falhe
    }

    try {
      return await analyzeWithLocalTesseract(imageBase64);
    } catch {
      return {
        numbersNewestFirst: [],
        gridDetected: false,
        balanceAoa: null,
        providerLabel: 'ML Kit Offline (Android)',
        aurumActive: false,
        notes: 'Não foi possível extrair os números deste print. Recorte só a grelha ou marque na mesa.',
      };
    }
  }

  // 2) No navegador web, tenta o servidor /api/analyze-screenshot com leitura segura (nunca quebra com <!doctype)
  try {
    const res = await fetch('/api/analyze-screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType }),
    });
    const rawText = await res.text();
    const trimmed = rawText.trim();
    const isJsonPayload = trimmed.startsWith('{') || trimmed.startsWith('[');

    if (isJsonPayload) {
      const data = JSON.parse(trimmed) as Partial<ScreenshotAnalysisResult> & { error?: string };
      if (res.ok && Array.isArray(data.numbersNewestFirst) && data.numbersNewestFirst.length > 0) {
        const cleanNumbers = data.numbersNewestFirst
          .filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 36)
          .slice(0, 250);
        if (cleanNumbers.length > 0) {
          return {
            numbersNewestFirst: cleanNumbers,
            gridDetected: Boolean(data.gridDetected) || cleanNumbers.length >= 25,
            balanceAoa: typeof data.balanceAoa === 'number' ? data.balanceAoa : null,
            providerLabel: data.providerLabel || 'Roleta Europeia',
            aurumActive: Boolean(data.aurumActive),
            notes: data.notes || `${cleanNumbers.length} jogadas extraídas da mesa.`,
          };
        }
      }
    }
  } catch {
    // Continua para o OCR local no navegador
  }

  // 3) Fallback automático local (Tesseract.js + validação HSV) quando não há servidor JSON
  try {
    return await analyzeWithLocalTesseract(imageBase64);
  } catch {
    return {
      numbersNewestFirst: [],
      gridDetected: false,
      balanceAoa: null,
      providerLabel: 'OCR Local',
      aurumActive: false,
      notes: 'Não foi possível ler o print automaticamente. Cole os números manualmente ou inicie direto na mesa.',
    };
  }
}
