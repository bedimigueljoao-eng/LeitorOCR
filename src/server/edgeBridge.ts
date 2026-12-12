import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import express, { Request, Response } from 'express';
import {
  BacBoOutcome,
  EdgeAppSyncSnapshot,
  EdgeBridgeIngestEvent,
} from '../modules/bacbo/types';

export interface EdgeBridgeRuntimeState {
  bridgeToken: string;
  pendingEvents: EdgeBridgeIngestEvent[];
  seenEventIds: string[];
  seenEventSet: Set<string>;
  appSnapshot: EdgeAppSyncSnapshot | null;
  appHeartbeatAt: number | null;
  extensionHeartbeatAt: number | null;
  extensionInfo: {
    mode: 'auto' | 'manual';
    readersVisible: boolean;
    tabUrl: string;
  } | null;
  lastIngestAt: number | null;
  lastIngestSummary: string | null;
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAllowedOrigin(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return true;
  if (origin.startsWith('chrome-extension://') || origin.startsWith('extension://')) {
    return true;
  }
  if (!hostHeader) return false;
  try {
    const u = new URL(origin);
    return u.host === hostHeader;
  } catch {
    return false;
  }
}

function isSameOriginPageRequest(req: Request): boolean {
  const secFetchSite = req.headers['sec-fetch-site'];
  if (typeof secFetchSite === 'string' && secFetchSite === 'cross-site') {
    return false;
  }
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin) return true;
  if (!host) return false;
  try {
    const u = new URL(origin);
    return u.host === host;
  } catch {
    return false;
  }
}

function parseInt2to12(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val !== 'number' || !Number.isInteger(val)) return NaN;
  if (val < 2 || val > 12) return NaN;
  return val;
}

function isOutcome(val: unknown): val is BacBoOutcome {
  return val === 'P' || val === 'B' || val === 'T';
}

