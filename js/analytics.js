/**
 * Global Projects Radar — Non-blocking Dual Analytics Tracker
 * Supports Umami Cloud + Baidu Tongji + 51.la cleanly without failing under adblockers or GFW.
 */
(function () {
  const cfg = (window.RADAR_CONFIG && window.RADAR_CONFIG.analytics) || {};
  let searchTimer = null;

  function logDebug(eventName, payload) {
    if (cfg.debug && window.console && typeof window.console.debug === "function") {
      console.debug("[RadarAnalytics]", eventName, payload || {});
    }
  }

  function injectUmami() {
    if (!cfg.umamiWebsiteId || !cfg.umamiScriptUrl) return;
    try {
      const s = document.createElement("script");
      s.defer = true;
      s.async = true;
      s.src = cfg.umamiScriptUrl;
      s.setAttribute("data-website-id", cfg.umamiWebsiteId);
      s.setAttribute("data-auto-track", "true");
      document.head.appendChild(s);
    } catch (_) {}
  }

  function injectBaidu() {
    if (!cfg.baiduSiteId) return;
    try {
      window._hmt = window._hmt || [];
      const hm = document.createElement("script");
      hm.async = true;
      hm.src = "https://hm.baidu.com/hm.js?" + encodeURIComponent(cfg.baiduSiteId);
      document.head.appendChild(hm);
    } catch (_) {}
  }

  function inject51La() {
    if (!cfg.la51Id || !cfg.la51Ck) return;
    try {
      const s = document.createElement("script");
      s.id = "LA_COLLECT";
      s.charset = "UTF-8";
      s.async = true;
      s.src = "//sdk.51.la/js-sdk-pro.min.js";
      s.onload = function () {
        try {
          if (window.LA && typeof window.LA.init === "function") {
            window.LA.init({ id: cfg.la51Id, ck: cfg.la51Ck });
          }
        } catch (_) {}
      };
      document.head.appendChild(s);
    } catch (_) {}
  }

  function sendEvent(eventName, payload) {
    const data = payload || {};
    logDebug(eventName, data);

    try {
      if (window.umami && typeof window.umami.track === "function") {
        window.umami.track(eventName, data);
      }
    } catch (_) {}

    try {
      if (Array.isArray(window._hmt)) {
        window._hmt.push(["_trackEvent", "radar", eventName, JSON.stringify(data).slice(0, 180)]);
      }
    } catch (_) {}

    try {
      if (window.LA && typeof window.LA.track === "function") {
        window.LA.track(eventName, data);
      }
    } catch (_) {}
  }

  function trackSearch(query, lang, resultCount) {
    if (searchTimer) clearTimeout(searchTimer);
    if (!query || !query.trim()) return;
    searchTimer = setTimeout(function () {
      sendEvent("search_used", {
        q: query.trim().slice(0, 60),
        lang: lang,
        results: resultCount,
      });
    }, 900);
  }

  function init() {
    injectUmami();
    injectBaidu();
    inject51La();

    try {
      const params = new URLSearchParams(window.location.search);
      const campaignRef = params.get("ref");
      if (campaignRef) {
        setTimeout(function () {
          sendEvent("visit_campaign", {
            ref: campaignRef.slice(0, 40),
            lang: params.get("lang") || (window.RADAR_CONFIG && window.RADAR_CONFIG.defaultLang) || "ar",
          });
        }, 1200);
      }
    } catch (_) {}
  }

  window.RadarAnalytics = {
    track: sendEvent,
    trackSearch: trackSearch,
    isConfigured: function () {
      return Boolean(cfg.umamiWebsiteId || cfg.baiduSiteId || (cfg.la51Id && cfg.la51Ck));
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
