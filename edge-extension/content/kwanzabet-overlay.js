(function () {
  'use strict';

  if (window !== window.top) return;
  if (window.__RoletaVisionOverlayMounted) {
    if (typeof window.__RoletaVisionShowOverlay === 'function') {
      window.__RoletaVisionShowOverlay();
    }
    return;
  }
  window.__RoletaVisionOverlayMounted = true;

  var Engine = window.__RoletaVisionPixelEngine;
  if (!Engine) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function formatOutcomeText(out) {
    if (out === 'P') return 'Jogador (Azul)';
    if (out === 'B') return 'Banca (Vermelho)';
    if (out === 'T') return 'Empate (Amarelo)';
    return 'Aguardando';
  }

  var DEFAULT_RESULT_RECT = { leftPct: 33.0, topPct: 78.5, widthPct: 26.5, heightPct: 12.8 };

  var state = {
    config: {
      appUrl: '',
      bridgeToken: '',
      autoMode: true,
      overlayVisible: true,
      readersVisible: true,
      readersLocked: false,
      resultRect: Object.assign({}, DEFAULT_RESULT_RECT),
      panelPos: { rightPx: 18, topPx: 84 },
    },
    minimized: false,
    showCorrectionForm: false,
    showFilterBox: false,
    extensionFilter: 'all',
    extensionLog: { entries: [], summary: null },
    lastRead: {
      playerTotal: null,
      bankerTotal: null,
      outcome: null,
      winningTotal: null,
      confidence: 0,
      source: '—',
      statusText: 'Aguardando primeira leitura...',
      dubious: false,
      dubiousReason: null,
      printStatus: 'Sem print enviado nesta sessão.',
      printCount: 0,
    },
    appState: null,
    bridgeError: null,
    roundClearedSinceLastCommit: true,
    lastCommittedKey: '',
    lastCommittedAt: 0,
    pendingCandidateKey: '',
    pendingCandidateCount: 0,
    pendingRoundPayload: null,
    isScanning: false,
    isProcessingPrint: false,
  };

  // Host Shadow DOM isolado
  var host = document.createElement('div');
  host.id = 'roletavision-edge-host';
  host.style.cssText = 'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483646;';
  document.documentElement.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var styleTag = el('style');
  styleTag.textContent = [
    ':host { all: initial; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; color: #F1F5F9; }',
    '* { box-sizing: border-box; }',
    '.rv-reader { position: fixed; pointer-events: auto; border-radius: 8px; background: rgba(11, 15, 23, 0.06); border: 2px dashed #F59E0B; box-shadow: inset 0 0 0 1px rgba(245,158,11,0.28); transition: opacity 150ms ease; user-select: none; }',
    '.rv-reader.locked { pointer-events: none; background: transparent; }',
    '.rv-reader.hidden { display: none; }',
    '.rv-reader-bar { position: absolute; top: -22px; left: 0; display: inline-flex; align-items: center; gap: 6px; padding: 2px 9px; border-radius: 6px 6px 0 0; font-size: 10px; font-weight: 700; letter-spacing: 0.03em; color: #FFFFFF; background: #B45309; cursor: move; white-space: nowrap; }',
    '.rv-reader-split { position: absolute; top: 8%; bottom: 8%; left: 50%; border-left: 1px dashed rgba(245,158,11,0.75); pointer-events: none; }',
    '.rv-reader-split-lbl { position: absolute; bottom: 2px; font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 3px; background: rgba(11,15,23,0.82); pointer-events: none; }',
    '.rv-reader-split-l { left: 6px; color: #93C5FD; }',
    '.rv-reader-split-r { right: 6px; color: #FCA5A5; }',
    '.rv-resize { position: absolute; right: -4px; bottom: -4px; width: 14px; height: 14px; border-radius: 3px; background: #F8FAFC; border: 2px solid #0B0F17; cursor: nwse-resize; }',
    '.rv-reader.locked .rv-resize, .rv-reader.locked .rv-reader-bar { opacity: 0.72; }',
    '.rv-panel { position: fixed; width: 326px; pointer-events: auto; background: rgba(11, 15, 23, 0.95); backdrop-filter: blur(10px); border: 1px solid #1E293B; border-radius: 12px; box-shadow: 0 14px 36px rgba(0,0,0,0.58); overflow: hidden; font-size: 12px; color: #E2E8F0; }',
    '.rv-panel.hidden { display: none; }',
    '.rv-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 9px 11px; background: #131924; border-bottom: 1px solid #1E293B; cursor: move; user-select: none; }',
    '.rv-title { font-size: 12px; font-weight: 700; color: #F8FAFC; display: flex; align-items: center; gap: 6px; }',
    '.rv-dot { width: 8px; height: 8px; border-radius: 999px; background: #10B981; flex-shrink: 0; }',
    '.rv-dot.off { background: #F59E0B; }',
    '.rv-dot.err { background: #EF4444; }',
    '.rv-head-actions { display: flex; align-items: center; gap: 4px; }',
    '.rv-btn-mini { border: 1px solid #334155; background: #0B0F17; color: #CBD5E1; border-radius: 6px; padding: 3px 7px; font-size: 10px; font-weight: 600; cursor: pointer; }',
    '.rv-btn-mini:hover { background: #1E293B; color: #FFFFFF; }',
    '.rv-btn-mini.on { border-color: rgba(16,185,129,0.6); background: rgba(16,185,129,0.18); color: #6EE7B7; }',
    '.rv-btn-mini.amber { border-color: rgba(245,158,11,0.55); background: rgba(180,83,9,0.22); color: #FCD34D; }',
    '.rv-body { padding: 10px 11px; display: flex; flex-direction: column; gap: 8px; max-height: 80vh; overflow-y: auto; }',
    '.rv-card { border: 1px solid #1E293B; background: #131924; border-radius: 8px; padding: 8px 9px; display: flex; flex-direction: column; gap: 5px; }',
    '.rv-card.go { border-color: rgba(16,185,129,0.6); background: rgba(6,78,59,0.28); }',
    '.rv-card.wait { border-color: rgba(245,158,11,0.45); background: rgba(120,53,15,0.22); }',
    '.rv-card.dubious { border-color: rgba(239,68,68,0.65); background: rgba(127,29,29,0.25); }',
    '.rv-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
    '.rv-lbl { font-size: 10px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.04em; }',
    '.rv-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; font-weight: 700; color: #F8FAFC; }',
    '.rv-preview-wrap { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid #1E293B; padding-top: 5px; margin-top: 2px; }',
    '.rv-preview-canvas { width: 108px; height: 34px; border-radius: 4px; border: 1px solid #334155; background: #0B0F17; object-fit: contain; }',
    '.rv-pred-badge { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 800; letter-spacing: 0.02em; }',
    '.rv-b-p { background: #2563EB; color: #FFFFFF; }',
    '.rv-b-b { background: #B91C1C; color: #FFFFFF; }',
    '.rv-b-t { background: #D97706; color: #FFFFFF; }',
    '.rv-b-none { background: #1E293B; color: #CBD5E1; }',
    '.rv-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }',
    '.rv-stat-box { border: 1px solid #1E293B; background: #0B0F17; border-radius: 6px; padding: 5px; text-align: center; }',
    '.rv-stat-n { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; font-size: 12px; font-weight: 700; color: #F8FAFC; }',
    '.rv-stat-k { font-size: 9px; color: #94A3B8; margin-top: 1px; }',
    '.rv-last4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }',
    '.rv-l4-item { border: 1px solid #1E293B; background: #0B0F17; border-radius: 6px; padding: 5px 4px; text-align: center; font-family: ui-monospace, monospace; font-size: 10px; }',
    '.rv-l4-item.hit { border-color: rgba(16,185,129,0.5); background: rgba(6,78,59,0.25); color: #6EE7B7; }',
    '.rv-l4-item.miss { border-color: rgba(239,68,68,0.5); background: rgba(127,29,29,0.25); color: #FCA5A5; }',
    '.rv-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }',
    '.rv-btn { border: 1px solid #334155; background: #1E293B; color: #F8FAFC; border-radius: 6px; padding: 6px 6px; font-size: 11px; font-weight: 700; cursor: pointer; text-align: center; }',
    '.rv-btn:hover { filter: brightness(1.1); }',
    '.rv-btn-p { background: #2563EB; border-color: #60A5FA; }',
    '.rv-btn-t { background: #D97706; border-color: #FBBF24; }',
    '.rv-btn-b { background: #B91C1C; border-color: #F87171; }',
    '.rv-tools { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }',
    '.rv-input { width: 52px; border: 1px solid #334155; background: #0B0F17; color: #F8FAFC; border-radius: 5px; padding: 3px 6px; font-family: ui-monospace, monospace; font-size: 11px; }',
    '.rv-select { flex: 1; border: 1px solid #334155; background: #0B0F17; color: #F8FAFC; border-radius: 5px; padding: 4px 6px; font-size: 10px; }',
    '.rv-log-list { display: flex; flex-direction: column; gap: 3px; max-height: 116px; overflow-y: auto; margin-top: 4px; }',
    '.rv-log-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; border: 1px solid #1E293B; background: #0B0F17; border-radius: 5px; padding: 3px 6px; font-family: ui-monospace, monospace; font-size: 10px; }',
    '.rv-note { font-size: 10px; color: #94A3B8; line-height: 1.35; }',
    '.rv-err-txt { font-size: 10px; color: #FCD34D; line-height: 1.35; }',
  ].join('\n');
  shadow.appendChild(styleTag);

  // ============================================================================
  // LEITOR ÚNICO DO RESULTADO (Posicionável & Redimensionável sobre JOGADOR | BANCA)
  // ============================================================================
  var resultReaderBox = el('div', 'rv-reader');
  var readerBar = el('div', 'rv-reader-bar', 'LEITOR DO RESULTADO · JOGADOR | BANCA');
  var resizeHandle = el('div', 'rv-resize');
  resultReaderBox.appendChild(readerBar);
  resultReaderBox.appendChild(resizeHandle);
  resultReaderBox.appendChild(el('div', 'rv-reader-split'));
  resultReaderBox.appendChild(el('span', 'rv-reader-split-lbl rv-reader-split-l', 'JOGADOR'));
  resultReaderBox.appendChild(el('span', 'rv-reader-split-lbl rv-reader-split-r', 'BANCA'));
  shadow.appendChild(resultReaderBox);

  function applyReaderRectStyle(node, rectPct) {
    node.style.left = rectPct.leftPct + '%';
    node.style.top = rectPct.topPct + '%';
    node.style.width = rectPct.widthPct + '%';
    node.style.height = rectPct.heightPct + '%';
  }

  readerBar.addEventListener('mousedown', function (e) {
    if (state.config.readersLocked) return;
    e.preventDefault();
    var startX = e.clientX;
    var startY = e.clientY;
    var orig = Object.assign({}, state.config.resultRect);
    var vw = Math.max(320, window.innerWidth);
    var vh = Math.max(240, window.innerHeight);

    function onMove(ev) {
      var dxPct = ((ev.clientX - startX) / vw) * 100;
      var dyPct = ((ev.clientY - startY) / vh) * 100;
      var nextLeft = Math.max(0, Math.min(100 - orig.widthPct, orig.leftPct + dxPct));
      var nextTop = Math.max(3, Math.min(100 - orig.heightPct, orig.topPct + dyPct));
      state.config.resultRect = Object.assign({}, orig, {
        leftPct: Number(nextLeft.toFixed(2)),
        topPct: Number(nextTop.toFixed(2)),
      });
      applyReaderRectStyle(resultReaderBox, state.config.resultRect);
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      chrome.runtime.sendMessage({
        type: 'SAVE_BRIDGE_CONFIG',
        config: { resultRect: state.config.resultRect },
      });
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });

  resizeHandle.addEventListener('mousedown', function (e) {
    if (state.config.readersLocked) return;
    e.preventDefault();
    e.stopPropagation();
    var startX = e.clientX;
    var startY = e.clientY;
    var orig = Object.assign({}, state.config.resultRect);
    var vw = Math.max(320, window.innerWidth);
    var vh = Math.max(240, window.innerHeight);

    function onMove(ev) {
      var dwPct = ((ev.clientX - startX) / vw) * 100;
      var dhPct = ((ev.clientY - startY) / vh) * 100;
      var nextW = Math.max(8, Math.min(80, orig.widthPct + dwPct));
      var nextH = Math.max(5, Math.min(60, orig.heightPct + dhPct));
      state.config.resultRect = Object.assign({}, orig, {
        widthPct: Number(nextW.toFixed(2)),
        heightPct: Number(nextH.toFixed(2)),
      });
      applyReaderRectStyle(resultReaderBox, state.config.resultRect);
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      chrome.runtime.sendMessage({
        type: 'SAVE_BRIDGE_CONFIG',
        config: { resultRect: state.config.resultRect },
      });
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });

  // ============================================================================
  // PAINEL FLUTUANTE COMPACTO & MOVIMENTÁVEL
  // ============================================================================
  var panel = el('div', 'rv-panel');
  var head = el('div', 'rv-head');
  var titleWrap = el('div', 'rv-title');
  var statusDot = el('span', 'rv-dot off');
  var titleTxt = el('span', null, 'RoletaVision · Bac Bo');
  titleWrap.appendChild(statusDot);
  titleWrap.appendChild(titleTxt);

  var headActions = el('div', 'rv-head-actions');
  var btnAutoMode = el('button', 'rv-btn-mini on', 'Auto');
  var btnReaderToggle = el('button', 'rv-btn-mini on', 'Leitor');
  var btnLockToggle = el('button', 'rv-btn-mini', 'Travar');
  var btnMinimize = el('button', 'rv-btn-mini', '—');
  headActions.appendChild(btnAutoMode);
  headActions.appendChild(btnReaderToggle);
  headActions.appendChild(btnLockToggle);
  headActions.appendChild(btnMinimize);
  head.appendChild(titleWrap);
  head.appendChild(headActions);
  panel.appendChild(head);

  var body = el('div', 'rv-body');
  panel.appendChild(body);
  shadow.appendChild(panel);

  head.addEventListener('mousedown', function (e) {
    if (e.target && e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    var startX = e.clientX;
    var startY = e.clientY;
    var origRight = state.config.panelPos.rightPx;
    var origTop = state.config.panelPos.topPx;

    function onMove(ev) {
      var nextRight = Math.max(8, Math.min(window.innerWidth - 260, origRight - (ev.clientX - startX)));
      var nextTop = Math.max(8, Math.min(window.innerHeight - 60, origTop + (ev.clientY - startY)));
      state.config.panelPos = { rightPx: Math.round(nextRight), topPx: Math.round(nextTop) };
      panel.style.right = state.config.panelPos.rightPx + 'px';
      panel.style.top = state.config.panelPos.topPx + 'px';
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      chrome.runtime.sendMessage({
        type: 'SAVE_BRIDGE_CONFIG',
        config: { panelPos: state.config.panelPos },
      });
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });

  var uiRefs = {};

  function buildPanelSkeleton() {
    while (body.firstChild) body.removeChild(body.firstChild);

    // 1. Leitura atual + pré-visualização da área capturada pelo leitor único
    var readCard = el('div', 'rv-card');
    var rRow1 = el('div', 'rv-row');
    rRow1.appendChild(el('span', 'rv-lbl', 'Resultado lido'));
    uiRefs.scoreVal = el('span', 'rv-val', 'Jogador —, Banca —');
    rRow1.appendChild(uiRefs.scoreVal);

    var rRow2 = el('div', 'rv-row');
    rRow2.appendChild(el('span', 'rv-lbl', 'Vencedor'));
    uiRefs.winnerVal = el('span', 'rv-val', 'Aguardando');
    rRow2.appendChild(uiRefs.winnerVal);

    var rRow3 = el('div', 'rv-row');
    rRow3.appendChild(el('span', 'rv-lbl', 'Estado leitura'));
    uiRefs.readStatusVal = el('span', 'rv-val', 'Aguardando');
    rRow3.appendChild(uiRefs.readStatusVal);

    var previewWrap = el('div', 'rv-preview-wrap');
    var previewLeft = el('div');
    previewLeft.appendChild(el('div', 'rv-lbl', 'Visão do Leitor'));
    uiRefs.previewMeta = el('div', 'rv-note', 'Fonte: —');
    previewLeft.appendChild(uiRefs.previewMeta);
    var previewCanvas = el('canvas', 'rv-preview-canvas');
    previewCanvas.width = 160;
    previewCanvas.height = 50;
    uiRefs.previewCanvas = previewCanvas;
    uiRefs.previewCtx = previewCanvas.getContext('2d');
    previewWrap.appendChild(previewLeft);
    previewWrap.appendChild(previewCanvas);

    uiRefs.dubiousBox = el('div', 'rv-note');
    uiRefs.dubiousConfirmRow = el('div', 'rv-tools');
    uiRefs.dubiousBox.style.display = 'none';
    uiRefs.dubiousConfirmRow.style.display = 'none';

    readCard.appendChild(rRow1);
    readCard.appendChild(rRow2);
    readCard.appendChild(rRow3);
    readCard.appendChild(previewWrap);
    readCard.appendChild(uiRefs.dubiousBox);
    readCard.appendChild(uiRefs.dubiousConfirmRow);
    uiRefs.readCard = readCard;
    body.appendChild(readCard);

    // 2. Histórico por Print (Captura instantânea da mesa ou Upload de Print)
    var printCard = el('div', 'rv-card');
    var pHead = el('div', 'rv-row');
    pHead.appendChild(el('span', 'rv-lbl', 'Histórico por Print'));
    uiRefs.printBadge = el('span', 'rv-val', '0 jog.');
    pHead.appendChild(uiRefs.printBadge);

    var pBtns = el('div', 'rv-tools');
    var btnCapturePrint = el('button', 'rv-btn-mini amber', 'Capturar Print Mesa');
    var btnUploadPrint = el('button', 'rv-btn-mini on', 'Carregar Print (Img)');
    var printFileInput = document.createElement('input');
    printFileInput.type = 'file';
    printFileInput.accept = 'image/*';
    printFileInput.style.display = 'none';
    pBtns.appendChild(btnCapturePrint);
    pBtns.appendChild(btnUploadPrint);
    pBtns.appendChild(printFileInput);

    uiRefs.printStatusNote = el('div', 'rv-note', 'Tire um print da mesa ou carregue imagem do histórico.');
    printCard.appendChild(pHead);
    printCard.appendChild(pBtns);
    printCard.appendChild(uiRefs.printStatusNote);
    body.appendChild(printCard);

    // 3. Previsão Quântica & Aposta Recorrente (Sem Martingale)
    var predCard = el('div', 'rv-card wait');
    var pTop = el('div', 'rv-row');
    uiRefs.decisionTitle = el('span', 'rv-val', 'NÃO APOSTAR');
    uiRefs.analysisTime = el('span', 'rv-lbl', 'Análise: — ms');
    pTop.appendChild(uiRefs.decisionTitle);
    pTop.appendChild(uiRefs.analysisTime);

    var pMid = el('div', 'rv-row');
    uiRefs.predBadge = el('span', 'rv-pred-badge rv-b-none', 'Aguardar Sinal');
    uiRefs.predProb = el('span', 'rv-val', '—');
    pMid.appendChild(uiRefs.predBadge);
    pMid.appendChild(uiRefs.predProb);

    uiRefs.predNote = el('div', 'rv-note', 'Aposta Recorrente (1× · Sem Martingale).');
    predCard.appendChild(pTop);
    predCard.appendChild(pMid);
    predCard.appendChild(uiRefs.predNote);
    uiRefs.predCard = predCard;
    body.appendChild(predCard);

    // 4. Estatísticas reais
    var statsGrid = el('div', 'rv-stats-grid');
    function makeStatBox(label) {
      var box = el('div', 'rv-stat-box');
      var num = el('div', 'rv-stat-n', '0');
      var k = el('div', 'rv-stat-k', label);
      box.appendChild(num);
      box.appendChild(k);
      statsGrid.appendChild(box);
      return num;
    }
    uiRefs.statTotal = makeStatBox('Avaliadas');
    uiRefs.statHits = makeStatBox('Acertos');
    uiRefs.statMisses = makeStatBox('Erros');
    uiRefs.statPct = makeStatBox('Acerto %');
    body.appendChild(statsGrid);

    // 5. Últimas 4 previsões
    var l4Wrap = el('div');
    l4Wrap.appendChild(el('div', 'rv-lbl', 'Últimas 4 Previsões'));
    var l4Grid = el('div', 'rv-last4');
    l4Grid.style.marginTop = '4px';
    uiRefs.last4Grid = l4Grid;
    l4Wrap.appendChild(l4Grid);
    body.appendChild(l4Wrap);

    // 6. Ferramentas + Filtro da Extensão + Comprovantes + Pareamento
    var toolsRow = el('div', 'rv-tools');
    var btnReadNow = el('button', 'rv-btn-mini on', 'Ler Agora');
    var btnCorrectLast = el('button', 'rv-btn-mini', 'Corrigir Última');
    var btnFilterAudit = el('button', 'rv-btn-mini', 'Filtro Extensão');
    var btnPrintReceipts = el('button', 'rv-btn-mini on', 'Comprovantes');
    var btnAutoPair = el('button', 'rv-btn-mini', 'Parear App');
    toolsRow.appendChild(btnReadNow);
    toolsRow.appendChild(btnCorrectLast);
    toolsRow.appendChild(btnFilterAudit);
    toolsRow.appendChild(btnPrintReceipts);
    toolsRow.appendChild(btnAutoPair);
    body.appendChild(toolsRow);

    // Entrada manual rápida
    var manualRow = el('div', 'rv-tools');
    var inP = el('input', 'rv-input');
    inP.type = 'number';
    inP.min = '2';
    inP.max = '12';
    inP.placeholder = 'J 2-12';
    var inB = el('input', 'rv-input');
    inB.type = 'number';
    inB.min = '2';
    inB.max = '12';
    inB.placeholder = 'B 2-12';
    var btnSendScore = el('button', 'rv-btn-mini on', 'Enviar J×B');
    manualRow.appendChild(inP);
    manualRow.appendChild(inB);
    manualRow.appendChild(btnSendScore);
    body.appendChild(manualRow);

    var quickBtns = el('div', 'rv-actions');
    var bP = el('button', 'rv-btn rv-btn-p', '+ Azul');
    var bT = el('button', 'rv-btn rv-btn-t', '+ Empate');
    var bB = el('button', 'rv-btn rv-btn-b', '+ Banca');
    quickBtns.appendChild(bP);
    quickBtns.appendChild(bT);
    quickBtns.appendChild(bB);
    body.appendChild(quickBtns);

    // Correção inline
    var corrBox = el('div', 'rv-card');
    corrBox.style.display = 'none';
    corrBox.appendChild(el('div', 'rv-lbl', 'Corrigir Última (mantém original)'));
    var corrInputs = el('div', 'rv-tools');
    var cP = el('input', 'rv-input');
    cP.type = 'number';
    cP.min = '2';
    cP.max = '12';
    cP.placeholder = 'J';
    var cB = el('input', 'rv-input');
    cB.type = 'number';
    cB.min = '2';
    cB.max = '12';
    cB.placeholder = 'B';
    var cApplyScore = el('button', 'rv-btn-mini on', 'Aplicar J×B');
    corrInputs.appendChild(cP);
    corrInputs.appendChild(cB);
    corrInputs.appendChild(cApplyScore);
    var corrColors = el('div', 'rv-actions');
    var cBtnP = el('button', 'rv-btn rv-btn-p', 'Era Azul');
    var cBtnT = el('button', 'rv-btn rv-btn-t', 'Era Empate');
    var cBtnB = el('button', 'rv-btn rv-btn-b', 'Era Banca');
    corrColors.appendChild(cBtnP);
    corrColors.appendChild(cBtnT);
    corrColors.appendChild(cBtnB);
    corrBox.appendChild(corrInputs);
    corrBox.appendChild(corrColors);
    uiRefs.corrBox = corrBox;
    body.appendChild(corrBox);

    // Filtro da Extensão & Adesão
    var filterBox = el('div', 'rv-card');
    filterBox.style.display = 'none';
    var fHead = el('div', 'rv-row');
    fHead.appendChild(el('span', 'rv-lbl', 'Filtro da Extensão'));
    uiRefs.filterAdherence = el('span', 'rv-val', 'Adesão: 100%');
    fHead.appendChild(uiRefs.filterAdherence);
    filterBox.appendChild(fHead);

    var fControls = el('div', 'rv-tools');
    var fSelect = el('select', 'rv-select');
    var fOptions = [
      { v: 'all', t: 'Todas as Leituras' },
      { v: 'predictions', t: 'Só Previsões' },
      { v: 'hits', t: 'Acertos (CERTO)' },
      { v: 'misses', t: 'Erros (ERRADO)' },
      { v: 'adherence_issues', t: 'Duvidosas / Corrigidas' },
      { v: 'manual', t: 'Modo Manual' },
    ];
    for (var fi = 0; fi < fOptions.length; fi++) {
      var opt = el('option', null, fOptions[fi].t);
      opt.value = fOptions[fi].v;
      fSelect.appendChild(opt);
    }
    var btnPrintFiltered = el('button', 'rv-btn-mini on', 'Imprimir');
    fControls.appendChild(fSelect);
    fControls.appendChild(btnPrintFiltered);
    filterBox.appendChild(fControls);

    uiRefs.filterStatsNote = el('div', 'rv-note', '0 lidas · 0 certos · 0 errados');
    uiRefs.filterList = el('div', 'rv-log-list');
    filterBox.appendChild(uiRefs.filterStatsNote);
    filterBox.appendChild(uiRefs.filterList);
    uiRefs.filterBox = filterBox;
    uiRefs.filterSelect = fSelect;
    body.appendChild(filterBox);

    uiRefs.bridgeErr = el('div', 'rv-err-txt');
    body.appendChild(uiRefs.bridgeErr);

    // Events
    btnCapturePrint.addEventListener('click', function () {
      void captureAndProcessHistoryPrint();
    });
    btnUploadPrint.addEventListener('click', function () {
      printFileInput.click();
    });
    printFileInput.addEventListener('change', function () {
      var file = printFileInput.files && printFileInput.files[0];
      printFileInput.value = '';
      if (file) void handleUploadedPrintFile(file);
    });

    btnReadNow.addEventListener('click', function () {
      void performScan(true);
    });
    btnCorrectLast.addEventListener('click', function () {
      state.showCorrectionForm = !state.showCorrectionForm;
      uiRefs.corrBox.style.display = state.showCorrectionForm ? 'flex' : 'none';
    });
    btnFilterAudit.addEventListener('click', function () {
      state.showFilterBox = !state.showFilterBox;
      uiRefs.filterBox.style.display = state.showFilterBox ? 'flex' : 'none';
      if (state.showFilterBox) refreshExtensionLog();
    });
    btnPrintReceipts.addEventListener('click', function () {
      chrome.runtime.sendMessage({
        type: 'OPEN_RECEIPTS_PAGE',
        filter: state.extensionFilter || 'all',
      });
    });
    btnAutoPair.addEventListener('click', function () {
      chrome.runtime.sendMessage({ type: 'FORCE_AUTO_PAIR' }, function (resp) {
        if (resp && resp.ok) {
          state.bridgeError = null;
          syncAppStateAndHeartbeat();
        } else {
          state.bridgeError = (resp && resp.error) || 'Abra o RoletaVision noutra aba e clique em Parear App.';
          render();
        }
      });
    });

    fSelect.addEventListener('change', function () {
      state.extensionFilter = fSelect.value || 'all';
      render();
    });
    btnPrintFiltered.addEventListener('click', function () {
      chrome.runtime.sendMessage({
        type: 'OPEN_RECEIPTS_PAGE',
        filter: state.extensionFilter || 'all',
      });
    });

    btnSendScore.addEventListener('click', function () {
      var pv = inP.value ? Number(inP.value) : null;
      var bv = inB.value ? Number(inB.value) : null;
      if (pv === null || bv === null || pv < 2 || pv > 12 || bv < 2 || bv > 12) {
        state.lastRead.statusText = 'Informe placar J e B entre 2 e 12.';
        render();
        return;
      }
      var out = pv > bv ? 'P' : bv > pv ? 'B' : 'T';
      inP.value = '';
      inB.value = '';
      void sendManualRound(out, pv, bv);
    });

    bP.addEventListener('click', function () {
      void sendManualRound('P', null, null);
    });
    bT.addEventListener('click', function () {
      void sendManualRound('T', null, null);
    });
    bB.addEventListener('click', function () {
      void sendManualRound('B', null, null);
    });

    cApplyScore.addEventListener('click', function () {
      var pv = cP.value ? Number(cP.value) : null;
      var bv = cB.value ? Number(cB.value) : null;
      if (pv === null || bv === null || pv < 2 || pv > 12 || bv < 2 || bv > 12) return;
      var out = pv > bv ? 'P' : bv > pv ? 'B' : 'T';
      cP.value = '';
      cB.value = '';
      void sendCorrection(out, pv, bv);
    });
    cBtnP.addEventListener('click', function () {
      void sendCorrection('P', null, null);
    });
    cBtnT.addEventListener('click', function () {
      void sendCorrection('T', null, null);
    });
    cBtnB.addEventListener('click', function () {
      void sendCorrection('B', null, null);
    });
  }

  buildPanelSkeleton();

  btnAutoMode.addEventListener('click', function () {
    state.config.autoMode = !state.config.autoMode;
    chrome.runtime.sendMessage({
      type: 'SAVE_BRIDGE_CONFIG',
      config: { autoMode: state.config.autoMode },
    });
    render();
  });

  btnReaderToggle.addEventListener('click', function () {
    state.config.readersVisible = !state.config.readersVisible;
    chrome.runtime.sendMessage({
      type: 'SAVE_BRIDGE_CONFIG',
      config: { readersVisible: state.config.readersVisible },
    });
    render();
  });

  btnLockToggle.addEventListener('click', function () {
    state.config.readersLocked = !state.config.readersLocked;
    chrome.runtime.sendMessage({
      type: 'SAVE_BRIDGE_CONFIG',
      config: { readersLocked: state.config.readersLocked },
    });
    render();
  });

  btnMinimize.addEventListener('click', function () {
    state.minimized = !state.minimized;
    body.style.display = state.minimized ? 'none' : 'flex';
    btnMinimize.textContent = state.minimized ? '+' : '—';
  });

  function render() {
    var cfg = state.config;
    panel.classList.toggle('hidden', !cfg.overlayVisible);
    panel.style.right = cfg.panelPos.rightPx + 'px';
    panel.style.top = cfg.panelPos.topPx + 'px';

    applyReaderRectStyle(resultReaderBox, cfg.resultRect || DEFAULT_RESULT_RECT);
    resultReaderBox.classList.toggle('hidden', !cfg.overlayVisible || !cfg.readersVisible);
    resultReaderBox.classList.toggle('locked', cfg.readersLocked);

    btnAutoMode.textContent = cfg.autoMode ? 'Auto' : 'Manual';
    btnAutoMode.classList.toggle('on', cfg.autoMode);
    btnReaderToggle.classList.toggle('on', cfg.readersVisible);
    btnLockToggle.textContent = cfg.readersLocked ? 'Destravar' : 'Travar';
    btnLockToggle.classList.toggle('on', cfg.readersLocked);

    var appActive = Boolean(state.appState && state.appState.appActive);
    statusDot.className = state.bridgeError
      ? 'rv-dot err'
      : appActive
      ? 'rv-dot'
      : 'rv-dot off';

    var lr = state.lastRead;
    var pTxt = lr.playerTotal !== null ? lr.playerTotal : '—';
    var bTxt = lr.bankerTotal !== null ? lr.bankerTotal : '—';
    uiRefs.scoreVal.textContent = 'Jogador ' + pTxt + ', Banca ' + bTxt;
    uiRefs.winnerVal.textContent = formatOutcomeText(lr.outcome);
    uiRefs.readStatusVal.textContent = lr.statusText;
    uiRefs.previewMeta.textContent =
      'Fonte: ' +
      (lr.source === 'dom' ? 'DOM Ao Vivo' : lr.source === 'pixel' ? 'Leitor Visual' : lr.source) +
      (lr.confidence > 0 ? ' (' + Math.round(lr.confidence * 100) + '%)' : '');

    uiRefs.printBadge.textContent = lr.printCount + ' jog.';
    uiRefs.printStatusNote.textContent = lr.printStatus;

    uiRefs.readCard.classList.toggle('dubious', Boolean(lr.dubious));
    if (lr.dubious && state.pendingRoundPayload) {
      uiRefs.dubiousBox.style.display = 'block';
      uiRefs.dubiousBox.textContent = lr.dubiousReason || 'Leitura duvidosa: confirme ou corrija.';
      uiRefs.dubiousConfirmRow.style.display = 'flex';
      while (uiRefs.dubiousConfirmRow.firstChild) {
        uiRefs.dubiousConfirmRow.removeChild(uiRefs.dubiousConfirmRow.firstChild);
      }
      var btnConf = el('button', 'rv-btn-mini on', 'Confirmar Leitura');
      var btnDisc = el('button', 'rv-btn-mini', 'Descartar');
      btnConf.addEventListener('click', function () {
        var payload = state.pendingRoundPayload;
        state.pendingRoundPayload = null;
        state.lastRead.dubious = false;
        if (payload) {
          payload.dubious = false;
          void commitIngest(payload);
        }
      });
      btnDisc.addEventListener('click', function () {
        state.pendingRoundPayload = null;
        state.lastRead.dubious = false;
        state.lastRead.statusText = 'Leitura duvidosa descartada';
        render();
      });
      uiRefs.dubiousConfirmRow.appendChild(btnConf);
      uiRefs.dubiousConfirmRow.appendChild(btnDisc);
    } else {
      uiRefs.dubiousBox.style.display = 'none';
      uiRefs.dubiousConfirmRow.style.display = 'none';
    }

    var snap = state.appState && state.appState.snapshot ? state.appState.snapshot : null;
    if (snap && snap.prediction) {
      var pred = snap.prediction;
      var isGo = pred.entryDecision === 'PODES_APOSTAR';
      uiRefs.predCard.className = 'rv-card ' + (isGo ? 'go' : 'wait');
      uiRefs.decisionTitle.textContent = isGo ? 'PODES APOSTAR' : 'NÃO APOSTAR';
      uiRefs.analysisTime.textContent =
        'Análise: ' + Number(pred.analysisDurationMs || 0).toFixed(1) + ' ms';

      var badgeCls =
        pred.recommendedBet === 'P' || pred.recommendedBet === 'PT'
          ? 'rv-b-p'
          : pred.recommendedBet === 'B' || pred.recommendedBet === 'BT'
          ? 'rv-b-b'
          : pred.recommendedBet === 'T'
          ? 'rv-b-t'
          : 'rv-b-none';
      uiRefs.predBadge.className = 'rv-pred-badge ' + badgeCls;
      uiRefs.predBadge.textContent = pred.recommendedLabel || 'Aguardar';
      uiRefs.predProb.textContent = isGo
        ? Number(pred.realisticProbPct || 0).toFixed(1) + '% ±' + pred.uncertaintyPct + '%'
        : pred.statusLabel || 'Aguardar';
      var qInfo =
        typeof pred.qScore === 'number'
          ? ' · Q-Score ' + pred.qScore + '/100'
          : '';
      uiRefs.predNote.textContent = isGo
        ? pred.stakeSplitLabel + ' · Recorrente 1× (Sem Martingale)' + qInfo
        : (pred.blockedReason || 'Critérios em observação') + ' · Recorrente 1×' + qInfo;
    }

    var stats = snap && snap.stats ? snap.stats : null;
    uiRefs.statTotal.textContent = stats ? String(stats.totalEvaluated) : '0';
    uiRefs.statHits.textContent = stats ? String(stats.hits) : '0';
    uiRefs.statMisses.textContent = stats ? String(stats.misses) : '0';
    uiRefs.statPct.textContent = stats ? Number(stats.hitRatePct || 0).toFixed(1) + '%' : '0.0%';

    while (uiRefs.last4Grid.firstChild) uiRefs.last4Grid.removeChild(uiRefs.last4Grid.firstChild);
    var l4 = stats && Array.isArray(stats.last4Evaluations) ? stats.last4Evaluations.slice(-4) : [];
    for (var k = 0; k < 4; k++) {
      var ev = l4[k];
      if (!ev) {
        uiRefs.last4Grid.appendChild(el('div', 'rv-l4-item', '—'));
        continue;
      }
      var cell = el('div', 'rv-l4-item ' + (ev.hit ? 'hit' : 'miss'));
      cell.appendChild(el('div', null, '#' + ev.roundNumber));
      cell.appendChild(el('div', null, ev.hit ? 'CERTO' : 'ERRADO'));
      cell.appendChild(el('div', null, ev.actualLabel || ''));
      uiRefs.last4Grid.appendChild(cell);
    }

    if (state.showFilterBox && uiRefs.filterBox) {
      var logEntries = (state.extensionLog && state.extensionLog.entries) || [];
      var logSummary = (state.extensionLog && state.extensionLog.summary) || {
        adherencePct: 100,
        correctedCount: 0,
      };
      var fMode = state.extensionFilter || 'all';
      var filteredLog = logEntries.filter(function (it) {
        if (fMode === 'predictions') return it.evaluation === 'HIT' || it.evaluation === 'MISS';
        if (fMode === 'hits') return it.evaluation === 'HIT';
        if (fMode === 'misses') return it.evaluation === 'MISS';
        if (fMode === 'adherence_issues') return Boolean(it.dubious || it.corrected);
        if (fMode === 'manual') return it.sourceMode === 'manual';
        return true;
      });
      var fHits = 0;
      var fMisses = 0;
      for (var fi2 = 0; fi2 < filteredLog.length; fi2++) {
        if (filteredLog[fi2].evaluation === 'HIT') fHits++;
        else if (filteredLog[fi2].evaluation === 'MISS') fMisses++;
      }
      uiRefs.filterAdherence.textContent =
        'Adesão: ' + Number(logSummary.adherencePct || 0).toFixed(0) + '%';
      uiRefs.filterStatsNote.textContent =
        filteredLog.length +
        ' no filtro · ' +
        fHits +
        ' certos · ' +
        fMisses +
        ' errados · ' +
        (logSummary.correctedCount || 0) +
        ' corr.';

      while (uiRefs.filterList.firstChild) {
        uiRefs.filterList.removeChild(uiRefs.filterList.firstChild);
      }
      var recentFiltered = filteredLog.slice(-6).reverse();
      if (recentFiltered.length === 0) {
        uiRefs.filterList.appendChild(
          el('div', 'rv-note', 'Sem registos neste filtro da extensão.')
        );
      } else {
        for (var ri2 = 0; ri2 < recentFiltered.length; ri2++) {
          var rowIt = recentFiltered[ri2];
          var rowEl = el('div', 'rv-log-row');
          var scTxt =
            '#' +
            rowIt.seq +
            ' J' +
            (rowIt.playerTotal !== null ? rowIt.playerTotal : '-') +
            '×B' +
            (rowIt.bankerTotal !== null ? rowIt.bankerTotal : '-') +
            ' (' +
            (rowIt.outcome || '?') +
            ')';
          var evTxt =
            rowIt.evaluation === 'HIT'
              ? 'CERTO'
              : rowIt.evaluation === 'MISS'
              ? 'ERRADO'
              : 'S/Ent';
          if (rowIt.corrected) evTxt += ' · Corr';
          rowEl.appendChild(el('span', null, scTxt));
          rowEl.appendChild(el('span', null, evTxt));
          uiRefs.filterList.appendChild(rowEl);
        }
      }
    }

    uiRefs.bridgeErr.textContent = state.bridgeError || '';
  }

  function refreshExtensionLog() {
    chrome.runtime.sendMessage({ type: 'GET_EXTENSION_LOG' }, function (resp) {
      if (!resp || !resp.ok) return;
      state.extensionLog = {
        entries: Array.isArray(resp.entries) ? resp.entries : [],
        summary: resp.summary || null,
      };
      render();
    });
  }

  // ============================================================================
  // LEITOR ÚNICO DO RESULTADO + HISTÓRICO POR PRINT
  // ============================================================================
  var workCanvas = document.createElement('canvas');
  var workCtx = workCanvas.getContext('2d', { willReadFrequently: true });

  function cropImageToRect(img, rectPct, dpr) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var sx = Math.max(0, Math.round((rectPct.leftPct / 100) * vw * dpr));
    var sy = Math.max(0, Math.round((rectPct.topPct / 100) * vh * dpr));
    var sw = Math.max(20, Math.round((rectPct.widthPct / 100) * vw * dpr));
    var sh = Math.max(16, Math.round((rectPct.heightPct / 100) * vh * dpr));
    if (sx + sw > img.width) sw = Math.max(16, img.width - sx);
    if (sy + sh > img.height) sh = Math.max(16, img.height - sy);

    workCanvas.width = sw;
    workCanvas.height = sh;
    workCtx.clearRect(0, 0, sw, sh);
    workCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    // Atualiza pré-visualização visual no painel para alinhamento instantâneo
    if (uiRefs.previewCtx && uiRefs.previewCanvas) {
      uiRefs.previewCtx.clearRect(0, 0, uiRefs.previewCanvas.width, uiRefs.previewCanvas.height);
      uiRefs.previewCtx.drawImage(
        workCanvas,
        0,
        0,
        sw,
        sh,
        0,
        0,
        uiRefs.previewCanvas.width,
        uiRefs.previewCanvas.height
      );
    }

    return {
      data: workCtx.getImageData(0, 0, sw, sh).data,
      width: sw,
      height: sh,
    };
  }

  function loadImageAsync(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function (err) {
        reject(err);
      };
      img.src = src;
    });
  }

  function commitIngest(payload) {
    return new Promise(function (resolve) {
      if (
        payload &&
        !payload.predictionBefore &&
        state.appState &&
        state.appState.snapshot &&
        state.appState.snapshot.prediction
      ) {
        payload.predictionBefore = state.appState.snapshot.prediction;
      }
      chrome.runtime.sendMessage({ type: 'BRIDGE_INGEST', payload: payload }, function (resp) {
        if (!resp || !resp.ok) {
          state.bridgeError = (resp && resp.error) || 'Falha ao sincronizar com a aplicação.';
          render();
          resolve(false);
          return;
        }
        state.bridgeError = null;
        if (resp.snapshot) {
          state.appState = {
            appActive: Boolean(resp.appActive),
            snapshot: resp.snapshot,
          };
        }
        refreshExtensionLog();
        render();
        resolve(true);
      });
    });
  }

  async function processHistoryPrintDataUrl(dataUrl, mimeType, labelPrefix) {
    state.isProcessingPrint = true;
    state.lastRead.printStatus = labelPrefix + ': analisando Print...';
    render();

    try {
      // 1. Tenta OCR Gemini via ponte segura (/api/edge-bridge/analyze-history-print)
      var remoteResp = await new Promise(function (resolve) {
        chrome.runtime.sendMessage(
          {
            type: 'ANALYZE_HISTORY_PRINT',
            imageBase64: dataUrl,
            mimeType: mimeType || 'image/png',
          },
          function (res) {
            resolve(res || { ok: false });
          }
        );
      });

      var items = null;
      var sourceUsed = '';
      if (
        remoteResp &&
        remoteResp.ok &&
        remoteResp.data &&
        Array.isArray(remoteResp.data.cellsChronological) &&
        remoteResp.data.cellsChronological.length > 0
      ) {
        items = remoteResp.data.cellsChronological;
        sourceUsed = 'Gemini Print OCR';
      } else {
        // 2. Fallback automático local via motor de pixel (funciona mesmo sem API key)
        var img = await loadImageAsync(dataUrl);
        workCanvas.width = img.width;
        workCanvas.height = img.height;
        workCtx.clearRect(0, 0, img.width, img.height);
        workCtx.drawImage(img, 0, 0);
        var fullData = workCtx.getImageData(0, 0, img.width, img.height).data;
        var scanRes = Engine.scanHistoryPrintAuto(fullData, img.width, img.height);
        if (scanRes && Array.isArray(scanRes.items) && scanRes.items.length > 0) {
          items = scanRes.items;
          sourceUsed = 'Leitor Visual Print';
        }
      }

      if (!items || items.length === 0) {
        state.lastRead.printStatus =
          'Print não identificou bolas de histórico. Aproxime ou corte apenas a grelha.';
        render();
        return;
      }

      state.lastRead.printCount = items.length;
      state.lastRead.printStatus =
        sourceUsed + ': ' + items.length + ' jogadas enviadas ao histórico.';
      render();

      await commitIngest({
        clientEventId: 'hist_print_' + Date.now() + '_' + items.length,
        type: 'history_batch',
        timestamp: new Date().toISOString(),
        playerTotal: null,
        bankerTotal: null,
        winningTotal: null,
        outcome: null,
        items: items,
        sequenceHints: null,
        betPlaced: false,
      });
    } catch (err) {
      state.lastRead.printStatus =
        'Erro ao ler Print: ' + (err && err.message ? err.message : 'imagem inválida');
      render();
    } finally {
      state.isProcessingPrint = false;
    }
  }

  async function captureAndProcessHistoryPrint() {
    if (state.isProcessingPrint) return;
    state.lastRead.printStatus = 'Capturando tela da mesa para histórico...';
    render();

    var cap = await new Promise(function (resolve) {
      chrome.runtime.sendMessage({ type: 'CAPTURE_TAB_VIEWPORT', force: true }, function (resp) {
        resolve(resp || { ok: false });
      });
    });
    if (!cap.ok || !cap.dataUrl) {
      state.lastRead.printStatus = 'Não foi possível capturar a tela da mesa.';
      render();
      return;
    }
    await processHistoryPrintDataUrl(cap.dataUrl, 'image/png', 'Print Mesa');
  }

  function handleUploadedPrintFile(file) {
    if (state.isProcessingPrint) return;
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        void processHistoryPrintDataUrl(dataUrl, file.type || 'image/png', 'Print Carregado');
      }
    };
    reader.readAsDataURL(file);
  }

  function sendManualRound(outcome, playerTotal, bankerTotal) {
    var winTot =
      playerTotal !== null && bankerTotal !== null
        ? outcome === 'P'
          ? playerTotal
          : outcome === 'B'
          ? bankerTotal
          : playerTotal
        : null;
    state.lastRead = Object.assign({}, state.lastRead, {
      playerTotal: playerTotal,
      bankerTotal: bankerTotal,
      outcome: outcome,
      winningTotal: winTot,
      confidence: 1,
      source: 'manual',
      statusText: 'Enviado manualmente',
      dubious: false,
      dubiousReason: null,
    });
    render();
    return commitIngest({
      clientEventId: 'manual_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      type: 'manual_round',
      timestamp: new Date().toISOString(),
      playerTotal: playerTotal,
      bankerTotal: bankerTotal,
      winningTotal: winTot,
      outcome: outcome,
      dubious: false,
      betPlaced: true,
      readerDiagnostics: {
        reader1Count: state.lastRead.printCount || 0,
        reader2Summary: 'Leitor Único',
        reader3Source: 'manual',
        reader3Confidence: 1,
      },
    });
  }

  function sendCorrection(outcome, playerTotal, bankerTotal) {
    var winTot =
      playerTotal !== null && bankerTotal !== null
        ? outcome === 'P'
          ? playerTotal
          : outcome === 'B'
          ? bankerTotal
          : playerTotal
        : null;
    state.showCorrectionForm = false;
    state.lastRead.statusText = 'Última rodada corrigida';
    render();
    return commitIngest({
      clientEventId: 'corr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      type: 'correct_last',
      timestamp: new Date().toISOString(),
      playerTotal: playerTotal,
      bankerTotal: bankerTotal,
      winningTotal: winTot,
      outcome: outcome,
      correctionNote: 'Correção realizada no painel flutuante Edge',
    });
  }

  async function performScan(forceManual) {
    if (state.isScanning || !state.config.overlayVisible) return;
    if (!forceManual && !state.config.autoMode) return;
    state.isScanning = true;

    try {
      var cap = await new Promise(function (resolve) {
        chrome.runtime.sendMessage(
          { type: 'CAPTURE_TAB_VIEWPORT', force: Boolean(forceManual) },
          function (resp) {
            resolve(resp || { ok: false });
          }
        );
      });

      if (!cap.ok || !cap.dataUrl) {
        state.isScanning = false;
        return;
      }

      var img = await loadImageAsync(cap.dataUrl);
      var dpr = img.width / Math.max(1, window.innerWidth);

      // LEITOR ÚNICO DO RESULTADO (Jogador X, Banca Y)
      var resultCrop = cropImageToRect(
        img,
        state.config.resultRect || DEFAULT_RESULT_RECT,
        dpr
      );
      var r3 = Engine.scanReader3RoundResult(
        resultCrop.data,
        resultCrop.width,
        resultCrop.height,
        cap.domScores || null
      );

      if (r3.state === 'EMPTY') {
        state.roundClearedSinceLastCommit = true;
        state.pendingCandidateKey = '';
        state.pendingCandidateCount = 0;
        state.lastRead.confidence = 0;
        state.lastRead.source = 'pixel';
        state.lastRead.statusText = 'Nova rodada · aguardando placar';
        render();
        state.isScanning = false;
        return;
      }

      var candKey = r3.playerTotal + 'x' + r3.bankerTotal + ':' + (r3.outcome || '?');
      if (candKey === state.pendingCandidateKey) {
        state.pendingCandidateCount++;
      } else {
        state.pendingCandidateKey = candKey;
        state.pendingCandidateCount = 1;
      }

      // Mostra imediatamente no painel o que o leitor leu (sem esconder esperando 2º frame!)
      state.lastRead.playerTotal = r3.playerTotal;
      state.lastRead.bankerTotal = r3.bankerTotal;
      state.lastRead.outcome = r3.outcome;
      state.lastRead.winningTotal = r3.winningTotal;
      state.lastRead.confidence = r3.confidence || 0;
      state.lastRead.source = r3.source || 'pixel';

      var isDuplicateStatic =
        !forceManual &&
        candKey === state.lastCommittedKey &&
        !state.roundClearedSinceLastCommit;

      if (isDuplicateStatic) {
        state.lastRead.statusText = 'Lido e confirmado (duplicado evitado)';
        render();
        state.isScanning = false;
        return;
      }

      // DOM confirmado aceita no 1º frame; OCR de pixel confirma em 2 frames (ou 1 no botão Ler Agora)
      var domInstantOk = r3.source === 'dom' && !r3.dubious;
      if (!forceManual && !domInstantOk && state.pendingCandidateCount < 2) {
        state.lastRead.statusText = 'Confirmando ' + candKey + ' (1/2)...';
        render();
        state.isScanning = false;
        return;
      }

      var isDubious = Boolean(r3.dubious);
      var payload = {
        clientEventId: 'live_' + Date.now() + '_' + candKey,
        type: 'live_round',
        timestamp: new Date().toISOString(),
        playerTotal: r3.playerTotal,
        bankerTotal: r3.bankerTotal,
        winningTotal: r3.winningTotal,
        outcome: r3.outcome,
        sequenceHints: null,
        dubious: isDubious,
        dubiousReason: r3.dubiousReason,
        betPlaced: true,
        readerDiagnostics: {
          reader1Count: state.lastRead.printCount || 0,
          reader2Summary: 'Leitor Único',
          reader3Source: r3.source || 'pixel',
          reader3Confidence: r3.confidence || 0,
        },
      };

      if (isDubious && !forceManual) {
        state.lastRead.dubious = true;
        state.lastRead.dubiousReason = r3.dubiousReason;
        state.lastRead.statusText = 'Leitura duvidosa — confirmar';
        state.pendingRoundPayload = payload;
        render();
        state.isScanning = false;
        return;
      }

      state.lastCommittedKey = candKey;
      state.lastCommittedAt = Date.now();
      state.roundClearedSinceLastCommit = false;
      state.lastRead.dubious = false;
      state.lastRead.dubiousReason = null;
      state.lastRead.statusText = 'Confirmada · enviada à app';
      await commitIngest(payload);
    } finally {
      state.isScanning = false;
    }
  }

  function syncAppStateAndHeartbeat() {
    chrome.runtime.sendMessage(
      {
        type: 'BRIDGE_HEARTBEAT',
        payload: {
          mode: state.config.autoMode ? 'auto' : 'manual',
          readersVisible: state.config.readersVisible,
          tabUrl: window.location.href,
        },
      },
      function (resp) {
        if (resp && resp.ok) {
          state.bridgeError = null;
          state.appState = {
            appActive: Boolean(resp.appActive),
            snapshot: resp.snapshot || null,
          };
        } else if (resp && resp.error) {
          state.bridgeError = resp.error;
        }
        render();
      }
    );
  }

  window.__RoletaVisionShowOverlay = function () {
    state.config.overlayVisible = true;
    chrome.runtime.sendMessage({
      type: 'SAVE_BRIDGE_CONFIG',
      config: { overlayVisible: true },
    });
    render();
  };

  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'EDGE_CONFIG_UPDATED' && msg.config) {
      state.config = msg.config;
      render();
    } else if (msg.type === 'SHOW_OVERLAY') {
      state.config.overlayVisible = true;
      render();
    } else if (msg.type === 'TRIGGER_MANUAL_SCAN') {
      void performScan(true);
    } else if (msg.type === 'TRIGGER_HISTORY_PRINT') {
      void captureAndProcessHistoryPrint();
    }
  });

  chrome.runtime.sendMessage({ type: 'GET_BRIDGE_CONFIG' }, function (resp) {
    if (resp && resp.ok && resp.config) {
      state.config = resp.config;
    }
    render();
    syncAppStateAndHeartbeat();
  });

  window.setInterval(function () {
    if (state.config.overlayVisible && state.config.autoMode) {
      void performScan(false);
    }
  }, 900);

  window.setInterval(function () {
    if (state.config.overlayVisible) {
      syncAppStateAndHeartbeat();
    }
  }, 2200);
})();