export function validateEdgeIngestPayload(
  body: unknown
): { ok: true; event: EdgeBridgeIngestEvent } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload inválido.' };
  }
  const raw = body as Record<string, unknown>;
  const type = raw.type;
  if (
    type !== 'history_batch' &&
    type !== 'live_round' &&
    type !== 'manual_round' &&
    type !== 'correct_last'
  ) {
    return { ok: false, error: 'Tipo de evento inválido.' };
  }

  const clientEventId =
    typeof raw.clientEventId === 'string' && raw.clientEventId.trim().length > 0
      ? raw.clientEventId.trim().slice(0, 120)
      : `edge_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const timestamp =
    typeof raw.timestamp === 'string' && !Number.isNaN(Date.parse(raw.timestamp))
      ? raw.timestamp
      : new Date().toISOString();

  const playerTotal = parseInt2to12(raw.playerTotal);
  if (Number.isNaN(playerTotal)) {
    return { ok: false, error: 'playerTotal fora do intervalo 2..12.' };
  }

  const bankerTotal = parseInt2to12(raw.bankerTotal);
  if (Number.isNaN(bankerTotal)) {
    return { ok: false, error: 'bankerTotal fora do intervalo 2..12.' };
  }

  const winningTotal = parseInt2to12(raw.winningTotal);
  if (Number.isNaN(winningTotal)) {
    return { ok: false, error: 'winningTotal fora do intervalo 2..12.' };
  }

  let parsedOutcome: BacBoOutcome | null = null;
  if (raw.outcome !== null && raw.outcome !== undefined) {
    if (!isOutcome(raw.outcome)) {
      return { ok: false, error: 'outcome inválido (deve ser P, B ou T).' };
    }
    parsedOutcome = raw.outcome;
  }

  let items: { outcome: BacBoOutcome; total: number | null }[] | undefined;
  if (type === 'history_batch') {
    if (!Array.isArray(raw.items) || raw.items.length === 0) {
      return { ok: false, error: 'history_batch exige lista não vazia em items.' };
    }
    const cleanItems: { outcome: BacBoOutcome; total: number | null }[] = [];
    for (const item of raw.items.slice(0, 400)) {
      if (!item || typeof item !== 'object') continue;
      const it = item as Record<string, unknown>;
      if (!isOutcome(it.outcome)) continue;
      const tot = parseInt2to12(it.total);
      cleanItems.push({
        outcome: it.outcome,
        total: Number.isNaN(tot) ? null : tot,
      });
    }
    if (cleanItems.length === 0) {
      return { ok: false, error: 'Nenhum item válido encontrado em history_batch.' };
    }
    items = cleanItems;
  } else {
    if (parsedOutcome === null && (playerTotal === null || bankerTotal === null)) {
      return {
        ok: false,
        error: 'Leitura ao vivo exige outcome ou ambos os totais (playerTotal e bankerTotal).',
      };
    }
  }

  let sequenceHints: EdgeBridgeIngestEvent['sequenceHints'] = null;
  if (raw.sequenceHints && typeof raw.sequenceHints === 'object') {
    const sh = raw.sequenceHints as Record<string, unknown>;
    const side = sh.lastRunSide === 'P' || sh.lastRunSide === 'B' ? sh.lastRunSide : null;
    sequenceHints = {
      roadLength:
        typeof sh.roadLength === 'number' && Number.isFinite(sh.roadLength)
          ? Math.max(0, Math.min(500, Math.round(sh.roadLength)))
          : 0,
      lastRunSide: side,
      lastRunLength:
        typeof sh.lastRunLength === 'number' && Number.isFinite(sh.lastRunLength)
          ? Math.max(0, Math.min(50, Math.round(sh.lastRunLength)))
          : 0,
      alternatingCount:
        typeof sh.alternatingCount === 'number' && Number.isFinite(sh.alternatingCount)
          ? Math.max(0, Math.min(100, Math.round(sh.alternatingCount)))
          : 0,
      summary: typeof sh.summary === 'string' ? sh.summary.slice(0, 160) : undefined,
    };
  }

  return {
    ok: true,
    event: {
      clientEventId,
      type,
      timestamp,
      playerTotal,
      bankerTotal,
      winningTotal,
      outcome: parsedOutcome,
      items,
      sequenceHints,
      dubious: Boolean(raw.dubious),
      dubiousReason:
        typeof raw.dubiousReason === 'string' ? raw.dubiousReason.slice(0, 200) : null,
      betPlaced: typeof raw.betPlaced === 'boolean' ? raw.betPlaced : true,
      correctionNote:
        typeof raw.correctionNote === 'string' ? raw.correctionNote.slice(0, 200) : null,
    },
  };
}

// ============================================================================
// Pure Node ZIP archive builder (Store mode, zero external dependencies)
// ============================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(d: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, Math.min(2107, d.getFullYear()));
  const month = Math.max(1, Math.min(12, d.getMonth() + 1));
  const day = Math.max(1, Math.min(31, d.getDate()));
  const hours = Math.max(0, Math.min(23, d.getHours()));
  const minutes = Math.max(0, Math.min(59, d.getMinutes()));
  const seconds = Math.max(0, Math.min(58, d.getSeconds()));
  const dosTime = (hours << 11) | (minutes << 5) | (seconds >> 1);
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime: dosTime & 0xffff, dosDate: dosDate & 0xffff };
}

export function buildZipBufferFromDirectory(rootDir: string): Buffer {
  const resolvedRoot = path.resolve(rootDir);
  const files: { relPath: string; data: Buffer; mtime: Date }[] = [];

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.resolve(dir, entry.name);
      if (!fullPath.startsWith(resolvedRoot + path.sep)) continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(resolvedRoot, fullPath).split(path.sep).join('/');
        const stat = fs.statSync(fullPath);
        files.push({ relPath: rel, data: fs.readFileSync(fullPath), mtime: stat.mtime });
      }
    }
  }

  walk(resolvedRoot);

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.relPath, 'utf8');
    const rawData = file.data;
    const checksum = crc32(rawData);
    const deflated = rawData.length > 0 ? zlib.deflateRawSync(rawData, { level: 6 }) : rawData;
    const useDeflate = deflated.length < rawData.length;
    const method = useDeflate ? 8 : 0;
    const payload = useDeflate ? deflated : rawData;
    const { dosTime, dosDate } = toDosTimeDate(file.mtime);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // Version needed to extract (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // Version made by (MS-DOS / 2.0)
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0x20, 38); // DOS archive file attribute
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

export interface BacBoScreenshotCell {
  outcome: BacBoOutcome;
  total: number | null;
}

export function createEdgeBridgeRouter(options?: {
  extensionDir?: string;
  tokenOverride?: string;
  analyzeHistoryPrint?: (
    imageBase64: string,
    mimeType?: string
  ) => Promise<{ cellsChronological: BacBoScreenshotCell[]; notes: string }>;
}) {
  const router = express.Router();
  const bridgeToken =
    options?.tokenOverride?.trim() ||
    process.env.EDGE_BRIDGE_TOKEN?.trim() ||
    crypto.randomBytes(16).toString('hex');

  const state: EdgeBridgeRuntimeState = {
    bridgeToken,
    pendingEvents: [],
    seenEventIds: [],
    seenEventSet: new Set<string>(),
    appSnapshot: null,
    appHeartbeatAt: null,
    extensionHeartbeatAt: null,
    extensionInfo: null,
    lastIngestAt: null,
    lastIngestSummary: null,
  };

  const sseClients = new Set<Response>();

  const broadcastSse = (payload: Record<string, unknown>) => {
    const serialized = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(serialized);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  // Strictly bound CORS for Edge extension & same-origin only (no wildcard '*')
  router.use('/edge-bridge', (req, res, next) => {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (!isAllowedOrigin(origin, host)) {
      res.status(403).json({ error: 'Origem não autorizada na ponte Edge.' });
      return;
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Bridge-Token'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const requireBridgeAuth = (req: Request, res: Response): boolean => {
    const authHeader = req.headers.authorization;
    const customToken = req.headers['x-bridge-token'];
    const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
    let candidate = '';
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      candidate = authHeader.slice(7).trim();
    } else if (typeof customToken === 'string') {
      candidate = customToken.trim();
    } else if (queryToken) {
      candidate = queryToken.trim();
    }
    if (!candidate || !safeTimingEqual(candidate, state.bridgeToken)) {
      res.status(401).json({ error: 'Token da ponte Edge inválido ou ausente.' });
      return false;
    }
    return true;
  };

  // Same-origin React app retrieves the pairing token securely
  router.get('/edge-bridge/token', (req, res) => {
    if (!isSameOriginPageRequest(req)) {
      res.status(403).json({ error: 'Acesso permitido apenas na mesma origem.' });
      return;
    }
    res.json({
      bridgeToken: state.bridgeToken,
      bridgeVersion: 1,
    });
  });

  // SSE stream consumed by the React app (and optionally the extension)
  router.get('/edge-bridge/stream', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(
      `data: ${JSON.stringify({
        type: 'init',
        pendingCount: state.pendingEvents.length,
        snapshot: state.appSnapshot,
      })}\n\n`
    );

    const pingId = setInterval(() => {
      try {
        res.write(`data: ${JSON.stringify({ type: 'ping', ts: Date.now() })}\n\n`);
      } catch {
        clearInterval(pingId);
        sseClients.delete(res);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(pingId);
      sseClients.delete(res);
    });
  });

  // Extension sends validated reading / batch / manual / correction to the existing app
  router.post('/edge-bridge/ingest', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const parsed = validateEdgeIngestPayload(req.body);
    if (parsed.ok === false) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const ev = parsed.event;
    if (state.seenEventSet.has(ev.clientEventId)) {
      res.json({
        ok: true,
        duplicate: true,
        pendingCount: state.pendingEvents.length,
        snapshot: state.appSnapshot,
      });
      return;
    }

    state.seenEventSet.add(ev.clientEventId);
    state.seenEventIds.push(ev.clientEventId);
    if (state.seenEventIds.length > 600) {
      const removed = state.seenEventIds.shift();
      if (removed) state.seenEventSet.delete(removed);
    }

    state.pendingEvents.push(ev);
    if (state.pendingEvents.length > 200) {
      state.pendingEvents.shift();
    }

    state.lastIngestAt = Date.now();
    state.lastIngestSummary =
      ev.type === 'history_batch'
        ? `Lote histórico (${ev.items?.length ?? 0} jogadas)`
        : `Jogador ${ev.playerTotal ?? '?'} × Banca ${ev.bankerTotal ?? '?'} (${ev.outcome ?? '?'})`;

    broadcastSse({ type: 'ingest', event: ev });

    res.json({
      ok: true,
      duplicate: false,
      clientEventId: ev.clientEventId,
      pendingCount: state.pendingEvents.length,
      appActive:
        state.appHeartbeatAt !== null && Date.now() - state.appHeartbeatAt < 12000,
      snapshot: state.appSnapshot,
    });
  });

  // React app polls pending events (in case SSE missed or reconnected)
  router.get('/edge-bridge/pending', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    state.appHeartbeatAt = Date.now();
    res.json({
      events: state.pendingEvents,
    });
  });

  // React app acknowledges processed events by clientEventId
  router.post('/edge-bridge/ack', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const ids = Array.isArray((req.body as { ids?: unknown })?.ids)
      ? ((req.body as { ids: unknown[] }).ids.filter(
          (x): x is string => typeof x === 'string'
        ))
      : [];
    if (ids.length > 0) {
      const ackSet = new Set(ids);
      state.pendingEvents = state.pendingEvents.filter((e) => !ackSet.has(e.clientEventId));
    }
    res.json({ ok: true, pendingCount: state.pendingEvents.length });
  });

  // React app publishes authoritative prediction & stats snapshot produced by analyzeBacBoEngine
  router.post('/edge-bridge/app-state', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const snap = req.body as EdgeAppSyncSnapshot | null;
    if (!snap || typeof snap !== 'object' || !snap.prediction || !snap.stats) {
      res.status(400).json({ error: 'Snapshot da aplicação inválido.' });
      return;
    }
    state.appHeartbeatAt = Date.now();
    state.appSnapshot = {
      ...snap,
      appActive: true,
      updatedAt: new Date().toISOString(),
    };
    broadcastSse({ type: 'app-state', snapshot: state.appSnapshot });
    res.json({ ok: true });
  });

  // Extension heartbeat from Kwanzabet tab
  router.post('/edge-bridge/heartbeat', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const body = req.body as Record<string, unknown>;
    state.extensionHeartbeatAt = Date.now();
    state.extensionInfo = {
      mode: body?.mode === 'manual' ? 'manual' : 'auto',
      readersVisible: Boolean(body?.readersVisible),
      tabUrl: typeof body?.tabUrl === 'string' ? body.tabUrl.slice(0, 200) : '',
    };
    res.json({
      ok: true,
      appActive:
        state.appHeartbeatAt !== null && Date.now() - state.appHeartbeatAt < 12000,
      snapshot: state.appSnapshot,
    });
  });

  // Extension & App read synchronized state
  router.get('/edge-bridge/state', (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const now = Date.now();
    res.json({
      connected: true,
      appActive: state.appHeartbeatAt !== null && now - state.appHeartbeatAt < 12000,
      extensionActive:
        state.extensionHeartbeatAt !== null && now - state.extensionHeartbeatAt < 10000,
      extensionInfo: state.extensionInfo,
      pendingCount: state.pendingEvents.length,
      lastIngestAt: state.lastIngestAt,
      lastIngestSummary: state.lastIngestSummary,
      snapshot: state.appSnapshot,
    });
  });

  // Extension sends a History Print (table screenshot or uploaded image) for Gemini Bead Plate OCR
  router.post('/edge-bridge/analyze-history-print', async (req, res) => {
    if (!requireBridgeAuth(req, res)) return;
    const { imageBase64, mimeType } = (req.body || {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
    };
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({ error: 'Imagem do Print em base64 é obrigatória.' });
      return;
    }
    if (!options?.analyzeHistoryPrint) {
      res.status(503).json({
        error: 'OCR Gemini indisponível no servidor; usando leitor visual local.',
        fallbackSuggested: true,
      });
      return;
    }
    try {
      const result = await options.analyzeHistoryPrint(
        imageBase64,
        typeof mimeType === 'string' ? mimeType : 'image/png'
      );
      res.json({
        ok: true,
        source: 'gemini',
        cellsChronological: result.cellsChronological,
        notes: result.notes,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao analisar Print.';
      res.status(502).json({
        error: msg,
        fallbackSuggested: true,
      });
    }
  });

  // 1-click ZIP download of /edge-extension for Microsoft Edge Developer Mode
  router.get('/edge-extension/download', (_req, res) => {
    const extDir = path.resolve(
      options?.extensionDir ?? path.join(process.cwd(), 'edge-extension')
    );
    if (!fs.existsSync(extDir)) {
      res.status(404).json({ error: 'Pasta da extensão Edge não encontrada.' });
      return;
    }
    try {
      const zipBuf = buildZipBufferFromDirectory(extDir);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="RoletaVision-Edge-Extension.zip"'
      );
      res.setHeader('Content-Length', String(zipBuf.length));
      res.send(zipBuf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao empacotar extensão.';
      res.status(500).json({ error: msg });
    }
  });

  return { router, state };
}
