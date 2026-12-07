/**
 * Global Projects Radar — Configuration
 * Paste your free analytics IDs below and push to enable private visitor & click tracking.
 * See ANALYTICS-SETUP.md for the 2-minute setup guide.
 */
window.RADAR_CONFIG = {
  defaultLang: "zh",
  analytics: {
    // 1) Umami Cloud (Recommended — Free Tier, tracks visitors, countries, languages, and clicked projects)
    umamiWebsiteId: "0d23aff0-1a24-406f-b5e3-e50e126cb2e2",
    umamiScriptUrl: "https://cloud.umami.is/script.js",

    // 2) Baidu Tongji (Optional — reliable inside Mainland China without VPN)
    baiduSiteId: "",

    // 3) 51.la v6 (Optional alternative inside Mainland China without VPN)
    la51Id: "",
    la51Ck: "",

    // Set true to log tracked events to browser DevTools console
    debug: false,
  },
};
