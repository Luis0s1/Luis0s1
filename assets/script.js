(function () {
  const ECOSYSTEM_URL = "https://raw.githubusercontent.com/Luis0s1/Luis0s1/main/ecosystem.json";
  const LOCAL_URLS = ["./ecosystem.json", "../ecosystem.json", "/ecosystem.json"];
  const DATA_CACHE_KEY = "luis0s1_eco_data";
  const META_CACHE_KEY = "luis0s1_eco_meta";
  const AVATAR_CACHE_KEY = "luis0s1_eco_avatar";
  const LOGO_CACHE_PREFIX = "luis0s1_eco_logo_";

  const SITE_BASE_URL = "https://luis0s1.github.io/Luis0s1/";
  const CSS_FALLBACK_FILES = [
    "style.css",
    "css/style.css",
    "css/move.css",
    "css/movimentacao.css",
    "css/animations.css"
  ];

  async function autoLoadRemoteStyles() {
    const loaded = new Set();

    function injectCss(href) {
      if (!href || loaded.has(href)) return;
      loaded.add(href);
      const exists = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .some(function (el) { return el.href === href; });
      if (exists) return;

      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.setAttribute("data-eco-style", "true");
      document.head.appendChild(link);
    }

    // 1. Lê o index.html do Luis0s1.github.io/Luis0s1/ e puxa TODOS os CSS listados lá
    if (navigator.onLine) {
      try {
        const res = await fetch(SITE_BASE_URL + "index.html", { cache: "no-store" });
        if (res.ok) {
          const html = await res.text();
          const doc = new DOMParser().parseFromString(html, "text/html");
          const links = doc.querySelectorAll('link[rel="stylesheet"]');
          links.forEach(function (el) {
            const rawHref = el.getAttribute("href");
            if (rawHref) {
              const fullUrl = new URL(rawHref, SITE_BASE_URL).href;
              injectCss(fullUrl);
            }
          });
          if (links.length > 0) return;
        }
      } catch (e) {
        // Se falhar, usa a lista de fallback abaixo
      }
    }

    // 2. Fallback caso o index não responda
    CSS_FALLBACK_FILES.forEach(function (file) {
      injectCss(new URL(file, SITE_BASE_URL).href);
    });
  }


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
    en: {
      repo: "Repository",
      site: "Site",
      profile: "GitHub",
      close: "Close",
      offline: "No internet connection",
      error: "Error loading ecosystem data"
    },
    pt: {
      repo: "Repositório",
      site: "Site",
      profile: "GitHub",
      close: "Fechar",
      offline: "Sem conexão com a internet",
      error: "Erro ao carregar os dados do ecossistema"
    },
    es: {
      repo: "Repositorio",
      site: "Sitio",
      profile: "GitHub",
      close: "Cerrar",
      offline: "Sin conexión a internet",
      error: "Error al cargar los datos del ecosistema"
    }
  };

  let currentData = null;
  let currentStatus = "idle";
  let savedScrollY = 0;

  function resolveLang() {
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
    if (typeof tagValue === "object") {
      return tagValue[lang] || tagValue.en || fallbackText;
    }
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
    if (!bgRgb || !textRgb) return false;
    return Math.abs(getLuminance(bgRgb) - getLuminance(textRgb)) >= 0.42;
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
    if (font) {
      root.style.setProperty("--eco-font", font);
    }

    const bgRgb = parseRgb(bodyStyle.backgroundColor) || parseRgb(rootStyle.backgroundColor);
    const textRgb = parseRgb(bodyStyle.color) || parseRgb(rootStyle.color);

    let isLight = null;
    let chosenBg = null;
    let chosenText = null;

    if (bgRgb) {
      isLight = getLuminance(bgRgb) > 0.52;
      chosenBg = "rgb(" + bgRgb[0] + ", " + bgRgb[1] + ", " + bgRgb[2] + ")";
      if (textRgb && hasGoodContrast(bgRgb, textRgb)) {
        chosenText = "rgb(" + textRgb[0] + ", " + textRgb[1] + ", " + textRgb[2] + ")";
      }
    } else if (window.matchMedia) {
      if (window.matchMedia("(prefers-color-scheme: light)").matches) {
        isLight = true;
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        isLight = false;
      }
    }

    if (isLight === null) {
      isLight = false;
      chosenBg = "#000000";
      chosenText = "#f5f5f5";
    }

    applyPalette(isLight, chosenBg, chosenText);

    const varPrimary = rootStyle.getPropertyValue("--primary").trim() ||
      rootStyle.getPropertyValue("--color-primary").trim();
    const varSecondary = rootStyle.getPropertyValue("--secondary").trim() ||
      rootStyle.getPropertyValue("--color-secondary").trim();
    if (varPrimary) root.style.setProperty("--eco-primary", varPrimary);
    if (varSecondary) root.style.setProperty("--eco-secondary", varSecondary);
  }

  function applyFooterAdaptation() {
    const trigger = document.getElementById("eco-trigger");
    if (!trigger) return;
    const footer = trigger.closest("footer");
    if (footer) {
      const fStyle = getComputedStyle(footer);
      if (fStyle.color && fStyle.color !== "rgba(0, 0, 0, 0)") {
        trigger.style.color = fStyle.color;
      }
      if (fStyle.fontFamily) {
        trigger.style.fontFamily = fStyle.fontFamily;
      }
    }
    const customLabel = trigger.getAttribute("data-eco-label");
    if (customLabel) {
      const labelEl = document.getElementById("eco-trigger-label");
      if (labelEl) labelEl.textContent = customLabel;
      else trigger.textContent = customLabel;
    }
    const customStyle = trigger.getAttribute("data-eco-style");
    if (customStyle) {
      trigger.style.cssText += ";" + customStyle;
    }
    const customClass = trigger.getAttribute("data-eco-class");
    if (customClass) {
      customClass.split(/\s+/).forEach(function (cls) {
        if (cls) trigger.classList.add(cls);
      });
    }
  }

  function isLocalHost() {
    const host = window.location.hostname || "";
    if (!host || window.location.protocol === "file:") return true;
    if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return true;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return true;
    return false;
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(DATA_CACHE_KEY);
      const metaRaw = localStorage.getItem(META_CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.projects)) return null;
      const meta = metaRaw ? JSON.parse(metaRaw) : { timestamp: 0, size: raw.length };
      return {
        raw: raw,
        data: data,
        timestamp: Number(meta.timestamp) || 0,
        size: Number(meta.size) || raw.length
      };
    } catch (e) {
      return null;
    }
  }

  function saveCache(entry) {
    try {
      localStorage.setItem(DATA_CACHE_KEY, entry.raw);
      localStorage.setItem(META_CACHE_KEY, JSON.stringify({
        timestamp: entry.timestamp || Date.now(),
        size: entry.size || entry.raw.length
      }));
    } catch (e) {
      return;
    }
  }

  async function cacheImageToKey(url, storageKey, imgEl) {
    if (!url || !navigator.onLine) return;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onloadend = function () {
        if (typeof reader.result === "string") {
          try {
            localStorage.setItem(storageKey, reader.result);
          } catch (e) {
            return;
          }
          if (imgEl) imgEl.src = reader.result;
        }
      };
      reader.readAsDataURL(blob);
    } catch (e) {
      return;
    }
  }

  function getStoredImage(storageKey, fallbackUrl, defaultSvg) {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return saved;
    } catch (e) {
      return fallbackUrl || defaultSvg;
    }
    return fallbackUrl || defaultSvg;
  }

  function preloadAllAssets(data) {
    if (!data || !navigator.onLine) return;
    if (data.avatar) {
      cacheImageToKey(data.avatar, AVATAR_CACHE_KEY, document.getElementById("eco-avatar-img"));
    }
    const projects = data.projects || [];
    for (let i = 0; i < projects.length; i += 1) {
      const p = projects[i];
      const logoUrl = p.logo || p.logoFallback;
      if (p.id && logoUrl) {
        const key = LOGO_CACHE_PREFIX + p.id;
        cacheImageToKey(logoUrl, key, null);
      }
    }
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
      return {
        raw: text,
        data: data,
        timestamp: isNaN(timestamp) ? 0 : timestamp,
        size: isNaN(size) ? text.length : size
      };
    } catch (e) {
      return null;
    }
  }

  function pickNewest(candidates) {
    const valid = candidates.filter(Boolean);
    if (!valid.length) return null;
    valid.sort(function (a, b) {
      if (a.timestamp && b.timestamp && a.timestamp !== b.timestamp) {
        return b.timestamp - a.timestamp;
      }
      if (a.timestamp && !b.timestamp) return -1;
      if (!a.timestamp && b.timestamp) return 1;
      if (a.size !== b.size) return b.size - a.size;
      return 0;
    });
    return valid[0];
  }

  async function checkUpdates(onDone) {
    const cached = readCache();
    const candidates = [];

    const localList = isLocalHost() ? LOCAL_URLS : LOCAL_URLS.slice(0, 2);
    for (let i = 0; i < localList.length; i += 1) {
      const localItem = await fetchCandidate(localList[i]);
      if (localItem) {
        candidates.push(localItem);
        break;
      }
    }

    if (navigator.onLine) {
      const remoteItem = await fetchCandidate(ECOSYSTEM_URL);
      if (remoteItem) candidates.push(remoteItem);
    }

    if (candidates.length === 0) {
      if (cached) {
        currentData = cached.data;
        currentStatus = navigator.onLine ? "error" : "offline";
        if (onDone) onDone(currentData, currentStatus);
      } else {
        currentData = null;
        currentStatus = navigator.onLine ? "error" : "offline";
        if (onDone) onDone(null, currentStatus);
      }
      return;
    }

    const best = pickNewest(candidates);
    const shouldUpdate = !cached ||
      best.raw !== cached.raw ||
      (best.timestamp && best.timestamp > cached.timestamp) ||
      (!best.timestamp && best.size !== cached.size);

    currentData = best.data;
    currentStatus = "ok";

    if (shouldUpdate) {
      saveCache(best);
    }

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

  function renderModalContent(backdrop, data, status) {
    const lang = resolveLang();
    const dict = I18N[lang] || I18N.en;

    if (!data || !Array.isArray(data.projects)) {
      const msg = status === "offline" ? dict.offline : dict.error;
      backdrop.innerHTML =
        '<div class="eco-modal" role="dialog" aria-modal="true" aria-label="Ecosystem">' +
          '<div class="eco-header">' +
            '<div class="eco-profile-meta">' +
              '<span class="eco-profile-name">LUIS0S1</span>' +
              '<span class="eco-profile-sub">github</span>' +
            '</div>' +
            '<div class="eco-header-actions">' +
              '<button type="button" class="eco-close" id="eco-close-btn" aria-label="' + escapeAttr(dict.close) + '">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="eco-status-msg">' + escapeAttr(msg) + '</div>' +
        '</div>';
      const closeBtn = document.getElementById("eco-close-btn");
      if (closeBtn) {
        closeBtn.addEventListener("click", function () {
          closeModal(backdrop);
        });
      }
      return;
    }

    const avatarSrc = getStoredImage(AVATAR_CACHE_KEY, data.avatar || "", SIMPLE_AVATAR_SVG);
    const author = data.author || "";
    const subtitle = data.subtitle || "";
    const profileUrl = data.profileUrl || "#";

    const statusBanner =
      status === "offline"
        ? '<div class="eco-banner">' + escapeAttr(dict.offline) + '</div>'
        : status === "error"
          ? '<div class="eco-banner">' + escapeAttr(dict.error) + '</div>'
          : "";

    const listHtml = data.projects.map(function (p) {
      const tags = p.tags || {};
      const hasSite = Boolean(p.siteUrl && String(p.siteUrl).trim());
      const hasRepo = Boolean(p.repoUrl && String(p.repoUrl).trim());
      const nameTarget = hasRepo ? p.repoUrl : (p.siteUrl || profileUrl);
const logoTarget = tags.logoUrl || (hasRepo ? p.repoUrl.replace(/\/$/, "") + "/tree/main/assets" : nameTarget);
      const repoText = resolveLabel(tags.repoLabel, dict.repo, lang);
      const siteText = resolveLabel(tags.siteLabel, dict.site, lang);

      const logoSrc = p.id
        ? getStoredImage(LOGO_CACHE_PREFIX + p.id, p.logo || p.logoFallback || "", SIMPLE_LOGO_SVG)
        : (p.logo || SIMPLE_LOGO_SVG);

      const iconMarkup = tags.svgIcon
        ? tags.svgIcon
        : '<img data-fallback="logo" src="' + escapeAttr(logoSrc) + '" alt="' + escapeAttr(p.name) + '" loading="lazy">';

      const buttons = [];
      if (hasRepo) {
        buttons.push(
          '<a class="eco-btn eco-btn-secondary" href="' + escapeAttr(p.repoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(repoText) + '</a>'
        );
      }
      if (hasSite) {
        buttons.push(
          '<a class="eco-btn eco-btn-primary" href="' + escapeAttr(p.siteUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(siteText) + '</a>'
        );
      }

      return (
        '<div class="eco-item">' +
          '<div class="eco-item-main">' +
            '<a class="eco-logo-link" href="' + escapeAttr(logoTarget) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escapeAttr(p.name) + '">' +
              iconMarkup +
            '</a>' +
            '<a class="eco-name-link" href="' + escapeAttr(nameTarget) + '" target="_blank" rel="noopener noreferrer">' +
              escapeAttr(tags.nameLabel ? resolveLabel(tags.nameLabel, p.name, lang) : p.name) +
            '</a>' +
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
            '<a class="eco-profile-btn" href="' + escapeAttr(profileUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeAttr(dict.profile) + '</a>' +
            '<button type="button" class="eco-close" id="eco-close-btn" aria-label="' + escapeAttr(dict.close) + '">&times;</button>' +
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

    const logos = backdrop.querySelectorAll('img[data-fallback="logo"]');
    for (let i = 0; i < logos.length; i += 1) {
      const img = logos[i];
      img.addEventListener("error", function () {
        if (img.src !== SIMPLE_LOGO_SVG) img.src = SIMPLE_LOGO_SVG;
      });
    }

    const closeBtn = document.getElementById("eco-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        closeModal(backdrop);
      });
    }
  }

  function openModal(backdrop) {
    savedScrollY = window.scrollY;
    extractHostTheme();
    renderModalContent(backdrop, currentData, currentStatus);
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    checkUpdates(function (freshData, status) {
      if (!backdrop.hidden) {
        renderModalContent(backdrop, freshData, status);
      }
    });
  }

  function closeModal(backdrop) {
    backdrop.hidden = true;
    document.body.style.overflow = "";
    window.scrollTo(0, savedScrollY);
  }

    function init() {
    extractHostTheme();

    const backdrop = document.createElement("div");
    backdrop.className = "eco-backdrop";
    backdrop.id = "eco-modal";
    backdrop.hidden = true;
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal(backdrop);
    });
    document.body.appendChild(backdrop);

    // Expõe funções globais para qualquer botão de qualquer site abrir/fechar o pop-up
    window.openEcosystem = function () {
      openModal(backdrop);
    };
    window.closeEcosystem = function () {
      closeModal(backdrop);
    };

    // Vincula automaticamente qualquer elemento com [data-eco-open] ou #eco-trigger
    document.addEventListener("click", function (e) {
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
      if (mq && mq.addEventListener) {
        mq.addEventListener("change", extractHostTheme);
      }
    }

    window.addEventListener("online", function () {
      checkUpdates();
    });

    const cached = readCache();
    if (cached) {
      currentData = cached.data;
    }

    checkUpdates(function (freshData, status) {
      if (!backdrop.hidden) {
        renderModalContent(backdrop, freshData, status);
      }
    });

    // Se estiver no index.html standalone (data-eco-auto-open="true"), já abre o pop-up direto
    if (document.body && document.body.getAttribute("data-eco-auto-open") === "true") {
      openModal(backdrop);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
