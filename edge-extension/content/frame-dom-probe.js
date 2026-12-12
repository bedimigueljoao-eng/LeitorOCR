(function () {
  'use strict';

  function hasRoleHint(el, words) {
    var cur = el;
    var depth = 0;
    while (cur && depth < 5) {
      var str =
        ((cur.className && typeof cur.className === 'string' ? cur.className : '') +
          ' ' +
          (cur.getAttribute ? cur.getAttribute('data-role') || '' : '') +
          ' ' +
          (cur.getAttribute ? cur.getAttribute('data-name') || '' : '') +
          ' ' +
          (cur.id || '')).toLowerCase();
      for (var i = 0; i < words.length; i++) {
        if (str.indexOf(words[i]) >= 0) return true;
      }
      cur = cur.parentElement;
      depth++;
    }
    return false;
  }

  function extractScoreDomCandidates() {
    var root = document.body || document.documentElement;
    if (!root) return null;

    var nums = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var node;
    var count = 0;
    while ((node = walker.nextNode()) && count < 900) {
      count++;
      var txt = (node.nodeValue || '').trim();
      if (!/^(?:[2-9]|1[0-2])$/.test(txt)) continue;
      var parent = node.parentElement;
      if (!parent) continue;
      var rect = parent.getBoundingClientRect();
      if (rect.width < 6 || rect.height < 8 || rect.width > 220 || rect.height > 160) continue;
      var style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      var fontSize = parseFloat(style.fontSize) || 12;
      nums.push({
        value: Number(txt),
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        fontSize: fontSize,
        isPlayerHint: hasRoleHint(parent, ['player', 'jogador', 'azul', 'blue']),
        isBankerHint: hasRoleHint(parent, ['banker', 'banca', 'vermelho', 'red']),
      });
    }

    if (nums.length < 2) return null;

    // 1. Prioridade: pares com marcação explícita de Player vs Banker
    var pHinted = nums.filter(function (n) {
      return n.isPlayerHint && !n.isBankerHint && n.fontSize >= 14;
    });
    var bHinted = nums.filter(function (n) {
      return n.isBankerHint && !n.isPlayerHint && n.fontSize >= 14;
    });
    if (pHinted.length > 0 && bHinted.length > 0) {
      pHinted.sort(function (a, b) {
        return b.fontSize - a.fontSize;
      });
      bHinted.sort(function (a, b) {
        return b.fontSize - a.fontSize;
      });
      if (Math.abs(pHinted[0].cy - bHinted[0].cy) < 110) {
        return { playerTotal: pHinted[0].value, bankerTotal: bHinted[0].value };
      }
    }

    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;

    // 2. Geometria simétrica no rodapé/centro do jogo (Jogador à esquerda do centro, Banca à direita)
    var bottomNums = nums.filter(function (n) {
      return n.cy >= vh * 0.45 && n.cy <= vh * 0.98 && n.fontSize >= 14;
    });
    if (bottomNums.length < 2) return null;

    var leftCands = bottomNums.filter(function (n) {
      return n.cx >= vw * 0.18 && n.cx <= vw * 0.49;
    });
    var rightCands = bottomNums.filter(function (n) {
      return n.cx >= vw * 0.51 && n.cx <= vw * 0.82;
    });
    if (leftCands.length === 0 || rightCands.length === 0) return null;

    var bestPair = null;
    for (var i = 0; i < leftCands.length; i++) {
      for (var j = 0; j < rightCands.length; j++) {
        var l = leftCands[i];
        var r = rightCands[j];
        if (Math.abs(l.cy - r.cy) > 48) continue;
        var score = l.fontSize + r.fontSize - Math.abs(l.cy - r.cy);
        if (!bestPair || score > bestPair.score) {
          bestPair = { playerTotal: l.value, bankerTotal: r.value, score: score };
        }
      }
    }
    return bestPair ? { playerTotal: bestPair.playerTotal, bankerTotal: bestPair.bankerTotal } : null;
  }

  chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
    if (!msg || msg.type !== 'PROBE_FRAME_DOM') return;
    try {
      var scores = extractScoreDomCandidates();
      if (scores) {
        sendResponse({ ok: true, isTop: window === window.top, scores: scores });
        return true;
      }
    } catch (_e) {
      // ignore frame error
    }
    return false;
  });
})();
