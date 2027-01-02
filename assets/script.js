(function () {
  "use strict";

  // Captura imediatamente a tag <script> onde este arquivo foi chamado
  const CURRENT_SCRIPT = document.currentScript ||
    document.querySelector('script[src*="Luis0s1"][src*="script.js"], script[src*="script.js"]');

  const DEFAULT_PAGES_BASE = "https://luis0s1.github.io/Luis0s1/";
  const DEFAULT_RAW_BASE = "https://raw.githubusercontent.com/Luis0s1/Luis0s1/main/";

  const DATA_CACHE_KEY = "luis0s1_eco_data";
  const META_CACHE_KEY = "luis0s1_eco_meta";
  const CSS_CACHE_KEY = "luis0s1_eco_css";
  const AVATAR_CACHE_KEY = "luis0s1_eco_avatar";
  const LOGO_CACHE_PREFIX = "luis0s1_eco_logo_";
  const CACHE_URL_SUFFIX = "_url";

  const CSS_FALLBACK_FILES = [
    "style.css",
    "css/style.css",
    "css/move.css",
    "css/movimentacao.css",
    "css/animations.css"
  ];

  const SIMPLE_AVATAR_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" rx="32" fill="#525252"/>' +
    '<circle cx="32" cy="24" r="10" fill="#e5e5e5"/>' +
    '<path d="M16 52c2-11 30-11 32 0" fill="#e5e5e5"/>' +
    '</svg>'
  );

  const SIMPLE_LOGO_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    '<rect x="4" y="4" width="24" height="24" rx="6" fill="#525252"/>' +
    '<circle cx="16" cy="16" r="5" fill="#e5e5e5"/>' +
    '</svg>'
  );

  const I18N = {
    en: { repo: "Repository", site: "Site", profile: "GitHub", close: "Close", offline: "No internet connection", error: "Error loading ecosystem data" },
    pt: { repo: "Repositório", site: "Site", profile: "GitHub", close: "Fechar", offline: "Sem conexão com a internet", error: "Erro ao carregar os dados do ecossistema" },
    es: { repo: "Repositorio", site: "Sitio", profile: "GitHub", close: "Cerrar", offline: "Sin conexión a internet", error: "Error al cargar los datos del ecosistema" }
  };

  let currentData = null;
  let currentStatus = "idle";
  let savedScrollY = 0;
  let runtimeOverrides = {};

  function normalizeBaseUrl(url, fallback) {
    const raw = String(url || fallback || "").trim();
    if (!raw) return fallback;
    return raw.endsWith("/") ? raw : raw + "/";
  }

  function safeUrl(url, allowHash) {
    const val = String(url || "").trim();
    if (!val) return allowHash ? "#" : "";
    if (allowHash && val === "#") return "#";
    if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:image\/)/i.test(val)) return val;
    return allowHash ? "#" : "";
  }

  function parseBool(val) {
    if (val === true) return true;
    if (val === false || val === null || val === undefined) return false;
    const s = String(val).trim().toLowerCase();
    return s === "" || s === "true" || s === "1" || s === "yes" || s === "sim";
  }

  function parseCsvList(val) {
    if (Array.isArray(val)) return val.map(function (v) { return String(v).trim().toLowerCase(); }).filter(Boolean);
    if (!val) return [];
    return String(val).split(",").map(function (v) { return v.trim().toLowerCase(); }).filter(Boolean);
  }

  function ensureProjectOverride(map, id) {
    const key = String(id || "").trim().toLowerCase();
    if (!key) return null;
    if (!map[key]) map[key] = {};
    return map[key];
  }

  function mergeObject(target, source) {
    if (!target || !source || typeof source !== "object") return;
    Object.keys(source).forEach(function (k) {
      if (source[k] !== undefined && source[k] !== null && source[k] !== "") {
        target[k] = source[k];
      }
    });
  }

  // Lê configuração direta da tag <script> (data-eco-*, query params ?..., data-eco-tags) e window.ECO_CONFIG
  function readTagConfig() {
    const cfg = {
      baseUrl: DEFAULT_PAGES_BASE,
      rawBaseUrl: DEFAULT_RAW_BASE,
      jsonUrl: "",
      cssUrls: [],
      noCss: false,
      noCache: false,
      autoOpen: false,
      lang: "",
      theme: "",
      author: "",
      subtitle: "",
      avatar: "",
      profileUrl: "",
      repoLabel: "",
      siteLabel: "",
      profileLabel: "",
      closeLabel: "",
      mobileOffset: 50,
      colors: {},
      hide: [],
      only: [],
      order: [],
      projects: {}
    };

    const reservedGlobal = {
      base: 1, baseurl: 1, rawbase: 1, rawbaseurl: 1, json: 1, jsonurl: 1,
      css: 1, cssurls: 1, nocss: 1, nocache: 1, autoopen: 1, lang: 1,
      theme: 1, author: 1, subtitle: 1, avatar: 1, profileurl: 1,
      repolabel: 1, sitelabel: 1, profilelabel: 1, closelabel: 1,
      mobileoffset: 1, colors: 1, bg: 1, surface: 1, text: 1,
      primary: 1, secondary: 1, hide: 1, only: 1, order: 1,
      rename: 1, projects: 1, tags: 1
    };

    const projPatterns = [
      { prefix: "logo-url-", field: "logoUrl" },
      { prefix: "repo-label-", field: "repoLabel" },
      { prefix: "site-label-", field: "siteLabel" },
      { prefix: "logo2-", field: "logo2" },
      { prefix: "logo3-", field: "logo3" },
      { prefix: "logo-", field: "logo" },
      { prefix: "name-", field: "name" },
      { prefix: "site-", field: "siteUrl" },
      { prefix: "repo-", field: "repoUrl" },
      { prefix: "hide-", field: "hide" }
    ];

    function applyParam(rawKey, val) {
      const k = String(rawKey || "").toLowerCase();
      const norm = k.replace(/-/g, "");
      if (norm === "base" || norm === "baseurl") cfg.baseUrl = normalizeBaseUrl(val, cfg.baseUrl);
      else if (norm === "rawbase" || norm === "rawbaseurl") cfg.rawBaseUrl = normalizeBaseUrl(val, cfg.rawBaseUrl);
      else if (norm === "json" || norm === "jsonurl") cfg.jsonUrl = String(val).trim();
      else if (norm === "css" || norm === "cssurls") {
        (Array.isArray(val) ? val : String(val).split(",")).forEach(function (u) {
          const clean = String(u || "").trim();
          if (clean) cfg.cssUrls.push(clean);
        });
      } else if (norm === "nocss") cfg.noCss = parseBool(val);
      else if (norm === "nocache") cfg.noCache = parseBool(val);
      else if (norm === "autoopen") cfg.autoOpen = parseBool(val);
      else if (norm === "lang") cfg.lang = String(val).toLowerCase().slice(0, 2);
      else if (norm === "theme") cfg.theme = String(val).toLowerCase();
      else if (norm === "author") cfg.author = String(val);
      else if (norm === "subtitle") cfg.subtitle = String(val);
      else if (norm === "avatar") cfg.avatar = String(val);
      else if (norm === "profileurl") cfg.profileUrl = String(val);
      else if (norm === "repolabel") cfg.repoLabel = val;
      else if (norm === "sitelabel") cfg.siteLabel = val;
      else if (norm === "profilelabel") cfg.profileLabel = val;
      else if (norm === "closelabel") cfg.closeLabel = val;
      else if (norm === "mobileoffset" && !isNaN(Number(val))) cfg.mobileOffset = Math.max(0, Math.min(100, Number(val)));
      else if (norm === "bg" || norm === "surface" || norm === "text" || norm === "primary" || norm === "secondary") cfg.colors[norm] = String(val);
      else if (norm === "colors" && val && typeof val === "object") mergeObject(cfg.colors, val);
      else if (norm === "hide") cfg.hide = cfg.hide.concat(parseCsvList(val));
      else if (norm === "only") cfg.only = parseCsvList(val);
      else if (norm === "order") cfg.order = parseCsvList(val);
      else if (norm === "rename") {
        if (typeof val === "string") {
          val.split(",").forEach(function (pair) {
            const idx = pair.indexOf(":");
            if (idx > 0) {
              const entry = ensureProjectOverride(cfg.projects, pair.slice(0, idx));
              if (entry && pair.slice(idx + 1).trim()) entry.name = pair.slice(idx + 1).trim();
            }
          });
        } else if (val && typeof val === "object") {
          Object.keys(val).forEach(function (pId) {
            const entry = ensureProjectOverride(cfg.projects, pId);
            if (entry && val[pId]) entry.name = String(val[pId]);
          });
        }
      } else if (norm === "projects" && val && typeof val === "object") {
        Object.keys(val).forEach(function (pId) {
          mergeObject(ensureProjectOverride(cfg.projects, pId), val[pId]);
        });
      } else if (norm === "tags") {
        try { applyJsonTags(typeof val === "string" ? JSON.parse(val) : val); } catch (e) {}
      } else {
        for (let i = 0; i < projPatterns.length; i += 1) {
          const pat = projPatterns[i];
          if (k.indexOf(pat.prefix) === 0) {
            const entry = ensureProjectOverride(cfg.projects, k.slice(pat.prefix.length));
            if (entry) entry[pat.field] = pat.field === "hide" ? parseBool(val) : val;
            return;
          }
        }
      }
    }

    function applyJsonTags(obj) {
      if (!obj || typeof obj !== "object") return;
      Object.keys(obj).forEach(function (key) {
        const norm = key.toLowerCase().replace(/-/g, "");
        if (reservedGlobal[norm]) {
          applyParam(key, obj[key]);
        } else if (obj[key] && typeof obj[key] === "object" && !Array.isArray(obj[key])) {
          // Atalho: { "playhub": { "name": "Novo", "logo": "https://..." } }
          mergeObject(ensureProjectOverride(cfg.projects, key), obj[key]);
        }
      });
    }

    // 1) Query params na URL do script (ex: script.js?lang=pt&hide=muxora&name-xadra=Xadra%20Pro)
    if (CURRENT_SCRIPT && CURRENT_SCRIPT.src) {
      try {
        new URL(CURRENT_SCRIPT.src, window.location.href).searchParams.forEach(function (val, key) {
          applyParam(key, val);
        });
      } catch (e) {}
    }

    // 2) Atributos data-eco-* na tag <script>
    if (CURRENT_SCRIPT && CURRENT_SCRIPT.attributes) {
      for (let i = 0; i < CURRENT_SCRIPT.attributes.length; i += 1) {
        const attr = CURRENT_SCRIPT.attributes[i];
        const lower = attr.name.toLowerCase();
        if (lower.indexOf("data-eco-") === 0) {
          applyParam(lower.slice("data-eco-".length), attr.value);
        }
      }
    }

    // 3) Configuração global opcional e alterações em tempo real
    if (window.ECO_CONFIG && typeof window.ECO_CONFIG === "object") applyJsonTags(window.ECO_CONFIG);
    if (runtimeOverrides && typeof runtimeOverrides === "object") applyJsonTags(runtimeOverrides);

    return cfg;
  }

  let ACTIVE_CONFIG = readTagConfig();

  function getEcosystemSources() {
    const pages = ACTIVE_CONFIG.baseUrl;
    const raw = ACTIVE_CONFIG.rawBaseUrl;
    const sources = [];
    if (ACTIVE_CONFIG.jsonUrl) sources.push(ACTIVE_CONFIG.jsonUrl);
    // 1ª Principal: GitHub Pages
    sources.push(pages + "assets/ecosystem.json");
    sources.push(pages + "ecosystem.json");
    // 2ª Secundária: Raw GitHub
    sources.push(raw + "assets/ecosystem.json");
    sources.push(raw + "ecosystem.json");
    // 3ª Terceira: Local
    sources.push("./assets/ecosystem.json");
    sources.push("../assets/ecosystem.json");
    sources.push("/assets/ecosystem.json");
    sources.push("./ecosystem.json");
    sources.push("../ecosystem.json");
    sources.push("/ecosystem.json");
    return sources;
  }

  // Carrega CSS automaticamente: 1º Pages (index.html ou style.css/css/*) -> 2º Raw (inline) -> 3º cache localStorage
  async function autoLoadRemoteStyles() {
    if (ACTIVE_CONFIG.noCss) return;
    const loaded = new Set();
    let fallbackStarted = false;

    function hasStylesheet(href) {
      return Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .some(function (el) { return el.href === href; });
    }

    function injectInlineCss(cssText) {
      if (!cssText || !cssText.trim()) return;
      let styleEl = document.getElementById("eco-inline-style");
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = "eco-inline-style";
        styleEl.setAttribute("data-eco-style", "true");
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = cssText;
    }

    async function loadCssTextFallback() {
      if (fallbackStarted) return false;
      fallbackStarted = true;
      const urls = [ACTIVE_CONFIG.baseUrl + "assets/style.css", ACTIVE_CONFIG.baseUrl + "style.css", ACTIVE_CONFIG.rawBaseUrl + "assets/style.css", ACTIVE_CONFIG.rawBaseUrl + "style.css", "./assets/style.css", "./style.css"];
      if (navigator.onLine) {
        for (let i = 0; i < urls.length; i += 1) {
          try {
            const res = await fetch(urls[i], { cache: "no-store" });
            if (res.ok) {
              const cssText = await res.text();
              if (cssText && cssText.trim()) {
                if (!ACTIVE_CONFIG.noCache) {
                  try { localStorage.setItem(CSS_CACHE_KEY, cssText); } catch (e) {}
                }
                injectInlineCss(cssText);
                return true;
              }
            }
          } catch (e) {}
        }
      }
      if (!ACTIVE_CONFIG.noCache) {
        try {
          const cachedCss = localStorage.getItem(CSS_CACHE_KEY);
          if (cachedCss) {
            injectInlineCss(cachedCss);
            return true;
          }
        } catch (e) {}
      }
      return false;
    }

    function injectCssLink(href, watchFallback) {
      if (!href || loaded.has(href) || hasStylesheet(href)) return;
      loaded.add(href);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.setAttribute("data-eco-style", "true");
      if (watchFallback) link.addEventListener("error", loadCssTextFallback);
      document.head.appendChild(link);
    }

    if (ACTIVE_CONFIG.cssUrls && ACTIVE_CONFIG.cssUrls.length > 0) {
      ACTIVE_CONFIG.cssUrls.forEach(function (u) {
        try { injectCssLink(new URL(u, window.location.href).href, false); } catch (e) {}
      });
    }

    let foundAny = false;
    if (navigator.onLine) {
      try {
        const res = await fetch(ACTIVE_CONFIG.baseUrl + "index.html", { cache: "no-store" });
        if (res.ok) {
          const doc = new DOMParser().parseFromString(await res.text(), "text/html");
          doc.querySelectorAll('link[rel="stylesheet"]').forEach(function (el) {
            const rawHref = el.getAttribute("href");
            if (rawHref) {
              injectCssLink(new URL(rawHref, ACTIVE_CONFIG.baseUrl).href, true);
              foundAny = true;
            }
          });
        }
      } catch (e) {}
    }

    if (foundAny) return;

    if (navigator.onLine) {
      for (let i = 0; i < CSS_FALLBACK_FILES.length; i += 1) {
        const url = new URL(CSS_FALLBACK_FILES[i], ACTIVE_CONFIG.baseUrl).href;
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (res.ok) {
            injectCssLink(url, CSS_FALLBACK_FILES[i] === "style.css");
            foundAny = true;
            if (CSS_FALLBACK_FILES[i] === "style.css" && !ACTIVE_CONFIG.noCache) {
              const cssText = await res.text();
              if (cssText) {
                try { localStorage.setItem(CSS_CACHE_KEY, cssText); } catch (e) {}
              }
            }
          }
        } catch (e) {}
      }
    }

    if (!foundAny) await loadCssTextFallback();
  }

  function resolveLang() {
    if (ACTIVE_CONFIG.lang && I18N[ACTIVE_CONFIG.lang]) return ACTIVE_CONFIG.lang;
    const siteLang = (document.documentElement.lang || "").toLowerCase().slice(0, 2);
    if (siteLang && I18N[siteLang]) return siteLang;
    const navList = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    for (let i = 0; i < navList.length; i += 1) {
      const code = String(navList[i] || "").toLowerCase().slice(0, 2);
      if (I18N[code]) return code;
    }
    return "en";
  }

  function resolveLabel(tagValue, fallbackText, lang) {
    if (!tagValue) return fallbackText;
    if (typeof tagValue === "string") return tagValue;
    if (typeof tagValue === "object") return tagValue[lang] || tagValue.en || fallbackText;
    return fallbackText;
  }

  function parseRgb(color) {
    if (!color) return null;
    const m = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([0-9.]+))?\s*\)/i);
    if (!m) return null;
    const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
    if (a <= 0.05) return null;
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
  }

  function getLuminance(rgb) {
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  }

  function hasGoodContrast(bgRgb, textRgb) {
    return Boolean(bgRgb && textRgb && Math.abs(getLuminance(bgRgb) - getLuminance(textRgb)) >= 0.42);
  }

  function applyPalette(isLight, bgCss, textCss) {
    const root = document.documentElement;
    if (isLight) {
      root.style.setProperty("--eco-bg", bgCss || "#ffffff");
      root.style.setProperty("--eco-surface", "#f2f2f2");
      root.style.setProperty("--eco-surface-hover", "#e5e5e5");
      root.style.setProperty("--eco-border", "rgba(0, 0, 0, 0.12)");
      root.style.setProperty("--eco-text", textCss || "#111111");
      root.style.setProperty("--eco-muted", "#525252");
      root.style.setProperty("--eco-primary", "#111111");
      root.style.setProperty("--eco-primary-text", "#ffffff");
      root.style.setProperty("--eco-secondary", "#e5e5e5");
      root.style.setProperty("--eco-secondary-text", "#111111");
      root.style.setProperty("--eco-overlay", "rgba(0, 0, 0, 0.35)");
    } else {
      root.style.setProperty("--eco-bg", bgCss || "#000000");
      root.style.setProperty("--eco-surface", "#161616");
      root.style.setProperty("--eco-surface-hover", "#242424");
      root.style.setProperty("--eco-border", "rgba(255, 255, 255, 0.14)");
      root.style.setProperty("--eco-text", textCss || "#f5f5f5");
      root.style.setProperty("--eco-muted", "#a3a3a3");
      root.style.setProperty("--eco-primary", "#f5f5f5");
      root.style.setProperty("--eco-primary-text", "#000000");
      root.style.setProperty("--eco-secondary", "#242424");
      root.style.setProperty("--eco-secondary-text", "#f5f5f5");
      root.style.setProperty("--eco-overlay", "rgba(0, 0, 0, 0.62)");
    }
  }

  function extractHostTheme() {
    const root = document.documentElement;
    const bodyEl = document.body || root;
    const bodyStyle = getComputedStyle(bodyEl);
    const rootStyle = getComputedStyle(root);

    const font = bodyStyle.fontFamily || rootStyle.fontFamily;
    if (font) root.style.setProperty("--eco-font", font);

    const bgRgb = parseRgb(bodyStyle.backgroundColor) || parseRgb(rootStyle.backgroundColor);
    const textRgb = parseRgb(bodyStyle.color) || parseRgb(rootStyle.color);

    let isLight = null;
    let chosenBg = null;
    let chosenText = null;

    if (ACTIVE_CONFIG.theme === "light") isLight = true;
    else if (ACTIVE_CONFIG.theme === "dark") isLight = false;
    else if (bgRgb) {
      isLight = getLuminance(bgRgb) > 0.52;
      chosenBg = "rgb(" + bgRgb[0] + ", " + bgRgb[1] + ", " + bgRgb[2] + ")";
      if (textRgb && hasGoodContrast(bgRgb, textRgb)) {
        chosenText = "rgb(" + textRgb[0] + ", " + textRgb[1] + ", " + textRgb[2] + ")";
      }
    } else if (window.matchMedia) {
      if (window.matchMedia("(prefers-color-scheme: light)").matches) isLight = true;
      else if (window.matchMedia("(prefers-color-scheme: dark)").matches) isLight = false;
    }

    if (isLight === null) {
      isLight = false;
      chosenBg = "#000000";
      chosenText = "#f5f5f5";
    }

    applyPalette(isLight, chosenBg, chosenText);

    const varPrimary = rootStyle.getPropertyValue("--primary").trim() || rootStyle.getPropertyValue("--color-primary").trim();
    const varSecondary = rootStyle.getPropertyValue("--secondary").trim() || rootStyle.getPropertyValue("--color-secondary").trim();
    if (varPrimary) root.style.setProperty("--eco-primary", varPrimary);
    if (varSecondary) root.style.setProperty("--eco-secondary", varSecondary);

    const c = ACTIVE_CONFIG.colors || {};
    if (c.bg) root.style.setProperty("--eco-bg", c.bg);
    if (c.surface) root.style.setProperty("--eco-surface", c.surface);
    if (c.text) root.style.setProperty("--eco-text", c.text);
    if (c.primary) root.style.setProperty("--eco-primary", c.primary);
    if (c.secondary) root.style.setProperty("--eco-secondary", c.secondary);
  }

  // Compensação dinâmica da barra do navegador no celular (em cima ou embaixo)
  function updateMobileCenterOffset() {
    const root = document.documentElement;
    if (window.innerWidth > 640 || !window.visualViewport) {
      root.style.setProperty("--eco-mobile-offset", "0px");
      return;
    }
    const vv = window.visualViewport;
    const screenH = window.screen.height || window.innerHeight;
    const diff = Math.max(0, screenH - vv.height);
    const factor = (ACTIVE_CONFIG.mobileOffset !== undefined ? ACTIVE_CONFIG.mobileOffset : 50) / 100;
    const isBarAtTop = vv.offsetTop > 10;
    const offset = isBarAtTop ? -Math.round(diff * factor) : Math.round(diff * factor);
    root.style.setProperty("--eco-mobile-offset", offset + "px");
  }

  function applyFooterAdaptation() {
    const trigger = document.getElementById("eco-trigger");
    if (!trigger) return;
    const footer = trigger.closest("footer");
    if (footer) {
      const fStyle = getComputedStyle(footer);
      if (fStyle.color && fStyle.color !== "rgba(0, 0, 0, 0)") trigger.style.color = fStyle.color;
      if (fStyle.fontFamily) trigger.style.fontFamily = fStyle.fontFamily;
    }
    const customLabel = trigger.getAttribute("data-eco-label");
    if (customLabel) {
      const labelEl = document.getElementById("eco-trigger-label");
      if (labelEl) labelEl.textContent = customLabel;
      else trigger.textContent = customLabel;
    }
    const customStyle = trigger.getAttribute("data-eco-style");
    if (customStyle) trigger.style.cssText += ";" + customStyle;
    const customClass = trigger.getAttribute("data-eco-class");
    if (customClass) {
      customClass.split(/\s+/).forEach(function (cls) {
        if (cls) trigger.classList.add(cls);
      });
    }
  }

  function readCache() {
    if (ACTIVE_CONFIG.noCache) return null;
    try {
      const raw = localStorage.getItem(DATA_CACHE_KEY);
      const metaRaw = localStorage.getItem(META_CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.projects)) return null;
      const meta = metaRaw ? JSON.parse(metaRaw) : { timestamp: 0, size: raw.length };
      return { raw: raw, data: data, timestamp: Number(meta.timestamp) || 0, size: Number(meta.size) || raw.length };
    } catch (e) {
      return null;
    }
  }

  function saveCache(entry) {
    if (ACTIVE_CONFIG.noCache) return;
    try {
      localStorage.setItem(DATA_CACHE_KEY, entry.raw);
      localStorage.setItem(META_CACHE_KEY, JSON.stringify({
        timestamp: entry.timestamp || Date.now(),
        size: entry.size || entry.raw.length
      }));
    } catch (e) {}
  }

  function getStoredImage(storageKey, expectedUrls, defaultSvg) {
    const candidates = Array.isArray(expectedUrls) ? expectedUrls.filter(Boolean) : (expectedUrls ? [expectedUrls] : []);
    const primaryUrl = candidates[0] || "";
    if (!ACTIVE_CONFIG.noCache) {
      try {
        const saved = localStorage.getItem(storageKey);
        const savedUrl = localStorage.getItem(storageKey + CACHE_URL_SUFFIX);
        // Só reaproveita cache se a URL salva ainda corresponder às URLs configuradas
        if (saved && (!primaryUrl || !savedUrl || candidates.indexOf(savedUrl) !== -1)) return saved;
      } catch (e) {
        return primaryUrl || defaultSvg;
      }
    }
    return primaryUrl || defaultSvg;
  }

  async function cacheFirstAvailableImage(urls, storageKey, imgEl) {
    if (ACTIVE_CONFIG.noCache || !navigator.onLine) return;
    for (let i = 0; i < urls.length; i += 1) {
      const url = safeUrl(urls[i], false);
      if (!url) continue;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) continue;
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = function () {
          if (typeof reader.result === "string") {
            try {
              localStorage.setItem(storageKey, reader.result);
              localStorage.setItem(storageKey + CACHE_URL_SUFFIX, url);
            } catch (e) { return; }
            if (imgEl && imgEl.isConnected) imgEl.src = reader.result;
          }
        };
        reader.readAsDataURL(blob);
        return;
      } catch (e) {}
    }
  }

  function applyOverridesToData(rawData) {
    if (!rawData || !Array.isArray(rawData.projects)) return null;
    const data = {
      author: ACTIVE_CONFIG.author || rawData.author || "LUIS0S1",
      subtitle: ACTIVE_CONFIG.subtitle !== "" ? ACTIVE_CONFIG.subtitle : (rawData.subtitle || "github"),
      avatar: ACTIVE_CONFIG.avatar || rawData.avatar || "",
      profileUrl: ACTIVE_CONFIG.profileUrl || rawData.profileUrl || "https://github.com/Luis0s1",
      projects: []
    };

    const hideSet = new Set(ACTIVE_CONFIG.hide || []);
    const onlySet = new Set(ACTIVE_CONFIG.only || []);
    const orderList = ACTIVE_CONFIG.order || [];
    const projOverrides = ACTIVE_CONFIG.projects || {};

    rawData.projects.forEach(function (orig) {
      if (!orig) return;
      const pId = String(orig.id || "").trim().toLowerCase();
      if (onlySet.size > 0 && !onlySet.has(pId)) return;
      if (hideSet.has(pId)) return;

      const ov = projOverrides[pId] || {};
      if (ov.hide !== undefined && ov.hide !== false && String(ov.hide).toLowerCase() !== "false" && parseBool(ov.hide)) return;

      const tags = Object.assign({}, orig.tags || {});
      if (ov.nameLabel) tags.nameLabel = ov.nameLabel;
      if (ov.repoLabel) tags.repoLabel = ov.repoLabel;
      if (ov.siteLabel) tags.siteLabel = ov.siteLabel;
      if (ov.logoUrl) tags.logoUrl = ov.logoUrl;
      if (ov.svgIcon) tags.svgIcon = ov.svgIcon;

      // Cascata de imagens: logo -> logo2 (ou logoFallback legado) -> logo3
      data.projects.push({
        id: orig.id,
        name: ov.name || orig.name,
        siteUrl: ov.siteUrl !== undefined ? ov.siteUrl : orig.siteUrl,
        repoUrl: ov.repoUrl !== undefined ? ov.repoUrl : orig.repoUrl,
        logo: ov.logo || orig.logo || "",
        logo2: ov.logo2 || orig.logo2 || orig.logoFallback || "",
        logo3: ov.logo3 || orig.logo3 || "",
        tags: tags
      });
    });

    if (orderList.length > 0) {
      data.projects.sort(function (a, b) {
        const ia = orderList.indexOf(String(a.id || "").toLowerCase());
        const ib = orderList.indexOf(String(b.id || "").toLowerCase());
        return (ia === -1 ? 9999 : ia) - (ib === -1 ? 9999 : ib);
      });
    }

    return data;
  }

  function preloadAllAssets(rawData) {
    const data = applyOverridesToData(rawData);
    if (!data || !navigator.onLine || ACTIVE_CONFIG.noCache) return;
    if (data.avatar) {
      cacheFirstAvailableImage([data.avatar], AVATAR_CACHE_KEY, document.getElementById("eco-avatar-img"));
    }
    (data.projects || []).forEach(function (p) {
      if (p.id) {
        const urls = [p.logo, p.logo2, p.logo3].filter(Boolean);
        if (urls.length > 0) cacheFirstAvailableImage(urls, LOGO_CACHE_PREFIX + p.id, null);
      }
    });
  }

  async function fetchCandidate(url) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return null;
      const text = await res.text();
      if (!text || !text.trim()) return null;
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.projects)) return null;
      const lm = res.headers.get("last-modified");
      const cl = res.headers.get("content-length");
      const timestamp = lm ? Date.parse(lm) : 0;
      const size = cl ? parseInt(cl, 10) : text.length;
      return { raw: text, data: data, timestamp: isNaN(timestamp) ? 0 : timestamp, size: isNaN(size) ? text.length : size };
    } catch (e) {
      return null;
    }
  }

  async function checkUpdates(onDone) {
    const cached = readCache();
    const sources = getEcosystemSources();
    let best = null;

    // 1º custom/Pages -> 2º Raw -> 3º Local
    for (let i = 0; i < sources.length; i += 1) {
      const item = await fetchCandidate(sources[i]);
      if (item) {
        best = item;
        break;
      }
    }

    if (!best) {
      currentData = cached ? cached.data : null;
      currentStatus = navigator.onLine ? "error" : "offline";
      if (onDone) onDone(currentData, currentStatus);
      return;
    }

    currentData = best.data;
    currentStatus = "ok";
    if (!cached || best.raw !== cached.raw) saveCache(best);
    preloadAllAssets(currentData);
    if (onDone) onDone(currentData, "ok");
  }

  function escapeAttr(val) {
    return String(val || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderModalContent(backdrop, rawData, status) {
    ACTIVE_CONFIG = readTagConfig();
    const lang = resolveLang();
    const dict = I18N[lang] || I18N.en;
    const data = applyOverridesToData(rawData);
    const profileLabel = ACTIVE_CONFIG.profileLabel || dict.profile;
    const closeLabel = ACTIVE_CONFIG.closeLabel || dict.close;

    if (!data || !Array.isArray(data.projects)) {
      const msg = status === "offline" ? dict.offline : dict.error;
      backdrop.innerHTML =
        '<div class="eco-modal" role="dialog" aria-modal="true" aria-label="Ecosystem">' +
          '<div class="eco-header">' +
            '<div class="eco-profile-meta">' +
              '<span class="eco-profile-name">' + escapeAttr((ACTIVE_CONFIG.author || "LUIS0S1").toUpperCase()) + '</span>' +
              '<span class="eco-profile-sub">' + escapeAttr((ACTIVE_CONFIG.subtitle || "github").toLowerCase()) + '</span>' +
            '</div>' +
            '<div class="eco-header-actions">' +
              '<button type="button" class="eco-close" id="eco-close-btn" aria-label="' + escapeAttr(closeLabel) + '">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="eco-status-msg">' + escapeAttr(msg) + '</div>' +
        '</div>';
      const closeBtn = document.getElementById("eco-close-btn");
      if (closeBtn) closeBtn.addEventListener("click", function () { closeModal(backdrop); });
      return;
    }

    const avatarSrc = getStoredImage(AVATAR_CACHE_KEY, [safeUrl(data.avatar, false)], SIMPLE_AVATAR_SVG);
    const author = data.author || "";
    const subtitle = data.subtitle || "";
    const profileUrl = safeUrl(data.profileUrl, true);
    const statusBanner =
      status === "offline" ? '<div class="eco-banner">' + escapeAttr(dict.offline) + '</div>'
      : status === "error" ? '<div class="eco-banner">' + escapeAttr(dict.error) + '</div>'
      : "";

    const listHtml = data.projects.map(function (p) {
      const tags = p.tags || {};
      const hasSite = Boolean(p.siteUrl && String(p.siteUrl).trim());
      const hasRepo = Boolean(p.repoUrl && String(p.repoUrl).trim());
      const siteSafe = safeUrl(p.siteUrl, true);
      const repoSafe = safeUrl(p.repoUrl, true);
      const nameTarget = hasRepo ? repoSafe : (hasSite ? siteSafe : profileUrl);
      const logoTarget = safeUrl(tags.logoUrl || (hasRepo ? repoSafe.replace(/\/$/, "") + "/tree/main/assets" : nameTarget), true);
      const repoText = resolveLabel(tags.repoLabel, ACTIVE_CONFIG.repoLabel || dict.repo, lang);
      const siteText = resolveLabel(tags.siteLabel, ACTIVE_CONFIG.siteLabel || dict.site, lang);
      const displayName = tags.nameLabel ? resolveLabel(tags.nameLabel, p.name, lang) : p.name;

      const logoList = [p.logo, p.logo2, p.logo3].map(function (u) { return safeUrl(u, false); }).filter(Boolean);
      const logoSrc = p.id ? getStoredImage(LOGO_CACHE_PREFIX + p.id, logoList, SIMPLE_LOGO_SVG) : (logoList[0] || SIMPLE_LOGO_SVG);

      const iconMarkup = tags.svgIcon
        ? tags.svgIcon
        : '<img data-fallback="logo"' +
          ' data-logo2="' + escapeAttr(safeUrl(p.logo2, false)) + '"' +
          ' data-logo3="' + escapeAttr(safeUrl(p.logo3, false)) + '"' +
          ' src="' + escapeAttr(logoSrc) + '" alt="' + escapeAttr(displayName) + '" loading="lazy">';

      const buttons = [];
      if (hasRepo) buttons.push('<a class="eco-btn eco-btn-secondary" href="' + escapeAttr(repoSafe) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(repoText) + '</a>');
      if (hasSite) buttons.push('<a class="eco-btn eco-btn-primary" href="' + escapeAttr(siteSafe) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(siteText) + '</a>');

      return (
        '<div class="eco-item" data-eco-id="' + escapeAttr(p.id || "") + '">' +
          '<div class="eco-item-main">' +
            '<a class="eco-logo-link" href="' + escapeAttr(logoTarget) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escapeAttr(displayName) + '">' + iconMarkup + '</a>' +
            '<a class="eco-name-link" href="' + escapeAttr(nameTarget) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(displayName) + '</a>' +
          '</div>' +
          '<div class="eco-actions">' + buttons.join("") + '</div>' +
        '</div>'
      );
    }).join("");

    backdrop.innerHTML =
      '<div class="eco-modal" role="dialog" aria-modal="true" aria-label="' + escapeAttr(author) + '">' +
        '<div class="eco-header">' +
          '<a class="eco-profile" href="' + escapeAttr(profileUrl) + '" target="_blank" rel="noopener noreferrer">' +
            '<img id="eco-avatar-img" data-fallback="avatar" class="eco-avatar" src="' + escapeAttr(avatarSrc) + '" alt="' + escapeAttr(author) + '">' +
            '<div class="eco-profile-meta">' +
              '<span class="eco-profile-name">' + escapeAttr(author.toUpperCase()) + '</span>' +
              '<span class="eco-profile-sub">' + escapeAttr(subtitle.toLowerCase()) + '</span>' +
            '</div>' +
          '</a>' +
          '<div class="eco-header-actions">' +
            '<a class="eco-profile-btn" href="' + escapeAttr(profileUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(profileLabel) + '</a>' +
            '<button type="button" class="eco-close" id="eco-close-btn" aria-label="' + escapeAttr(closeLabel) + '">&times;</button>' +
          '</div>' +
        '</div>' +
        statusBanner +
        '<div class="eco-list">' + listHtml + '</div>' +
      '</div>';

    const avatarImg = document.getElementById("eco-avatar-img");
    if (avatarImg) {
      avatarImg.addEventListener("error", function () {
        if (avatarImg.src !== SIMPLE_AVATAR_SVG) avatarImg.src = SIMPLE_AVATAR_SVG;
      });
    }

    // Fallback de logo em cascata: logo -> logo2 -> logo3 -> SVG genérico
    backdrop.querySelectorAll('img[data-fallback="logo"]').forEach(function (img) {
      img.addEventListener("error", function () {
        const step = Number(img.dataset.step || 1);
        const l2 = img.getAttribute("data-logo2");
        const l3 = img.getAttribute("data-logo3");
        if (step === 1 && l2) {
          img.dataset.step = "2";
          img.src = l2;
        } else if (step <= 2 && l3) {
          img.dataset.step = "3";
          img.src = l3;
        } else if (img.src !== SIMPLE_LOGO_SVG) {
          img.src = SIMPLE_LOGO_SVG;
        }
      });
    });

    const closeBtn = document.getElementById("eco-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", function () { closeModal(backdrop); });
  }

  function openModal(backdrop) {
    savedScrollY = window.scrollY;
    ACTIVE_CONFIG = readTagConfig();
    extractHostTheme();
    updateMobileCenterOffset();
    renderModalContent(backdrop, currentData, currentStatus);
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    checkUpdates(function (freshData, status) {
      if (!backdrop.hidden) renderModalContent(backdrop, freshData, status);
    });
  }

  function closeModal(backdrop) {
    backdrop.hidden = true;
    document.body.style.overflow = "";
    window.scrollTo(0, savedScrollY);
  }

  function init() {
    ACTIVE_CONFIG = readTagConfig();
    autoLoadRemoteStyles();
    extractHostTheme();
    updateMobileCenterOffset();
    applyFooterAdaptation();

    const backdrop = document.createElement("div");
    backdrop.className = "eco-backdrop";
    backdrop.id = "eco-modal";
    backdrop.hidden = true;
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal(backdrop);
    });
    document.body.appendChild(backdrop);

    // Funções globais para abrir/fechar e editar configuração em tempo real
    window.openEcosystem = function () { openModal(backdrop); };
    window.closeEcosystem = function () { closeModal(backdrop); };
    window.setEcosystemConfig = function (overrides) {
      if (overrides && typeof overrides === "object") {
        runtimeOverrides = Object.assign({}, runtimeOverrides, overrides);
        ACTIVE_CONFIG = readTagConfig();
        extractHostTheme();
        updateMobileCenterOffset();
        if (!backdrop.hidden) renderModalContent(backdrop, currentData, currentStatus);
      }
      return ACTIVE_CONFIG;
    };
    window.getEcosystemConfig = function () { return Object.assign({}, ACTIVE_CONFIG); };

    document.addEventListener("click", function (e) {
      if (!e.target || typeof e.target.closest !== "function") return;
      const btn = e.target.closest("[data-eco-open], #eco-trigger");
      if (btn) {
        e.preventDefault();
        openModal(backdrop);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !backdrop.hidden) closeModal(backdrop);
    });

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: light)");
      if (mq && mq.addEventListener) mq.addEventListener("change", extractHostTheme);
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", updateMobileCenterOffset);
      window.visualViewport.addEventListener("scroll", updateMobileCenterOffset);
    }
    window.addEventListener("resize", updateMobileCenterOffset);
    window.addEventListener("online", function () { checkUpdates(); });

    const cached = readCache();
    if (cached) currentData = cached.data;

    checkUpdates(function (freshData, status) {
      if (!backdrop.hidden) renderModalContent(backdrop, freshData, status);
    });

    if (ACTIVE_CONFIG.autoOpen || (document.body && document.body.getAttribute("data-eco-auto-open") === "true")) {
      openModal(backdrop);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
