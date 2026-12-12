(function () {
  'use strict';

  function sendAutoPair(bridgeToken, appUrl) {
    if (!bridgeToken || typeof bridgeToken !== 'string' || !bridgeToken.trim()) return;
    var cleanUrl =
      typeof appUrl === 'string' && appUrl.trim()
        ? appUrl.trim().replace(/\/+$/, '')
        : window.location.origin;

    chrome.runtime.sendMessage(
      {
        type: 'AUTO_PAIR_FROM_APP',
        appUrl: cleanUrl,
        bridgeToken: bridgeToken.trim(),
      },
      function (resp) {
        window.dispatchEvent(
          new CustomEvent('roletavision:extension-paired', {
            detail: {
              ok: Boolean(resp && resp.ok),
              appUrl: cleanUrl,
            },
          })
        );
      }
    );
  }

  function pairFromPayload(detail) {
    if (!detail || typeof detail.bridgeToken !== 'string' || !detail.bridgeToken.trim()) {
      return;
    }
    sendAutoPair(detail.bridgeToken, detail.appUrl);
  }

  async function fetchTokenAndPair() {
    try {
      var res = await fetch(window.location.origin + '/api/edge-bridge/token', {
        credentials: 'same-origin',
      });
      if (!res.ok) return null;
      var data = await res.json();
      if (data && typeof data.bridgeToken === 'string' && data.bridgeToken.trim()) {
        sendAutoPair(data.bridgeToken.trim(), window.location.origin);
        return {
          appUrl: window.location.origin,
          bridgeToken: data.bridgeToken.trim(),
        };
      }
    } catch (_e) {
      // ignore fetch error during startup
    }
    return null;
  }

  window.addEventListener('roletavision:pair-extension', function (ev) {
    pairFromPayload(ev && ev.detail);
  });

  // Also respond to ping so the React page knows the Edge extension is installed
  window.addEventListener('roletavision:ping-extension', function () {
    window.dispatchEvent(
      new CustomEvent('roletavision:extension-present', {
        detail: { version: '1.1.0' },
      })
    );
    void fetchTokenAndPair();
  });

  // Respond to background auto-discovery pings
  chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
    if (!msg || msg.type !== 'PING_PAIR_BRIDGE') return;
    fetchTokenAndPair().then(function (info) {
      sendResponse(
        info ? { ok: true, appUrl: info.appUrl, bridgeToken: info.bridgeToken } : { ok: false }
      );
    });
    return true;
  });

  // Auto-announce presence and pair automatically when the app tab loads
  window.dispatchEvent(
    new CustomEvent('roletavision:extension-present', {
      detail: { version: '1.1.0' },
    })
  );
  void fetchTokenAndPair().then(function (ok) {
    if (!ok) {
      window.setTimeout(function () {
        void fetchTokenAndPair();
      }, 1500);
    }
  });
})();
