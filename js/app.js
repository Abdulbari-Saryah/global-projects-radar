/**
 * Global Projects Radar — Interactive Trilingual Application
 */
(function () {
  const I18N = window.RADAR_I18N;
  const ANALYTICS = window.RadarAnalytics;

  const state = {
    lang: "zh",
    tab: "all", // all | open | urgent | mega
    search: "",
    country: "ALL",
    category: "ALL",
    scale: "ALL",
    sort: "soonest", // soonest | furthest | country | category | scale
    hideExpired: true,
    showCountries: true,
    items: [],
    meta: null,
  };

  let toastTimer = null;

  function computeDaysLeft(closingDateStr) {
    if (!closingDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(closingDateStr)) {
      return null;
    }
    const parts = closingDateStr.split("-").map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(key) {
    const dict = I18N.DICT[state.lang] || I18N.DICT.ar;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function getCountryName(code) {
    const dict = I18N.DICT[state.lang] || I18N.DICT.ar;
    const flag = I18N.COUNTRY_FLAGS[code] || "";
    const name = (dict.countryNames && dict.countryNames[code]) || code;
    return flag + " " + name;
  }

  function getCategoryName(code) {
    const dict = I18N.DICT[state.lang] || I18N.DICT.ar;
    return (dict.categoryNames && dict.categoryNames[code]) || code;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2600);
  }

  function setLanguage(lang, trackEvent) {
    if (!I18N.DICT[lang]) lang = "zh";
    state.lang = lang;

    try {
      localStorage.setItem("radar_lang_v2", lang);
    } catch (_) {}

    const htmlEl = document.documentElement;
    if (lang === "ar") {
      htmlEl.lang = "ar";
      htmlEl.dir = "rtl";
    } else if (lang === "zh") {
      htmlEl.lang = "zh-CN";
      htmlEl.dir = "ltr";
    } else {
      htmlEl.lang = "en";
      htmlEl.dir = "ltr";
    }

    document.title = t("pageTitle");

    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.lang === lang);
    });

    if (trackEvent && ANALYTICS) {
      ANALYTICS.track("lang_switch", { lang: lang });
    }

    renderAll();
  }

  function readInitialParams() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    let savedLang = null;
    try {
      savedLang = localStorage.getItem("radar_lang_v2");
    } catch (_) {}

    const initialLang =
      (urlLang && I18N.DICT[urlLang] && urlLang) ||
      (savedLang && I18N.DICT[savedLang] && savedLang) ||
      (window.RADAR_CONFIG && window.RADAR_CONFIG.defaultLang) ||
      "zh";

    if (params.get("country")) state.country = params.get("country");
    if (params.get("cat")) state.category = params.get("cat");
    if (params.get("track")) state.tab = params.get("track");
    if (params.get("scale")) state.scale = params.get("scale");
    if (params.get("sort")) state.sort = params.get("sort");
    if (params.get("q")) state.search = params.get("q");
    if (params.get("expired") === "show") state.hideExpired = false;

    state.lang = initialLang;
  }

  function applyStaticLabels() {
    const mappings = {
      shellBrand: "shellBrand",
      shellSection: "shellSection",
      heroEyebrow: "heroEyebrow",
      heroTitle: "heroTitle",
      heroSubtitle: "heroSubtitle",
      heroBylineLabel: "bylineLabel",
      kpiTotalLabel: "kpiTotal",
      kpiTotalSub: "kpiTotalSub",
      kpiOpenLabel: "kpiOpen",
      kpiOpenSub: "kpiOpenSub",
      kpiUrgentLabel: "kpiUrgent",
      kpiUrgentSub: "kpiUrgentSub",
      kpiMegaLabel: "kpiMega",
      kpiMegaSub: "kpiMegaSub",
      kpiCoverageLabel: "kpiCoverage",
      kpiCoverageSub: "kpiCoverageSub",
      countryStripTitle: "countryStripTitle",
      filterCountryLabel: "filterCountryLabel",
      filterCategoryLabel: "filterCategoryLabel",
      filterScaleLabel: "filterScaleLabel",
      sortLabel: "sortLabel",
      hideExpiredLabel: "hideExpiredLabel",
      resetBtn: "resetBtn",
      exportCsvBtn: "exportCsvBtn",
      shareLinkBtn: "shareLinkBtn",
      noResultsTitle: "noResultsTitle",
      noResultsSub: "noResultsSub",
      footerLeft: "footerLeft",
    };

    Object.keys(mappings).forEach(function (domId) {
      const el = document.getElementById(domId);
      if (el) el.textContent = t(mappings[domId]);
    });

    const toggleBtn = document.getElementById("toggleCountriesBtn");
    if (toggleBtn) {
      toggleBtn.textContent = state.showCountries ? t("toggleCountriesHide") : t("toggleCountriesShow");
    }

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.placeholder = t("searchPlaceholder");
      if (searchInput.value !== state.search) searchInput.value = state.search;
    }

    const hideExpiredCb = document.getElementById("hideExpiredCheckbox");
    if (hideExpiredCb) hideExpiredCb.checked = state.hideExpired;

    const updatedEl = document.getElementById("shellUpdated");
    if (updatedEl && state.meta) {
      updatedEl.textContent = t("lastUpdatedLabel") + " " + state.meta.last_updated;
    }

    const footerRight = document.getElementById("footerRight");
    if (footerRight && state.meta) {
      footerRight.textContent = t("footerRightPrefix") + ": " + state.meta.last_updated;
    }

    const analyticsStatus = document.getElementById("analyticsStatusText");
    const analyticsDot = document.getElementById("analyticsDot");
    const active = ANALYTICS && ANALYTICS.isConfigured();
    if (analyticsStatus) {
      analyticsStatus.textContent = active ? t("analyticsReady") : t("analyticsPending");
    }
    if (analyticsDot) {
      analyticsDot.classList.toggle("is-active", Boolean(active));
    }

    populateSelects();
    renderTableHeaders();
  }

  function populateSelects() {
    const countrySel = document.getElementById("countrySelect");
    const catSel = document.getElementById("categorySelect");
    const scaleSel = document.getElementById("scaleSelect");
    const sortSel = document.getElementById("sortSelect");

    const countryCodes = ["SA", "AE", "SG", "HK", "TH", "ID", "KH", "MV", "UZ", "BY", "ET", "DJ"];
    if (countrySel) {
      countrySel.innerHTML =
        '<option value="ALL">' + escapeHtml(t("allCountries")) + "</option>" +
        countryCodes
          .map(function (c) {
            return '<option value="' + c + '">' + escapeHtml(getCountryName(c)) + "</option>";
          })
          .join("");
      countrySel.value = state.country;
    }

    const catCodes = [
      "CAT_AVIATION",
      "CAT_RAIL",
      "CAT_CONVENTION",
      "CAT_STADIUM",
      "CAT_INDUSTRIAL",
      "CAT_BIPV",
      "CAT_SOIL",
      "CAT_NOISE",
      "CAT_MICROGRID",
    ];
    if (catSel) {
      catSel.innerHTML =
        '<option value="ALL">' + escapeHtml(t("allCategories")) + "</option>" +
        catCodes
          .map(function (c) {
            return '<option value="' + c + '">' + escapeHtml(getCategoryName(c)) + "</option>";
          })
          .join("");
      catSel.value = state.category;
    }

    if (scaleSel) {
      scaleSel.innerHTML =
        '<option value="ALL">' + escapeHtml(t("allScales")) + "</option>" +
        '<option value="MEGA">' + escapeHtml(t("scaleMega")) + "</option>" +
        '<option value="LARGE">' + escapeHtml(t("scaleLarge")) + "</option>";
      scaleSel.value = state.scale;
    }

    if (sortSel) {
      sortSel.innerHTML =
        '<option value="soonest">' + escapeHtml(t("sortSoonest")) + "</option>" +
        '<option value="furthest">' + escapeHtml(t("sortFurthest")) + "</option>" +
        '<option value="country">' + escapeHtml(t("sortCountry")) + "</option>" +
        '<option value="category">' + escapeHtml(t("sortCategory")) + "</option>" +
        '<option value="scale">' + escapeHtml(t("sortScale")) + "</option>";
      sortSel.value = state.sort;
    }
  }

  function renderTableHeaders() {
    const thMap = {
      thIndex: "colIndex",
      thTrack: "colTrackSize",
      thCountry: "colCountryAuth",
      thRef: "colRef",
      thCat: "colCategory",
      thBrief: "colProjectBrief",
      thVal: "colValue",
      thDeadline: "colDeadline",
      thContact: "colContact",
      thSource: "colSource",
    };
    Object.keys(thMap).forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.textContent = t(thMap[id]);
    });
  }

  function getActiveStats() {
    let total = 0;
    let open = 0;
    let urgent = 0;
    let mega = 0;
    let expired = 0;

    state.items.forEach(function (item) {
      const isExpired = item.daysLeft !== null && item.daysLeft < 0;
      if (isExpired) expired += 1;
      if (state.hideExpired && isExpired) return;
      total += 1;
      if (item.track === "OPEN_TENDER") open += 1;
      if (item.track === "MEGA_PROJECT") mega += 1;
      if (item.daysLeft !== null && item.daysLeft >= 0 && item.daysLeft <= 14) urgent += 1;
    });

    return { total: total, open: open, urgent: urgent, mega: mega, expired: expired };
  }

  function renderKPIsAndTabs() {
    const stats = getActiveStats();
    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText("kpiTotalVal", stats.total);
    setText("kpiOpenVal", stats.open);
    setText("kpiUrgentVal", stats.urgent);
    setText("kpiMegaVal", stats.mega);
    setText("kpiCoverageVal", "12 × 9");

    const expEl = document.getElementById("expiredBadge");
    if (expEl) {
      expEl.textContent = stats.expired > 0 ? "(" + t("expiredCountNote") + " " + stats.expired + ")" : "";
    }

    const tabs = [
      { id: "all", label: t("tabAll"), count: stats.total },
      { id: "open", label: t("tabOpen"), count: stats.open },
      { id: "urgent", label: t("tabUrgent"), count: stats.urgent },
      { id: "mega", label: t("tabMega"), count: stats.mega },
    ];

    const tabsContainer = document.getElementById("toolbarTabs");
    if (tabsContainer) {
      tabsContainer.innerHTML = tabs
        .map(function (tb) {
          const active = state.tab === tb.id ? " is-active" : "";
          return (
            '<button type="button" class="tab-btn' +
            active +
            '" data-tab="' +
            tb.id +
            '">' +
            escapeHtml(tb.label) +
            '<span class="tab-count">' +
            tb.count +
            "</span></button>"
          );
        })
        .join("");

      tabsContainer.querySelectorAll(".tab-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.tab = btn.dataset.tab;
          if (ANALYTICS) ANALYTICS.track("filter_apply", { type: "tab", value: state.tab, lang: state.lang });
          renderAll();
        });
      });
    }
  }

  function renderCountryStrip() {
    const grid = document.getElementById("countryGrid");
    if (!grid) return;
    grid.classList.toggle("is-collapsed", !state.showCountries);

    const countryCodes = ["SA", "AE", "SG", "HK", "TH", "ID", "KH", "MV", "UZ", "BY", "ET", "DJ"];
    const counts = {};
    countryCodes.forEach(function (c) {
      counts[c] = { open: 0, mega: 0, total: 0 };
    });

    state.items.forEach(function (item) {
      if (state.hideExpired && item.daysLeft !== null && item.daysLeft < 0) return;
      const box = counts[item.country_code];
      if (!box) return;
      box.total += 1;
      if (item.track === "OPEN_TENDER") box.open += 1;
      else box.mega += 1;
    });

    grid.innerHTML = countryCodes
      .map(function (c) {
        const box = counts[c];
        const active = state.country === c ? " is-active" : "";
        return (
          '<button type="button" class="country-chip' +
          active +
          '" data-country="' +
          c +
          '">' +
          '<div class="country-chip__top"><span>' +
          escapeHtml(getCountryName(c)) +
          "</span><span>" +
          box.total +
          "</span></div>" +
          '<div class="country-chip__counts">' +
          '<span class="country-chip__open">' +
          escapeHtml(t("openLabel")) +
          ": " +
          box.open +
          "</span>" +
          "<span>·</span>" +
          "<span>" +
          escapeHtml(t("megaLabel")) +
          ": " +
          box.mega +
          "</span>" +
          "</div></button>"
        );
      })
      .join("");

    grid.querySelectorAll(".country-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const code = chip.dataset.country;
        state.country = state.country === code ? "ALL" : code;
        if (ANALYTICS) ANALYTICS.track("filter_apply", { type: "country_chip", value: state.country, lang: state.lang });
        renderAll();
      });
    });
  }

  function getFilteredAndSorted() {
    const q = state.search.trim().toLowerCase();

    const filtered = state.items.filter(function (item) {
      if (state.hideExpired && item.daysLeft !== null && item.daysLeft < 0) return false;
      if (state.tab === "open" && item.track !== "OPEN_TENDER") return false;
      if (state.tab === "mega" && item.track !== "MEGA_PROJECT") return false;
      if (state.tab === "urgent" && (item.daysLeft === null || item.daysLeft < 0 || item.daysLeft > 14)) return false;
      if (state.country !== "ALL" && item.country_code !== state.country) return false;
      if (state.category !== "ALL" && item.category_code !== state.category) return false;
      if (state.scale !== "ALL" && item.scale !== state.scale) return false;

      if (q) {
        if (!item._searchHaystack.includes(q)) return false;
      }
      return true;
    });

    const countryOrderMap = {
      SA: 1, AE: 2, SG: 3, HK: 4, TH: 5, ID: 6, KH: 7, MV: 8, UZ: 9, BY: 10, ET: 11, DJ: 12,
    };

    filtered.sort(function (a, b) {
      if (state.sort === "soonest") {
        const rank = function (x) {
          if (x.daysLeft !== null && x.daysLeft >= 0) return 0;
          if (x.daysLeft === null && x.track === "OPEN_TENDER") return 1;
          if (x.daysLeft === null) return 2;
          return 3;
        };
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 0 && a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
        if (ra === 3 && a.daysLeft !== b.daysLeft) return b.daysLeft - a.daysLeft;
        return a._order - b._order;
      }

      if (state.sort === "furthest") {
        const rank = function (x) {
          if (x.daysLeft !== null && x.daysLeft >= 0) return 0;
          if (x.daysLeft === null) return 1;
          return 2;
        };
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 0 && a.daysLeft !== b.daysLeft) return b.daysLeft - a.daysLeft;
        return a._order - b._order;
      }

      if (state.sort === "country") {
        const ca = countryOrderMap[a.country_code] || 99;
        const cb = countryOrderMap[b.country_code] || 99;
        if (ca !== cb) return ca - cb;
        return a._order - b._order;
      }

      if (state.sort === "category") {
        if (a.category_code !== b.category_code) return a.category_code.localeCompare(b.category_code);
        return a._order - b._order;
      }

      if (state.sort === "scale") {
        if (a.scale !== b.scale) return a.scale === "MEGA" ? -1 : 1;
        const da = a.daysLeft !== null && a.daysLeft >= 0 ? a.daysLeft : 99999;
        const db = b.daysLeft !== null && b.daysLeft >= 0 ? b.daysLeft : 99999;
        if (da !== db) return da - db;
        return a._order - b._order;
      }

      return a._order - b._order;
    });

    return filtered;
  }

  function renderCountdownBadge(item) {
    const d = item.daysLeft;
    const label = I18N.formatCountdown(d, state.lang);
    let cls = "tag-cd-rolling";
    if (d !== null) {
      if (d < 0) cls = "tag-cd-expired";
      else if (d <= 7) cls = "tag-cd-urgent";
      else if (d <= 21) cls = "tag-cd-soon";
      else cls = "tag-cd-ok";
    }
    const dateLine = item.closing_date
      ? '<div class="deadline-date">' + escapeHtml(item.closing_date) + "</div>"
      : "";
    const tl = (item.timeline && item.timeline[state.lang]) || "";
    const tlHtml =
      tl && tl !== item.closing_date
        ? '<div class="timeline-note">' + escapeHtml(tl) + "</div>"
        : "";
    return dateLine + '<span class="cds-tag ' + cls + '">' + escapeHtml(label) + "</span>" + tlHtml;
  }

  function renderTable() {
    const rows = getFilteredAndSorted();
    const tbody = document.getElementById("tableBody");
    const emptyEl = document.getElementById("emptyState");
    const counterEl = document.getElementById("showingCounter");

    if (counterEl) {
      counterEl.textContent = t("showingText")
        .replace("{shown}", rows.length)
        .replace("{total}", state.items.length);
    }

    if (!tbody) return;

    if (rows.length === 0) {
      tbody.innerHTML = "";
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    const L = state.lang;

    tbody.innerHTML = rows
      .map(function (item, idx) {
        const title = (item.title && item.title[L]) || "";
        const summary = (item.summary && item.summary[L]) || "";
        const authority = (item.authority && item.authority[L]) || "";
        const value = (item.value && item.value[L]) || "";
        const contact = (item.contact && item.contact[L]) || "";
        const trackTag =
          item.track === "OPEN_TENDER"
            ? '<span class="cds-tag tag-open">' + escapeHtml(t("trackOpenTag")) + "</span>"
            : '<span class="cds-tag tag-mega-track">' + escapeHtml(t("trackMegaTag")) + "</span>";
        const scaleCls = item.scale === "MEGA" ? "tag-scale-mega" : "tag-scale-large";

        return (
          "<tr>" +
          '<td class="cell-num">' +
          String(idx + 1).padStart(3, "0") +
          "</td>" +
          '<td data-label="' +
          escapeHtml(t("colTrackSize")) +
          '">' +
          trackTag +
          '<br><span class="cds-tag ' +
          scaleCls +
          '">' +
          escapeHtml(item.scale) +
          "</span></td>" +
          '<td data-label="' +
          escapeHtml(t("colCountryAuth")) +
          '"><div class="country-name-line">' +
          escapeHtml(getCountryName(item.country_code)) +
          '</div><div class="authority-line">' +
          escapeHtml(authority) +
          "</div></td>" +
          '<td data-label="' +
          escapeHtml(t("colRef")) +
          '"><button type="button" class="ref-pill" data-copy-ref="' +
          escapeHtml(item.ref) +
          '" data-id="' +
          escapeHtml(item.id) +
          '" title="' +
          escapeHtml(t("copyRefTitle")) +
          '">' +
          escapeHtml(item.ref) +
          "</button></td>" +
          '<td data-label="' +
          escapeHtml(t("colCategory")) +
          '"><span class="cds-tag cds-tag--wrap tag-cat">' +
          escapeHtml(getCategoryName(item.category_code)) +
          "</span></td>" +
          '<td data-label="' +
          escapeHtml(t("colProjectBrief")) +
          '"><div class="proj-title">' +
          escapeHtml(title) +
          '</div><div class="proj-summary">' +
          escapeHtml(summary) +
          "</div></td>" +
          '<td data-label="' +
          escapeHtml(t("colValue")) +
          '">' +
          escapeHtml(value) +
          "</td>" +
          '<td data-label="' +
          escapeHtml(t("colDeadline")) +
          '">' +
          renderCountdownBadge(item) +
          "</td>" +
          '<td data-label="' +
          escapeHtml(t("colContact")) +
          '">' +
          escapeHtml(contact) +
          "</td>" +
          '<td data-label="' +
          escapeHtml(t("colSource")) +
          '"><a class="cds-btn cds-btn--ghost cds-btn--sm source-link" href="' +
          escapeHtml(item.url) +
          '" target="_blank" rel="noopener noreferrer" data-id="' +
          escapeHtml(item.id) +
          '" data-ref="' +
          escapeHtml(item.ref) +
          '" data-country="' +
          escapeHtml(item.country_code) +
          '" data-track="' +
          escapeHtml(item.track) +
          '">' +
          escapeHtml(t("sourceBtn")) +
          "</a></td>" +
          "</tr>"
        );
      })
      .join("");

    if (ANALYTICS && state.search.trim()) {
      ANALYTICS.trackSearch(state.search, state.lang, rows.length);
    }
  }

  function renderAll() {
    applyStaticLabels();
    renderKPIsAndTabs();
    renderCountryStrip();
    renderTable();
  }

  function exportFilteredCSV() {
    const rows = getFilteredAndSorted();
    const L = state.lang;
    const headers = [
      "#",
      t("colTrackSize"),
      t("filterScaleLabel"),
      t("filterCountryLabel"),
      t("colCountryAuth"),
      t("colRef"),
      t("colCategory"),
      t("colProjectBrief"),
      t("colValue"),
      t("colDeadline"),
      "Countdown",
      t("colContact"),
      t("colSource"),
    ];

    const escCsv = function (v) {
      const s = String(v == null ? "" : v);
      return '"' + s.replace(/"/g, '""') + '"';
    };

    const lines = [headers.map(escCsv).join(",")];
    rows.forEach(function (item, idx) {
      const cd = I18N.formatCountdown(item.daysLeft, L);
      lines.push(
        [
          idx + 1,
          item.track === "OPEN_TENDER" ? t("trackOpenTag") : t("trackMegaTag"),
          item.scale,
          getCountryName(item.country_code),
          (item.authority && item.authority[L]) || "",
          item.ref,
          getCategoryName(item.category_code),
          ((item.title && item.title[L]) || "") + " — " + ((item.summary && item.summary[L]) || ""),
          (item.value && item.value[L]) || "",
          item.closing_date || ((item.timeline && item.timeline[L]) || ""),
          cd,
          (item.contact && item.contact[L]) || "",
          item.url,
        ]
          .map(escCsv)
          .join(",")
      );
    });

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = "global-projects-radar-" + L + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (ANALYTICS) ANALYTICS.track("export_csv", { lang: L, rows: rows.length });
    showToast(t("toastCsvDone"));
  }

  function copyShareLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", state.lang);
    if (state.country !== "ALL") url.searchParams.set("country", state.country);
    else url.searchParams.delete("country");
    if (state.category !== "ALL") url.searchParams.set("cat", state.category);
    else url.searchParams.delete("cat");
    if (state.tab !== "all") url.searchParams.set("track", state.tab);
    else url.searchParams.delete("track");
    if (state.scale !== "ALL") url.searchParams.set("scale", state.scale);
    else url.searchParams.delete("scale");
    if (state.sort !== "soonest") url.searchParams.set("sort", state.sort);
    else url.searchParams.delete("sort");
    if (state.search.trim()) url.searchParams.set("q", state.search.trim());
    else url.searchParams.delete("q");
    if (!state.hideExpired) url.searchParams.set("expired", "show");
    else url.searchParams.delete("expired");

    const finalUrl = url.toString();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(finalUrl).catch(function () {});
    }
    if (ANALYTICS) ANALYTICS.track("share_link", { lang: state.lang, country: state.country, tab: state.tab });
    showToast(t("toastShareCopied"));
  }

  function resetAllFilters() {
    state.tab = "all";
    state.search = "";
    state.country = "ALL";
    state.category = "ALL";
    state.scale = "ALL";
    state.sort = "soonest";
    state.hideExpired = true;
    renderAll();
  }

  function bindEvents() {
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLanguage(btn.dataset.lang, true);
      });
    });

    const toggleCountriesBtn = document.getElementById("toggleCountriesBtn");
    if (toggleCountriesBtn) {
      toggleCountriesBtn.addEventListener("click", function () {
        state.showCountries = !state.showCountries;
        renderAll();
      });
    }

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        state.search = e.target.value;
        renderTable();
      });
    }

    const countrySel = document.getElementById("countrySelect");
    if (countrySel) {
      countrySel.addEventListener("change", function (e) {
        state.country = e.target.value;
        if (ANALYTICS) ANALYTICS.track("filter_apply", { type: "country", value: state.country, lang: state.lang });
        renderAll();
      });
    }

    const catSel = document.getElementById("categorySelect");
    if (catSel) {
      catSel.addEventListener("change", function (e) {
        state.category = e.target.value;
        if (ANALYTICS) ANALYTICS.track("filter_apply", { type: "category", value: state.category, lang: state.lang });
        renderAll();
      });
    }

    const scaleSel = document.getElementById("scaleSelect");
    if (scaleSel) {
      scaleSel.addEventListener("change", function (e) {
        state.scale = e.target.value;
        if (ANALYTICS) ANALYTICS.track("filter_apply", { type: "scale", value: state.scale, lang: state.lang });
        renderAll();
      });
    }

    const sortSel = document.getElementById("sortSelect");
    if (sortSel) {
      sortSel.addEventListener("change", function (e) {
        state.sort = e.target.value;
        if (ANALYTICS) ANALYTICS.track("sort_change", { value: state.sort, lang: state.lang });
        renderTable();
      });
    }

    const hideExpiredCb = document.getElementById("hideExpiredCheckbox");
    if (hideExpiredCb) {
      hideExpiredCb.addEventListener("change", function (e) {
        state.hideExpired = Boolean(e.target.checked);
        renderAll();
      });
    }

    const resetBtn = document.getElementById("resetBtn");
    if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);

    const exportBtn = document.getElementById("exportCsvBtn");
    if (exportBtn) exportBtn.addEventListener("click", exportFilteredCSV);

    const shareBtn = document.getElementById("shareLinkBtn");
    if (shareBtn) shareBtn.addEventListener("click", copyShareLink);

    // Quick KPI Shortcuts
    const kpiUrgent = document.getElementById("kpiUrgentTile");
    if (kpiUrgent) {
      kpiUrgent.addEventListener("click", function () {
        state.tab = "urgent";
        state.sort = "soonest";
        renderAll();
      });
    }
    const kpiOpen = document.getElementById("kpiOpenTile");
    if (kpiOpen) {
      kpiOpen.addEventListener("click", function () {
        state.tab = "open";
        state.sort = "soonest";
        renderAll();
      });
    }
    const kpiMega = document.getElementById("kpiMegaTile");
    if (kpiMega) {
      kpiMega.addEventListener("click", function () {
        state.tab = "mega";
        renderAll();
      });
    }

    // Delegated table click handlers (ref copy + source click tracking)
    const tbody = document.getElementById("tableBody");
    if (tbody) {
      tbody.addEventListener("click", function (e) {
        const refBtn = e.target.closest("[data-copy-ref]");
        if (refBtn) {
          const refVal = refBtn.getAttribute("data-copy-ref");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(refVal).catch(function () {});
          }
          if (ANALYTICS) ANALYTICS.track("copy_ref", { ref: refVal, lang: state.lang });
          showToast(t("toastRefCopied") + " " + refVal);
          return;
        }

        const srcLink = e.target.closest("a.source-link");
        if (srcLink && ANALYTICS) {
          ANALYTICS.track("source_click", {
            id: srcLink.dataset.id,
            ref: srcLink.dataset.ref,
            country: srcLink.dataset.country,
            track: srcLink.dataset.track,
            lang: state.lang,
          });
        }
      });
    }
  }

  async function boot() {
    readInitialParams();
    bindEvents();

    try {
      const [metaRes, projRes] = await Promise.all([
        fetch("./data/meta.json?v=20261214a", { cache: "no-store" }),
        fetch("./data/projects.json?v=20261214a", { cache: "no-store" }),
      ]);
      if (!metaRes.ok || !projRes.ok) {
        throw new Error("Failed to load project datasets");
      }
      state.meta = await metaRes.json();
      const rawItems = await projRes.json();

      state.items = rawItems.map(function (item, i) {
        const daysLeft = computeDaysLeft(item.closing_date);
        const parts = [
          item.id,
          item.ref,
          item.country_code,
          item.category_code,
          item.scale,
          item.title && item.title.ar,
          item.title && item.title.zh,
          item.title && item.title.en,
          item.summary && item.summary.ar,
          item.summary && item.summary.zh,
          item.summary && item.summary.en,
          item.authority && item.authority.ar,
          item.authority && item.authority.zh,
          item.authority && item.authority.en,
          item.value && item.value.ar,
          item.value && item.value.zh,
          item.value && item.value.en,
          item.contact && item.contact.ar,
          item.contact && item.contact.zh,
          item.contact && item.contact.en,
          I18N.DICT.ar.countryNames[item.country_code],
          I18N.DICT.zh.countryNames[item.country_code],
          I18N.DICT.en.countryNames[item.country_code],
          I18N.DICT.ar.categoryNames[item.category_code],
          I18N.DICT.zh.categoryNames[item.category_code],
          I18N.DICT.en.categoryNames[item.category_code],
        ];
        return Object.assign({}, item, {
          daysLeft: daysLeft,
          _order: i,
          _searchHaystack: parts.filter(Boolean).join(" ").toLowerCase(),
        });
      });

      setLanguage(state.lang, false);
    } catch (err) {
      const tbody = document.getElementById("tableBody");
      if (tbody) {
        tbody.innerHTML =
          '<tr><td colspan="10" style="padding:24px;text-align:center;color:#da1e28;font-weight:700;">' +
          escapeHtml(err.message || "Error loading dataset") +
          "</td></tr>";
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
