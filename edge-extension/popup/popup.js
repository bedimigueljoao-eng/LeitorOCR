'use strict';

document.addEventListener('DOMContentLoaded', function () {
  var appUrlEl = document.getElementById('appUrl');
  var tokenEl = document.getElementById('bridgeToken');
  var statusEl = document.getElementById('statusBadge');
  var msgEl = document.getElementById('msg');
  var btnAutoPair = document.getElementById('btnAutoPair');
  var btnSave = document.getElementById('btnSave');
  var btnInject = document.getElementById('btnInject');
  var btnToggleReaders = document.getElementById('btnToggleReaders');
  var btnResetRects = document.getElementById('btnResetRects');
  var btnToggleMode = document.getElementById('btnToggleMode');
  var btnScanNow = document.getElementById('btnScanNow');
  var btnHistoryPrint = document.getElementById('btnHistoryPrint');
  var auditAdherenceEl = document.getElementById('auditAdherence');
  var auditSummaryEl = document.getElementById('auditSummary');
  var popupFilterEl = document.getElementById('popupFilterSelect');
  var btnOpenReceipts = document.getElementById('btnOpenReceipts');

  var currentConfig = null;

  function updateUi(cfg, bridgeState, logResp) {
    currentConfig = cfg;
    appUrlEl.value = cfg.appUrl || '';
    tokenEl.value = cfg.bridgeToken || '';
    btnToggleMode.textContent = cfg.autoMode ? 'Modo: Auto' : 'Modo: Manual';
    btnToggleReaders.textContent = cfg.readersVisible ? 'Ocultar Leitor' : 'Mostrar Leitor';

    if (bridgeState && bridgeState.ok && bridgeState.data && bridgeState.data.appActive) {
      statusEl.textContent = 'App Conectada';
      statusEl.className = 'status ok';
    } else if (cfg.bridgeToken) {
      statusEl.textContent = 'Pareada';
      statusEl.className = 'status ok';
    } else {
      statusEl.textContent = 'Sem App';
      statusEl.className = 'status';
    }

    if (logResp && logResp.ok && logResp.summary) {
      var s = logResp.summary;
      auditAdherenceEl.textContent = 'Adesão: ' + Number(s.adherencePct || 0).toFixed(0) + '%';
      auditSummaryEl.textContent =
        s.totalEntries +
        ' lidas · ' +
        s.hits +
        ' certos · ' +
        s.misses +
        ' errados · ' +
        s.correctedCount +
        ' corr.';
    }
  }

  function refresh() {
    chrome.runtime.sendMessage({ type: 'GET_BRIDGE_CONFIG' }, function (resp) {
      if (!resp || !resp.ok) return;
      chrome.runtime.sendMessage({ type: 'BRIDGE_FETCH_STATE' }, function (st) {
        chrome.runtime.sendMessage({ type: 'GET_EXTENSION_LOG' }, function (logResp) {
          updateUi(resp.config, st, logResp);
        });
      });
    });
  }

  refresh();

  btnAutoPair.addEventListener('click', function () {
    chrome.runtime.sendMessage({ type: 'FORCE_AUTO_PAIR' }, function (res) {
      msgEl.textContent =
        res && res.ok
          ? 'Pareamento automático concluído!'
          : (res && res.error) || 'Abra o RoletaVision numa aba primeiro.';
      refresh();
    });
  });

  btnSave.addEventListener('click', function () {
    chrome.runtime.sendMessage(
      {
        type: 'SAVE_BRIDGE_CONFIG',
        config: {
          appUrl: appUrlEl.value.trim().replace(/\/+$/, ''),
          bridgeToken: tokenEl.value.trim(),
        },
      },
      function () {
        msgEl.textContent = 'Ligação guardada.';
        refresh();
      }
    );
  });

  btnInject.addEventListener('click', function () {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') return;
      chrome.runtime.sendMessage({ type: 'INJECT_OVERLAY_ON_TAB', tabId: tab.id }, function (res) {
        msgEl.textContent =
          res && res.ok ? 'Painel ativado nesta aba.' : (res && res.error) || 'Não foi possível ativar.';
      });
    });
  });

  btnToggleReaders.addEventListener('click', function () {
    if (!currentConfig) return;
    chrome.runtime.sendMessage(
      {
        type: 'SAVE_BRIDGE_CONFIG',
        config: { readersVisible: !currentConfig.readersVisible },
      },
      function () {
        refresh();
      }
    );
  });

  btnResetRects.addEventListener('click', function () {
    chrome.runtime.sendMessage({ type: 'RESET_RESULT_RECT' }, function () {
      msgEl.textContent = 'Leitor único reposicionado.';
      refresh();
    });
  });

  btnToggleMode.addEventListener('click', function () {
    if (!currentConfig) return;
    chrome.runtime.sendMessage(
      {
        type: 'SAVE_BRIDGE_CONFIG',
        config: { autoMode: !currentConfig.autoMode },
      },
      function () {
        refresh();
      }
    );
  });

  btnScanNow.addEventListener('click', function () {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') return;
      chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_MANUAL_SCAN' }, function () {
        msgEl.textContent = 'Leitura disparada.';
      });
    });
  });

  btnHistoryPrint.addEventListener('click', function () {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') return;
      chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_HISTORY_PRINT' }, function () {
        msgEl.textContent = 'Print do histórico capturado e enviado.';
      });
    });
  });

  btnOpenReceipts.addEventListener('click', function () {
    chrome.runtime.sendMessage({
      type: 'OPEN_RECEIPTS_PAGE',
      filter: popupFilterEl.value || 'all',
    });
  });
});
