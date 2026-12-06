(function () {
  var SUPPORTED = ["en", "vi", "zh-Hant", "zh-Hans"];
  var LANG_STORAGE_KEY = "magpiebridge_docs_lang";
  var THEME_STORAGE_KEY = "magpiebridge_docs_theme";
  var ATTR_STORAGE_KEY = "magpiebridge_docs_attribution";
  var DEFAULT_PROVIDER_TOKEN = "PENDING_EXEC_PT";
  var DEFAULT_CAMPAIGN_TOKEN = "web_docs";

  var UI_COPY = {
    en: {
      navHome: "MagpieBridge",
      navPrivacy: "Privacy Policy",
      navSupport: "Support & FAQ",
      footerBrand: "\u00a9 2026 MagpieBridge: Almanac & BaZi",
      footerTag: "iPhone & iPad",
      themeToDark: "Dark Fog",
      themeToLight: "Daylight Fog"
    },
    vi: {
      navHome: "MagpieBridge",
      navPrivacy: "Chính Sách Bảo Mật",
      navSupport: "Hỗ Trợ & Hỏi Đáp",
      footerBrand: "\u00a9 2026 MagpieBridge: Lịch & Bản Mệnh",
      footerTag: "iPhone & iPad",
      themeToDark: "Sương Đêm",
      themeToLight: "Sương Sáng"
    },
    "zh-Hant": {
      navHome: "鵲橋：通勝八字與羅盤風水",
      navPrivacy: "隱私權政策",
      navSupport: "支援與常見問題",
      footerBrand: "\u00a9 2026 鵲橋：通勝八字與羅盤風水",
      footerTag: "iPhone 與 iPad",
      themeToDark: "夜霧深色",
      themeToLight: "晨霧淺色"
    },
    "zh-Hans": {
      navHome: "鹊桥：通胜八字与罗盘风水",
      navPrivacy: "隐私政策",
      navSupport: "支持与常见问题",
      footerBrand: "\u00a9 2026 鹊桥：通胜八字与罗盘风水",
      footerTag: "iPhone 与 iPad",
      themeToDark: "夜雾深色",
      themeToLight: "晨雾浅色"
    }
  };

  var currentLang = "en";

  function readStorage(key) {
    try {
      var val = window.localStorage.getItem(key);
      if (val) return val;
    } catch (_) {}
    try {
      return window.sessionStorage.getItem(key);
    } catch (_) {}
    return null;
  }

  function writeStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (_) {}
    try {
      window.sessionStorage.setItem(key, val);
    } catch (_) {}
  }

  function resolveInitialLang() {
    var params = new URLSearchParams(window.location.search);
    var q = params.get("lang");
    if (q && SUPPORTED.indexOf(q) !== -1) return q;

    var saved = readStorage(LANG_STORAGE_KEY);
    if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;

    var nav = (navigator.language || "en").toLowerCase();
    if (nav.indexOf("vi") === 0) return "vi";
    if (nav.indexOf("zh-tw") !== -1 || nav.indexOf("zh-hk") !== -1 || nav.indexOf("zh-hant") !== -1) return "zh-Hant";
    if (nav.indexOf("zh") === 0) return "zh-Hans";
    return "en";
  }

  function effectiveTheme() {
    var explicit = document.documentElement.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") return explicit;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function updateThemeButton() {
    var btn = document.querySelector("[data-toggle-theme]");
    if (!btn) return;
    var copy = UI_COPY[currentLang] || UI_COPY.en;
    var theme = effectiveTheme();
    btn.textContent = theme === "dark" ? "\u2600\ufe0e " + copy.themeToLight : "\u263e " + copy.themeToDark;
    btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  }

  function applyTheme(theme) {
    if (theme === "dark" || theme === "light") {
      document.documentElement.setAttribute("data-theme", theme);
      writeStorage(THEME_STORAGE_KEY, theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    updateThemeButton();
  }

  function resolveInitialTheme() {
    var saved = readStorage(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return null;
  }

  function syncUrlLang(lang) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  function applyLang(lang, updateUrl) {
    if (SUPPORTED.indexOf(lang) === -1) lang = "en";
    currentLang = lang;
    document.documentElement.lang = lang;
    writeStorage(LANG_STORAGE_KEY, lang);

    if (updateUrl) {
      syncUrlLang(lang);
    }

    var sections = document.querySelectorAll("[data-lang-section]");
    for (var i = 0; i < sections.length; i++) {
      var el = sections[i];
      if (el.getAttribute("data-lang-section") === lang) {
        el.classList.add("is-active");
      } else {
        el.classList.remove("is-active");
      }
    }

    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var j = 0; j < buttons.length; j++) {
      var btn = buttons[j];
      var active = btn.getAttribute("data-set-lang") === lang;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }

    var copy = UI_COPY[lang] || UI_COPY.en;

    var chromeNodes = document.querySelectorAll("[data-i18n-chrome]");
    for (var c = 0; c < chromeNodes.length; c++) {
      var node = chromeNodes[c];
      var key = node.getAttribute("data-i18n-chrome");
      if (copy[key]) node.textContent = copy[key];
    }

    var titleHolder = document.body;
    if (titleHolder) {
      var titleKey = "data-title-" + lang.toLowerCase();
      var localizedTitle = titleHolder.getAttribute(titleKey);
      if (localizedTitle) document.title = localizedTitle;
    }

    var navLinks = document.querySelectorAll("[data-preserve-lang]");
    var attr = resolveAttribution();
    for (var k = 0; k < navLinks.length; k++) {
      var link = navLinks[k];
      var base = link.getAttribute("data-base-href") || link.getAttribute("href");
      if (!link.getAttribute("data-base-href")) {
        link.setAttribute("data-base-href", base);
      }
      var nextParams = new URLSearchParams();
      nextParams.set("lang", lang);
      if (attr.pt && attr.pt !== DEFAULT_PROVIDER_TOKEN) {
        nextParams.set("pt", attr.pt);
      }
      if (attr.ct && attr.ct !== DEFAULT_CAMPAIGN_TOKEN) {
        nextParams.set("ct", attr.ct);
      }
      if (attr.utmSource) nextParams.set("utm_source", attr.utmSource);
      if (attr.utmCampaign) nextParams.set("utm_campaign", attr.utmCampaign);
      link.setAttribute("href", base + "?" + nextParams.toString());
    }

    applyAppStoreAttribution(attr);
    updateThemeButton();
  }

  function sanitizeCampaignToken(raw) {
    if (!raw) return "";
    return String(raw).trim().replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  }

  function resolveAttribution() {
    var params = new URLSearchParams(window.location.search);
    var pt = sanitizeCampaignToken(params.get("pt"));
    var ct = sanitizeCampaignToken(params.get("ct"));
    var utmSource = sanitizeCampaignToken(params.get("utm_source"));
    var utmCampaign = sanitizeCampaignToken(params.get("utm_campaign"));

    if (!ct && (utmSource || utmCampaign)) {
      ct = [utmSource, utmCampaign].filter(Boolean).join("_").slice(0, 40);
    }

    var savedRaw = readStorage(ATTR_STORAGE_KEY);
    if (savedRaw) {
      try {
        var saved = JSON.parse(savedRaw);
        if (!pt && saved.pt) pt = sanitizeCampaignToken(saved.pt);
        if (!ct && saved.ct) ct = sanitizeCampaignToken(saved.ct);
        if (!utmSource && saved.utmSource) utmSource = sanitizeCampaignToken(saved.utmSource);
        if (!utmCampaign && saved.utmCampaign) utmCampaign = sanitizeCampaignToken(saved.utmCampaign);
      } catch (_) {}
    }

    var resolved = {
      pt: pt || DEFAULT_PROVIDER_TOKEN,
      ct: ct || DEFAULT_CAMPAIGN_TOKEN,
      utmSource: utmSource,
      utmCampaign: utmCampaign
    };
    if (pt || ct || utmSource || utmCampaign) {
      writeStorage(ATTR_STORAGE_KEY, JSON.stringify(resolved));
    }
    return resolved;
  }

  function buildAppStoreUrl(ascId, attr) {
    var cleanId = ascId || "6842860522";
    var q = new URLSearchParams();
    q.set("pt", attr.pt || DEFAULT_PROVIDER_TOKEN);
    q.set("ct", attr.ct || DEFAULT_CAMPAIGN_TOKEN);
    q.set("mt", "8");
    return "https://apps.apple.com/app/id" + encodeURIComponent(cleanId) + "?" + q.toString();
  }

  function applyAppStoreAttribution(attr) {
    var isStoreLive = DEFAULT_PROVIDER_TOKEN !== "PENDING_EXEC_PT";
    var ctaLinks = document.querySelectorAll("[data-appstore-link]");
    var previewUrl = buildAppStoreUrl("6842860522", attr);
    for (var i = 0; i < ctaLinks.length; i++) {
      var cta = ctaLinks[i];
      var ascId = cta.getAttribute("data-asc-id") || "6842860522";
      var fullUrl = buildAppStoreUrl(ascId, attr);
      cta.setAttribute("data-attributed-url", fullUrl);
      // Stage 0A (Pre-Launch): keep #store-pending-exec until v1.0 is Ready for Sale
      // and DEFAULT_PROVIDER_TOKEN is replaced with the live ASC Provider Token (Stage 0B).
      if (isStoreLive && /^\d+$/.test(ascId)) {
        cta.setAttribute("href", fullUrl);
        cta.setAttribute("rel", "noopener noreferrer");
      }
      previewUrl = fullUrl;
    }

    var previews = document.querySelectorAll("[data-appstore-preview]");
    for (var j = 0; j < previews.length; j++) {
      previews[j].textContent = previewUrl;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var savedTheme = resolveInitialTheme();
    if (savedTheme) applyTheme(savedTheme);

    var langButtons = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < langButtons.length; i++) {
      langButtons[i].addEventListener("click", function () {
        applyLang(this.getAttribute("data-set-lang"), true);
      });
    }

    var themeBtn = document.querySelector("[data-toggle-theme]");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        applyTheme(effectiveTheme() === "dark" ? "light" : "dark");
      });
    }

    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) {
        mq.addEventListener("change", updateThemeButton);
      }
    }

    applyLang(resolveInitialLang(), false);
  });
})();
