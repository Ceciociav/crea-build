(function () {
  const API_BASE = "https://crea-build-server.onrender.com";
  const DONATION_URL = "https://paypal.me/VCiavarella446";
  const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 ora

  const KEYS = {
    welcome: "creabuild_welcome_choice_v1",
    guestId: "creabuild_guest_id_v1",
    token: "creabuild_auth_token_v1",
    user: "creabuild_user_v1",
    quota: "creabuild_quota_cache_v1",
    lastActive: "ciavia_last_active_v1",
    theme: "creabuild_theme_mode",
    userThemeOverride: "ciavia_user_theme_override_v1",
    appConfig: "ciavia_app_config_cache_v1",
    bannerAck: "ciavia_global_banner_ack_v1",
    previewModules: "ciavia_preview_modules_v1"
  };

  // Preset sicuri lato utente: alterano solo palette cromatica, senza toccare layout o dimensioni
  const USER_SAFE_THEMES = {
    default: {
      id: "default",
      label: "Predefinito (Admin)",
      icon: "🎛️",
      override: null
    },
    notte_blu: {
      id: "notte_blu",
      label: "Notte Blu",
      icon: "🌌",
      override: {
        accentColor: "#3b82f6",
        navAccentColor: "#3b82f6",
        bannerGradStart: "#1e3a8a",
        bannerGradEnd: "#0f172a",
        bannerBorderColor: "#3b82f6",
        bgColorDark: "#0f172a",
        bgGradEndDark: "#090e1a",
        cardBgDark: "#1e293b",
        cardBorderColor: "#334155"
      }
    },
    smeraldo: {
      id: "smeraldo",
      label: "Smeraldo",
      icon: "🌿",
      override: {
        accentColor: "#10b981",
        navAccentColor: "#10b981",
        bannerGradStart: "#064e3b",
        bannerGradEnd: "#090d16",
        bannerBorderColor: "#10b981",
        bgColorDark: "#071312",
        bgGradEndDark: "#040a0a",
        cardBgDark: "#102422",
        cardBorderColor: "#1e4640"
      }
    },
    ambra: {
      id: "ambra",
      label: "Ambra Notte",
      icon: "🔥",
      override: {
        accentColor: "#f59e0b",
        navAccentColor: "#f59e0b",
        bannerGradStart: "#78350f",
        bannerGradEnd: "#111318",
        bannerBorderColor: "#f59e0b",
        bgColorDark: "#120f0a",
        bgGradEndDark: "#090806",
        cardBgDark: "#241d12",
        cardBorderColor: "#4a381d"
      }
    },
    chiaro_pulito: {
      id: "chiaro_pulito",
      label: "Chiaro Pulito",
      icon: "☀️",
      override: {
        accentColor: "#2563eb",
        navAccentColor: "#2563eb",
        bannerGradStart: "#1e3a8a",
        bannerGradEnd: "#1e293b",
        bannerBorderColor: "#3b82f6"
      }
    }
  };

  const DEFAULT_APP_CONFIG = {
    modules: {
      viaggi: "attivo",
      concorsi: "anteprima",
      pc_giochi: "anteprima",
      testi: "anteprima",
      ogni_giorno: "anteprima"
    },
    banner: {
      active: false,
      text: "",
      link: "",
      link_label: "",
      type: "info",
      target: "tutti",
      ack_required: false,
      updated_at: null
    },
    maintenance: {
      mode: "normal",
      message: "Stiamo effettuando un breve aggiornamento. Torniamo online tra poco!"
    },
    ui_theme: {
      brandName: "Ciav",
      hideIaLabel: true,
      defaultTheme: "dark",
      logoColorStart: "#ffffff",
      logoColorEnd: "#2563eb",
      logoDotColor: "#06b6d4",
      logoGlow: 14,
      logoSize: 42,
      iconMenu: "☰",
      iconHome: "🏠",
      iconProfile: "👤",
      navBtnHeight: 42,
      navBtnRadius: 999,
      navFontSize: 13,
      navAccentColor: "#3b82f6",
      navGlow: 10,
      bannerGradStart: "#1e3a8a",
      bannerGradEnd: "#0f172a",
      bannerBorderColor: "#3b82f6",
      bannerRadius: 20,
      bannerGlow: 12,
      fontFamily: "system",
      bgColorDark: "#0f172a",
      bgGradEndDark: "#090e1a",
      cardBgDark: "#1e293b",
      cardOpacity: 92,
      cardBorderColor: "#334155",
      cardRadius: 20,
      cardGlow: 0,
      cardBlur: 8,
      accentColor: "#3b82f6"
    }
  };

  const MODULE_PARENT = {
    eventi: "ogni_giorno",
    sport: "ogni_giorno",
    dieta: "ogni_giorno",
    ricambi: "ogni_giorno",
    ia: "testi",
    scrittura: "testi",
    build: "pc_giochi",
    giochi: "pc_giochi"
  };

  const PAGE_TO_MODULE = {
    "viaggi.html": "viaggi",
    "concorsi.html": "concorsi",
    "build.html": "build",
    "giochi.html": "giochi",
    "ia.html": "ia",
    "scrittura.html": "scrittura",
    "eventi.html": "eventi",
    "sport.html": "sport",
    "dieta.html": "dieta",
    "ricambi.html": "ricambi"
  };

  const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const skipWelcomePages = ["benvenuto.html", "login.html", "assistenza.html", "impostazioni.html", "privacy.html"];
  const hasWelcomeAccess =
    Boolean(localStorage.getItem(KEYS.welcome)) ||
    Boolean(localStorage.getItem(KEYS.user)) ||
    localStorage.getItem("ciavia_guest_session_v1") === "1" ||
    sessionStorage.getItem("ciavia_guest_session_v1") === "1";

  if (!hasWelcomeAccess && !skipWelcomePages.includes(page)) {
    window.location.replace("benvenuto.html");
    return;
  }

  function ensureMobileViewportAnchor() {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement("meta");
      vp.name = "viewport";
      vp.content = "width=device-width, initial-scale=1.0, viewport-fit=cover";
      document.head.appendChild(vp);
    } else if (!/viewport-fit/i.test(vp.content || "")) {
      vp.content = `${vp.content}, viewport-fit=cover`;
    }
  }

  if (document.head) {
    ensureMobileViewportAnchor();
  } else {
    document.addEventListener("DOMContentLoaded", ensureMobileViewportAnchor);
  }

  function loadCachedAppConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEYS.appConfig) || "null");
      if (raw && typeof raw === "object") {
        return {
          modules: { ...DEFAULT_APP_CONFIG.modules, ...(raw.modules || {}) },
          banner: { ...DEFAULT_APP_CONFIG.banner, ...(raw.banner || {}) },
          maintenance: { ...DEFAULT_APP_CONFIG.maintenance, ...(raw.maintenance || {}) },
          ui_theme: { ...DEFAULT_APP_CONFIG.ui_theme, ...(raw.ui_theme || {}) }
        };
      }
    } catch {}
    return {
      modules: { ...DEFAULT_APP_CONFIG.modules },
      banner: { ...DEFAULT_APP_CONFIG.banner },
      maintenance: { ...DEFAULT_APP_CONFIG.maintenance },
      ui_theme: { ...DEFAULT_APP_CONFIG.ui_theme }
    };
  }

  let currentAppConfig = loadCachedAppConfig();
  let serverConfigSynced = false;
  let serverQuotaSynced = false;

  function getUserThemePresetId() {
    try {
      const id = String(localStorage.getItem(KEYS.userThemeOverride) || "default").trim();
      return USER_SAFE_THEMES[id] ? id : "default";
    } catch {
      return "default";
    }
  }

  function setUserThemePreset(presetId) {
    const cleanId = USER_SAFE_THEMES[presetId] ? presetId : "default";
    try {
      if (cleanId === "default") {
        localStorage.removeItem(KEYS.userThemeOverride);
      } else {
        localStorage.setItem(KEYS.userThemeOverride, cleanId);
      }
    } catch {}
    applyUiTheme();
    window.dispatchEvent(new CustomEvent("ciavia:user-theme-changed", { detail: { presetId: cleanId } }));
    return cleanId;
  }

  function setThemeMode(mode) {
    const isDark = mode !== "light";
    try {
      localStorage.setItem(KEYS.theme, isDark ? "dark" : "light");
    } catch {}
    applyUiTheme();
    window.dispatchEvent(new CustomEvent("ciavia:theme-mode-changed", { detail: { mode: isDark ? "dark" : "light" } }));
  }

  window.CiavIATheme = {
    getPresets: () => Object.values(USER_SAFE_THEMES).map(p => ({ id: p.id, label: p.label, icon: p.icon })),
    getCurrentPresetId: getUserThemePresetId,
    setPreset: setUserThemePreset,
    setMode: setThemeMode,
    resetToDefault: () => setUserThemePreset("default")
  };

  function getGuestId() {
    let id = localStorage.getItem(KEYS.guestId);
    if (!id) {
      id = "g_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(KEYS.guestId, id);
    }
    return id;
  }

  function getToken() {
    return localStorage.getItem(KEYS.token) || "";
  }

  function touchActivity() {
    if (getToken()) {
      localStorage.setItem(KEYS.lastActive, String(Date.now()));
    } else {
      localStorage.removeItem(KEYS.lastActive);
    }
  }

  function checkSessionExpiry() {
    const token = getToken();
    if (!token) {
      localStorage.removeItem(KEYS.lastActive);
      return false;
    }

    const last = Number(localStorage.getItem(KEYS.lastActive) || 0);
    if (last > 0 && (Date.now() - last) > SESSION_TIMEOUT_MS) {
      localStorage.removeItem(KEYS.token);
      if (typeof window.__ciaviaClearLocalCloud === "function") {
        window.__ciaviaClearLocalCloud();
      }
      localStorage.removeItem(KEYS.user);
      localStorage.removeItem(KEYS.lastActive);
      localStorage.removeItem(KEYS.welcome);
      localStorage.removeItem("ciavia_guest_session_v1");
      localStorage.setItem(KEYS.quota, JSON.stringify({ limit: 3, used: 0, remaining: 3, role: "ospite" }));
      try {
        sessionStorage.removeItem("ciavia_guest_session_v1");
        sessionStorage.setItem("ciavia_session_expired", "1");
      } catch {}

      if (page !== "benvenuto.html") {
        window.location.replace("benvenuto.html?expired=1");
        return true;
      }
      return false;
    }

    touchActivity();
    return false;
  }

  if (checkSessionExpiry()) return;

  let lastTouch = Date.now();
  function throttledTouch() {
    const now = Date.now();
    if (now - lastTouch > 15000) {
      lastTouch = now;
      touchActivity();
    }
  }
  ["click", "keydown", "touchstart"].forEach(evt => {
    window.addEventListener(evt, throttledTouch, { passive: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      touchActivity();
    } else {
      checkSessionExpiry();
    }
  });
  window.addEventListener("pagehide", touchActivity);

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.user) || "null");
    } catch {
      return null;
    }
  }

  function getCachedQuota() {
    try {
      const q = JSON.parse(localStorage.getItem(KEYS.quota) || "null");
      if (q && typeof q.remaining === "number") return q;
    } catch {}
    const user = getUser();
    const role = user ? user.ruolo : "ospite";
    const limit = role === "developer" ? 300 : (role === "supporter" ? 30 : (role === "registrato" ? 10 : 3));
    return { limit, used: 0, remaining: limit, role };
  }

  function getModuleAccess(moduleId) {
    const key = String(moduleId || "").toLowerCase();
    const parentId = MODULE_PARENT[key] || null;
    const mods = currentAppConfig.modules || {};
    const parentState = parentId ? (mods[parentId] || "anteprima") : null;
    const rawSelfState = mods[key];

    let effectiveState = rawSelfState || parentState || "anteprima";
    if (parentState === "nascosto" && !rawSelfState) {
      effectiveState = "nascosto";
    }

    const user = getUser();
    let userPreviews = [];
    if (getToken()) {
      if (user && Array.isArray(user.preview_modules)) {
        userPreviews = user.preview_modules.map(x => String(x).toLowerCase());
      } else {
        try {
          const cached = JSON.parse(localStorage.getItem(KEYS.previewModules) || "[]");
          if (Array.isArray(cached)) userPreviews = cached.map(x => String(x).toLowerCase());
        } catch {}
      }
    }

    const hasPreviewForSelf = userPreviews.includes(key);
    const hasPreviewForParent = parentId ? userPreviews.includes(parentId) : false;
    const hasUserPreview = rawSelfState ? hasPreviewForSelf : (hasPreviewForSelf || hasPreviewForParent);

    const visible = effectiveState !== "nascosto";
    const unlocked = visible && (effectiveState === "attivo" || (effectiveState === "anteprima" && hasUserPreview));

    return {
      state: effectiveState,
      visible,
      unlocked,
      isPreview: visible && effectiveState === "anteprima" && hasUserPreview
    };
  }


  function checkCurrentPageModuleGuard() {
    if (!serverConfigSynced || !serverQuotaSynced) return;
    const modId = PAGE_TO_MODULE[page];
    if (!modId) return;
    const access = getModuleAccess(modId);
    if (!access.unlocked) {
      window.location.replace("index.html");
    }
  }

  function stripIaWord(text) {
    return String(text || "")
      .replace(/\bCiavIA\b/g, (currentAppConfig.ui_theme && currentAppConfig.ui_theme.brandName) || "Ciav")
      .replace(/\s*\bIA\b\s*/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function buildArcLogoSvg(u) {
    const sz = Number(u.logoSize || 42);
    const glow = Number(u.logoGlow || 0);
    const start = u.logoColorStart || "#ffffff";
    const end = u.logoColorEnd || "#2563eb";
    const dot = u.logoDotColor || "#06b6d4";
    return `
      <svg width="${sz}" height="${sz}" viewBox="0 0 100 100" fill="none" aria-hidden="true"
           style="display:block;flex-shrink:0;filter:${glow ? `drop-shadow(0 0 ${glow}px ${dot})` : "none"};">
        <defs>
          <linearGradient id="ciaviaGlobalArcGrad" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="${start}" />
            <stop offset="100%" stop-color="${end}" />
          </linearGradient>
        </defs>
        <path d="M 73 27 A 34 34 0 1 0 73 73" stroke="url(#ciaviaGlobalArcGrad)" stroke-width="13" stroke-linecap="round" />
        <circle cx="52" cy="50" r="10.5" fill="${dot}" />
      </svg>
    `;
  }

  function applyUiTheme() {
    const adminBase = currentAppConfig.ui_theme || DEFAULT_APP_CONFIG.ui_theme;
    const presetId = getUserThemePresetId();
    const userOverride = (presetId !== "default" && USER_SAFE_THEMES[presetId]?.override)
      ? USER_SAFE_THEMES[presetId].override
      : {};
    const u = { ...adminBase, ...userOverride };

    const root = document.documentElement;
    const brandName = (u.brandName || "Ciav").trim();

    root.style.setProperty("--cv-nav-h", `${Number(u.navBtnHeight || 42)}px`);
    root.style.setProperty("--cv-nav-r", `${Number(u.navBtnRadius ?? 999)}px`);
    root.style.setProperty("--cv-nav-fs", `${Number(u.navFontSize || 13)}px`);
    root.style.setProperty("--cv-nav-accent", u.navAccentColor || "#3b82f6");
    root.style.setProperty("--cv-nav-glow", `${Number(u.navGlow ?? 10)}px`);
    root.style.setProperty("--cv-ban-start", u.bannerGradStart || "#1e3a8a");
    root.style.setProperty("--cv-ban-end", u.bannerGradEnd || "#0f172a");
    root.style.setProperty("--cv-ban-border", u.bannerBorderColor || "#3b82f6");
    root.style.setProperty("--cv-ban-r", `${Number(u.bannerRadius ?? 20)}px`);
    root.style.setProperty("--cv-ban-glow", `${Number(u.bannerGlow ?? 12)}px`);

    if (document.body) {
      let savedTheme = localStorage.getItem(KEYS.theme);
      if (!savedTheme) {
        savedTheme = u.defaultTheme === "light" ? "light" : "dark";
        localStorage.setItem(KEYS.theme, savedTheme);
      }
      const isDark = savedTheme !== "light";
      document.body.classList.toggle("dark-theme", isDark);
      const themeIcon = document.getElementById("theme-icon");
      if (themeIcon) themeIcon.textContent = isDark ? "☀️" : "🌙";
      const themeTip = document.getElementById("tip-theme");
      if (themeTip) themeTip.textContent = isDark ? "Modalità Chiara" : "Modalità Scura";
    }

    // Logo ad arco con micro-scritta del brand subito sotto
    document.querySelectorAll(".brand-logo").forEach(img => {
      let wrap = img.previousElementSibling;
      if (!wrap || !wrap.classList.contains("ciavia-arc-logo")) {
        wrap = document.createElement("div");
        wrap.className = "ciavia-arc-logo";
        img.insertAdjacentElement("beforebegin", wrap);
        img.style.display = "none";
      }
      wrap.innerHTML = `
        ${buildArcLogoSvg(u)}
        <span class="ciavia-brand-micro">${brandName}</span>
      `;
    });

    // Nasconde il titolo grande "Ciav" quando è già sotto il logo, lasciando solo eventuale titolo pagina specifica
    const brandH1 = document.querySelector(".brand-text h1, .brand-inline h1");
    if (brandH1) {
      const txt = brandH1.textContent.trim();
      if (/^ciav(ia)?$/i.test(txt)) {
        brandH1.style.display = "none";
      } else if (u.hideIaLabel) {
        brandH1.textContent = stripIaWord(txt);
      }
    }

    if (u.hideIaLabel) {
      const tagline = document.querySelector(".brand-tagline");
      if (tagline && /\bIA\b/.test(tagline.textContent)) {
        tagline.textContent = stripIaWord(tagline.textContent);
      }
      if (/\bCiavIA\b/.test(document.title) && brandName) {
        document.title = document.title.replace(/\bCiavIA\b/g, brandName);
      }
    }

    // Aggiorna icone della barra superiore
    const menuIconEl = document.getElementById("ciavia-nav-icon-menu");
    if (menuIconEl) menuIconEl.textContent = u.iconMenu || "☰";
    const homeIconEl = document.getElementById("ciavia-nav-icon-home");
    if (homeIconEl) homeIconEl.textContent = u.iconHome || "🏠";
    const profIconEl = document.getElementById("ciavia-nav-icon-profile");
    if (profIconEl) profIconEl.textContent = u.iconProfile || "👤";

    const FONT_MAP = {
      system: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      sans: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      rounded: '"Nunito", "Quicksand", ui-rounded, "Segoe UI", sans-serif',
      mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    };

    const hexToRgba = (hex, pct) => {
      const h = String(hex || "#1e293b").replace("#", "");
      const full = h.length === 3 ? h.split("").map(c => c + c).join("") : h.padEnd(6, "0");
      const r = parseInt(full.slice(0, 2), 16) || 30;
      const g = parseInt(full.slice(2, 4), 16) || 41;
      const b = parseInt(full.slice(4, 6), 16) || 59;
      return `rgba(${r}, ${g}, ${b}, ${(Number(pct ?? 92) / 100).toFixed(2)})`;
    };

    const fontStack = FONT_MAP[u.fontFamily] || FONT_MAP.system;
    const accent = u.accentColor || "#3b82f6";
    const bgStart = u.bgColorDark || "#0f172a";
    const bgEnd = u.bgGradEndDark || "#090e1a";
    const cardRgba = hexToRgba(u.cardBgDark || "#1e293b", u.cardOpacity ?? 92);
    const cardBorder = u.cardBorderColor || "#334155";
    const cardRadius = Number(u.cardRadius ?? 20);
    const cardGlow = Number(u.cardGlow ?? 0);
    const cardBlur = Number(u.cardBlur ?? 8);

    let suiteStyle = document.getElementById("ciavia-suite-theme-style");
    if (!suiteStyle) {
      suiteStyle = document.createElement("style");
      suiteStyle.id = "ciavia-suite-theme-style";
      document.head.appendChild(suiteStyle);
    }

    suiteStyle.textContent = `
      body {
        font-family: ${fontStack} !important;
      }
      body:not(.dark-theme) {
        --primary: ${accent};
      }
      body.dark-theme {
        --primary: ${accent};
        --bg: ${bgStart};
        --card: ${cardRgba};
        --border: ${cardBorder};
        background: linear-gradient(160deg, ${bgStart}, ${bgEnd}) fixed !important;
      }
      body.dark-theme .card,
      body.dark-theme .app-tile,
      body.dark-theme .empty-suite,
      body.dark-theme .supporter-banner,
      body.dark-theme .modal-box {
        background: ${cardRgba} !important;
        border-color: ${cardBorder} !important;
        border-radius: ${cardRadius}px !important;
        ${cardBlur ? `backdrop-filter: blur(${cardBlur}px); -webkit-backdrop-filter: blur(${cardBlur}px);` : ""}
        ${cardGlow ? `box-shadow: 0 0 ${cardGlow}px ${accent}44 !important;` : ""}
      }
    `;
  }

  function renderGlobalAppBanner() {
    if (!document.body) return;
    const existing = document.getElementById("ciavia-global-app-banner");
    const b = currentAppConfig.banner || {};
    const text = String(b.text || "").trim();

    if (!b.active || !text || ["benvenuto.html"].includes(page)) {
      if (existing) existing.remove();
      return;
    }

    const isLogged = Boolean(getToken());
    const target = b.target || "tutti";
    if (target === "registrati" && !isLogged) {
      if (existing) existing.remove();
      return;
    }
    if (target === "ospiti" && isLogged) {
      if (existing) existing.remove();
      return;
    }

    const bannerId = String(b.updated_at || text);
    if (localStorage.getItem(KEYS.bannerAck) === bannerId) {
      if (existing) existing.remove();
      return;
    }

    const styleType = ["info", "warn", "ok"].includes(b.type) ? b.type : "info";
    const link = String(b.link || "").trim();
    const safeLink = link && !/^javascript:/i.test(link) ? link : "";
    const linkLabel = String(b.link_label || "Apri").trim();
    const ackRequired = Boolean(b.ack_required);

    const el = existing || document.createElement("div");
    el.id = "ciavia-global-app-banner";
    el.className = `ciavia-global-banner is-${styleType}`;
    el.setAttribute("role", "region");
    el.setAttribute("aria-live", "polite");

    const esc = (s) => String(s || "").replace(/&/g, "\x26amp;").replace(/</g, "\x26lt;").replace(/>/g, "\x26gt;").replace(/"/g, "\x26quot;");

    el.innerHTML = `
      <div class="ciavia-gb-main">
        <div class="ciavia-gb-text">${esc(text)}</div>
        ${ackRequired ? `
          <label class="ciavia-gb-ack">
            <input type="checkbox" id="ciavia-gb-ack-chk" />
            <span>Ho preso visione</span>
          </label>
        ` : ""}
      </div>
      <div class="ciavia-gb-actions">
        ${safeLink ? `<a class="ciavia-gb-link" href="${esc(safeLink)}">${esc(linkLabel)}</a>` : ""}
        <button type="button" class="ciavia-gb-close" id="ciavia-gb-close-btn" ${ackRequired ? "disabled" : ""}>
          ${ackRequired ? "✓ Conferma" : "✕ Chiudi"}
        </button>
      </div>
    `;

    const closeBtn = el.querySelector("#ciavia-gb-close-btn");
    if (ackRequired) {
      const chk = el.querySelector("#ciavia-gb-ack-chk");
      chk?.addEventListener("change", () => {
        if (closeBtn) closeBtn.disabled = !chk.checked;
      });
    }
    closeBtn?.addEventListener("click", () => {
      try { localStorage.setItem(KEYS.bannerAck, bannerId); } catch {}
      el.remove();
    });

    if (!existing) {
      const topBar = document.querySelector(".top-bar");
      if (topBar && topBar.parentElement) {
        topBar.insertAdjacentElement("afterend", el);
      } else {
        document.body.prepend(el);
      }
    }
  }

  function renderMaintenanceOverlay() {
    if (!document.body || /admin/i.test(page)) return;
    const existing = document.getElementById("ciavia-maintenance-overlay");
    const m = currentAppConfig.maintenance || { mode: "normal", message: "" };
    const mode = m.mode || "normal";

    const isAdminBypass =
      mode === "admin_only" &&
      (Boolean(sessionStorage.getItem("ciavia_admin_session_key_v1")) || getUser()?.ruolo === "developer");

    if (mode === "normal" || isAdminBypass) {
      if (existing) existing.remove();
      document.body.style.overflow = "";
      return;
    }

    const msg = String(m.message || "Stiamo effettuando un breve aggiornamento. Torniamo online tra poco!").trim();
    const esc = (s) => String(s || "").replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">");

    const el = existing || document.createElement("div");
    el.id = "ciavia-maintenance-overlay";
    el.style.cssText = [
      "position:fixed;inset:0;z-index:2147483647;",
      "background:rgba(15,23,42,0.96);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);",
      "display:flex;align-items:center;justify-content:center;padding:20px;color:#f1f5f9;",
      "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"
    ].join("");

    el.innerHTML = `
      <div style="max-width:440px;width:100%;background:#1e293b;border:1px solid #334155;border-radius:20px;padding:28px 24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.55);display:flex;flex-direction:column;gap:14px;align-items:center;">
        <div style="font-size:44px;line-height:1;">🛠️</div>
        <h2 style="margin:0;font-size:21px;font-weight:800;letter-spacing:-0.02em;">Sito in manutenzione</h2>
        <p style="margin:0;font-size:14.5px;line-height:1.55;color:#cbd5e1;white-space:pre-line;">${esc(msg)}</p>
        <button type="button" id="ciavia-maint-retry" style="margin-top:6px;padding:10px 20px;border-radius:999px;border:none;background:#3b82f6;color:#fff;font-weight:800;font-size:13.5px;cursor:pointer;">
          🔄 Riprova
        </button>
      </div>
    `;

    el.querySelector("#ciavia-maint-retry")?.addEventListener("click", () => window.location.reload());
    document.body.style.overflow = "hidden";
    if (!existing) document.body.appendChild(el);
  }

  function saveState({ token, user, quota }) {
    if (token !== undefined) {
      if (token) {
        localStorage.setItem(KEYS.token, token);
        touchActivity();
      } else {
        localStorage.removeItem(KEYS.token);
        localStorage.removeItem(KEYS.lastActive);
      }
    }
    if (user !== undefined) {
      if (user) {
        localStorage.setItem(KEYS.user, JSON.stringify(user));
        const list = Array.isArray(user.preview_modules) ? user.preview_modules : [];
        localStorage.setItem(KEYS.previewModules, JSON.stringify(list));
      } else {
        localStorage.removeItem(KEYS.user);
        localStorage.removeItem(KEYS.previewModules);
      }
    }
    if (quota) {
      localStorage.setItem(KEYS.quota, JSON.stringify(quota));
    }
    updateUI();
  }

  function getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
      "x-guest-id": getGuestId()
    };
    const token = getToken();
    if (token) headers.Authorization = "Bearer " + token;
    return headers;
  }

  function syncSupporterButtons(q) {
    const isSupporter = q.role === "supporter" || q.role === "developer";
    const isGuest = q.role === "ospite";
    const hideOnThisPage = skipWelcomePages.includes(page);

    document.querySelectorAll("[data-quota-badge]").forEach(badge => {
      const anchor = (badge.parentElement && badge.parentElement.classList.contains("cb-quota-stack"))
        ? badge.parentElement
        : badge;
      const container = anchor.parentElement;
      let btn = container ? container.querySelector(".cb-supporter-pill") : null;

      if (isSupporter || hideOnThisPage) {
        if (btn) btn.remove();
        return;
      }

      if (!btn && container) {
        btn = document.createElement("a");
        btn.className = "cb-supporter-pill";
        btn.href = "login.html#supporter-box";
        anchor.insertAdjacentElement("afterend", btn);
      }

      if (btn) {
        if (!btn.dataset.supFlowBound) {
          btn.dataset.supFlowBound = "1";
          btn.addEventListener("click", (e) => {
            const st = getCachedQuota();
            if (st.role === "registrato" && window.CreaBuildQuota && typeof window.CreaBuildQuota.openSupporterFlow === "function") {
              e.preventDefault();
              window.CreaBuildQuota.openSupporterFlow();
            }
          });
        }

        if (isGuest) {
          btn.href = "login.html";
          btn.title = "Registrati gratis per avere 10 Token al giorno";
          if (q.remaining <= 0) {
            btn.textContent = "🚀 Registrati (10 gratis)";
            btn.classList.add("is-empty");
          } else if (q.remaining === 1) {
            btn.textContent = "⚡ Ultimo token • 10 gratis";
            btn.classList.add("is-empty");
          } else {
            btn.textContent = "☕ Supporter";
            btn.classList.remove("is-empty");
          }
        } else {
          btn.href = "login.html#supporter-box";
          btn.title = "Supporta il progetto e sblocca 30 Token al giorno";
          if (q.remaining <= 0) {
            btn.textContent = "⭐ Sblocca 30 Token";
            btn.classList.add("is-empty");
          } else if (q.remaining <= 2) {
            btn.textContent = `⚡ Ultimi ${q.remaining} token • Passa a 30`;
            btn.classList.add("is-empty");
          } else {
            btn.textContent = "☕ Supporter";
            btn.classList.remove("is-empty");
          }
        }
      }
    });
  }

  function updateUI() {
    const user = getUser();
    const q = getCachedQuota();
    const hideIa = currentAppConfig.ui_theme && currentAppConfig.ui_theme.hideIaLabel;

    const roleLabel = q.role === "developer"
      ? "⚡ Piano Sviluppatore"
      : (q.role === "supporter"
        ? "⭐ Piano Supporter"
        : (q.role === "registrato" ? "👤 Utente Registrato" : "👋 Ospite"));
    const tokenWord = hideIa ? "token" : "token IA";
    const quotaMsg = `${roleLabel} • ${q.remaining} su ${q.limit} ${tokenWord} rimasti oggi`;

    document.querySelectorAll("[data-quota-badge]").forEach(el => {
      el.textContent = `⭐ ${q.remaining}/${q.limit}`;
      el.dataset.quotaMsg = quotaMsg;
      el.title = quotaMsg;
      el.style.cursor = "pointer";

      if (!el.dataset.quotaToastBound) {
        el.dataset.quotaToastBound = "1";
        el.addEventListener("click", () => {
          if (window.__ciaviaStatusToast) {
            window.__ciaviaStatusToast(el.dataset.quotaMsg || quotaMsg);
          }
        });
      }
    });

    if (typeof window.__ciaviaSyncDockQuota === "function") {
      window.__ciaviaSyncDockQuota();
    }

    document.querySelectorAll("[data-profile-label]").forEach(el => {
      el.textContent = user ? user.nickname : "Accedi";
    });

    const loginPill = document.querySelector(".ciavia-login-pill");
    if (loginPill) {
      loginPill.dataset.loggedIn = user ? "1" : "0";
      loginPill.title = user ? `${user.nickname} (tocca per vedere / aprire profilo)` : "Accedi o Registrati";
      if (!user) loginPill.classList.remove("is-armed");
    }

    syncSupporterButtons(q);
    applyUiTheme();
    renderGlobalAppBanner();
    renderMaintenanceOverlay();

    if (typeof window.__ciaviaSyncTesterBtn === "function") {
      window.__ciaviaSyncTesterBtn();
    }
  }

  async function apiCall(path, { method = "GET", body = null } = {}) {
    const res = await fetch(API_BASE + path, {
      method,
      headers: getAuthHeaders(),
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.errore || "Errore di connessione al server.");
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function syncAppConfig() {
    try {
      const res = await fetch(API_BASE + "/app-config", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) {
        currentAppConfig.maintenance = {
          mode: "all_blocked",
          message: data.errore || "Stiamo effettuando un breve aggiornamento. Torniamo online tra poco!"
        };
        renderMaintenanceOverlay();
        return currentAppConfig;
      }
      if (res.ok && data && data.ok) {
        currentAppConfig = {
          modules: { ...DEFAULT_APP_CONFIG.modules, ...(data.modules || {}) },
          banner: { ...DEFAULT_APP_CONFIG.banner, ...(data.banner || {}) },
          maintenance: { ...DEFAULT_APP_CONFIG.maintenance, ...(data.maintenance || {}) },
          ui_theme: { ...DEFAULT_APP_CONFIG.ui_theme, ...(data.ui_theme || {}) }
        };
        localStorage.setItem(KEYS.appConfig, JSON.stringify(currentAppConfig));
        serverConfigSynced = true;
        applyUiTheme();
        renderGlobalAppBanner();
        renderMaintenanceOverlay();
        window.dispatchEvent(new CustomEvent("ciavia:app-config-updated", { detail: currentAppConfig }));
        checkCurrentPageModuleGuard();
      }
    } catch {}
    return currentAppConfig;
  }

  async function syncWithServer() {
    try {
      const data = await apiCall("/quota");
      serverQuotaSynced = true;
      saveState({ user: data.user || null, quota: data.quota });
      window.dispatchEvent(new CustomEvent("ciavia:preview-modules-updated", {
        detail: Array.isArray(data.user?.preview_modules) ? data.user.preview_modules : []
      }));
      checkCurrentPageModuleGuard();
      return data;
    } catch {
      updateUI();
      return null;
    }
  }

  window.CreaBuildQuota = {
    API_BASE,
    DONATION_URL,
    getAuthHeaders,
    getUser,
    getStatus: getCachedQuota,
    getAppConfig: () => currentAppConfig,
    getModuleAccess,
    refreshAppConfig: syncAppConfig,
    syncWithServer,

    applyServerQuota(quota) {
      if (quota) saveState({ quota });
    },
    requireAccountForSave() {
      if (getToken()) return true;
      showGuestSaveModal();
      return false;
    },
    consumeSearch() {
      const q = getCachedQuota();
      const used = Math.min(q.limit, (q.used || 0) + 1);
      saveState({ quota: { ...q, used, remaining: Math.max(0, q.limit - used) } });
    },

    async register(email, nickname, password, regione = "") {
      const data = await apiCall("/auth/register", {
        method: "POST",
        body: { email, nickname, password, regione }
      });
      if (data.pendingVerification) {
        return data;
      }
      localStorage.setItem(KEYS.welcome, "account");
      saveState({ token: data.token, user: data.user, quota: data.quota });
      return data;
    },

    async verifyRegistration(email, code) {
      const data = await apiCall("/auth/verify-register", {
        method: "POST",
        body: { email, code }
      });
      localStorage.setItem(KEYS.welcome, "account");
      saveState({ token: data.token, user: data.user, quota: data.quota });
      return data;
    },

    async login(email, password) {
      const data = await apiCall("/auth/login", {
        method: "POST",
        body: { email, password }
      });
      localStorage.setItem(KEYS.welcome, "account");
      saveState({ token: data.token, user: data.user, quota: data.quota });
      return data;
    },

    async changePassword(currentPassword, newPassword) {
      return await apiCall("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword }
      });
    },
    async requestPasswordReset(email) {
      return await apiCall("/auth/forgot-password", {
        method: "POST",
        body: { email }
      });
    },

    async confirmPasswordReset(email, code, newPassword) {
      return await apiCall("/auth/reset-password", {
        method: "POST",
        body: { email, code, newPassword }
      });
    },
    async activateSupporter(code) {
      const data = await apiCall("/auth/supporter", {
        method: "POST",
        body: { code }
      });
      saveState({ user: data.user, quota: data.quota });
      return data;
    },

    async deleteAccount() {
      await apiCall("/auth/account", { method: "DELETE" });
      saveState({ token: "", user: null, quota: { limit: 3, used: 0, remaining: 3, role: "ospite" } });
      if (typeof window.__ciaviaClearLocalCloud === "function") {
        window.__ciaviaClearLocalCloud();
      }
      await syncWithServer();
    },

    async sendSupport({ email, nickname, oggetto, messaggio }) {
      return await apiCall("/support", {
        method: "POST",
        body: { email, nickname, oggetto, messaggio }
      });
    },

    logout() {
      if (typeof window.__ciaviaFlushCloudNow === "function") {
        window.__ciaviaFlushCloudNow();
      }
      localStorage.removeItem(KEYS.welcome);
      localStorage.removeItem("ciavia_guest_session_v1");
      try { sessionStorage.removeItem("ciavia_guest_session_v1"); } catch {}
      saveState({ token: "", user: null, quota: { limit: 3, used: 0, remaining: 3, role: "ospite" } });
      if (typeof window.__ciaviaClearLocalCloud === "function") {
        window.__ciaviaClearLocalCloud();
      }
      window.location.replace("benvenuto.html");
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      updateUI();
      syncAppConfig();
      syncWithServer();
    });
  } else {
    updateUI();
    syncAppConfig();
    syncWithServer();
  }
})();

// Stili globali pulsante Supporter, Banner Globale + Mobile Responsive
const mobileStyle = document.createElement("style");
mobileStyle.textContent = `
  .cb-supporter-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    margin-left: 8px;
    padding: 5px 12px;
    border-radius: 999px;
    background: linear-gradient(135deg, #f59e0b, #d97706);
    color: #ffffff !important;
    font-size: 12px;
    font-weight: 700;
    text-decoration: none !important;
    white-space: nowrap;
    box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
    transition: transform 0.15s ease, filter 0.15s ease;
  }
  .cb-supporter-pill:hover {
    transform: translateY(-1px);
    filter: brightness(1.08);
  }
  .cb-supporter-pill.is-empty {
    background: linear-gradient(135deg, #ef4444, #f59e0b);
    box-shadow: 0 2px 12px rgba(239, 68, 68, 0.45);
  }

  /* BANNER GLOBALE IN-APP */
  .ciavia-global-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 13px 16px;
    border-radius: 16px;
    border: 1px solid var(--border, #334155);
    background: var(--card, #1e293b);
    color: var(--text, #f1f5f9);
    box-shadow: 0 6px 20px rgba(2, 6, 23, 0.22);
    margin: 10px 0;
  }
  .ciavia-global-banner.is-info {
    border-left: 4px solid #3b82f6;
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.14), var(--card, #1e293b));
  }
  .ciavia-global-banner.is-warn {
    border-left: 4px solid #f59e0b;
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), var(--card, #1e293b));
  }
  .ciavia-global-banner.is-ok {
    border-left: 4px solid #10b981;
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.16), var(--card, #1e293b));
  }
  .ciavia-gb-main {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    min-width: 210px;
  }
  .ciavia-gb-text {
    font-size: 13.5px;
    line-height: 1.45;
    font-weight: 600;
    white-space: pre-line;
  }
  .ciavia-gb-ack {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--muted, #94a3b8);
    cursor: pointer;
    user-select: none;
  }
  .ciavia-gb-ack input {
    width: 16px;
    height: 16px;
    accent-color: var(--primary, #4f6bff);
    cursor: pointer;
  }
  .ciavia-gb-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .ciavia-gb-link {
    display: inline-flex;
    align-items: center;
    padding: 8px 14px;
    border-radius: 999px;
    background: var(--primary, #4f6bff);
    color: #ffffff !important;
    font-size: 12.5px;
    font-weight: 700;
    text-decoration: none !important;
  }
  .ciavia-gb-close {
    padding: 8px 13px;
    border-radius: 999px;
    border: 1px solid var(--border, #334155);
    background: var(--surface-subtle, #0f172a);
    color: var(--text, #f1f5f9);
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
  }
  .ciavia-gb-close:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  @media (max-width: 640px) {
    body { padding: 12px !important; }
    .top-bar { gap: 12px !important; }
    .utility-toolbar { width: 100%; gap: 8px !important; }
    .tool-tooltip, #btn-close { display: none !important; }
    .card, .hero, .nav-card { padding: 16px !important; }
    h1 { font-size: 23px !important; }
    .google-search-input { min-width: 0 !important; max-width: 100% !important; }
    table { display: block; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .cb-supporter-pill { margin-left: 0; margin-top: 6px; }
  }
`;
document.head.appendChild(mobileStyle);

// Centratura e adattamento responsivo su iPhone/mobile mantenendo libero lo zoom manuale
(function injectResponsiveLayout() {
  if (document.getElementById("ciavia-responsive-style")) return;
  const style = document.createElement("style");
  style.id = "ciavia-responsive-style";
  style.textContent = `
    html, body {
      max-width: 100%;
      overflow-x: clip;
    }
    body > .container,
    body > main,
    body > .wrap,
    body > .page,
    body > .app-shell {
      width: 100%;
      max-width: 100%;
      margin-inline: auto;
    }
    @media (max-width: 768px) {
      body {
        padding-left: max(14px, env(safe-area-inset-left)) !important;
        padding-right: max(14px, env(safe-area-inset-right)) !important;
        padding-top: max(14px, env(safe-area-inset-top)) !important;
      }
      .top-bar {
        flex-direction: column-reverse !important;
        align-items: center !important;
        gap: 12px !important;
        width: 100%;
      }
      .top-right-stack {
        margin-left: 0 !important;
        align-items: center !important;
        width: 100% !important;
        gap: 8px !important;
        flex-direction: column-reverse !important;
      }
      .brand-left {
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
      }
      .datetime-ghost {
        opacity: 0.75 !important;
        font-size: 11.5px !important;
        white-space: normal !important;
        text-align: center !important;
      }
      .utility-toolbar {
        justify-content: center !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
      }
    }
  `;
  document.head.appendChild(style);
})();

// Condivisione rapida su WhatsApp per Riepilogo Build, Ricambi e moduli futuri
(function injectWhatsAppShare() {
  function openWhatsApp(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    const url = "https://wa.me/?text=" + encodeURIComponent(clean);
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      window.location.href = url;
    }
  }

  window.CiavIAShare = { openWhatsApp };

  if (!document.getElementById("ciavia-whatsapp-style")) {
    const waStyle = document.createElement("style");
    waStyle.id = "ciavia-whatsapp-style";
    waStyle.textContent = `
      .btn-whatsapp {
        background: #25d366;
        color: #ffffff;
        border: none;
        padding: 10px 16px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 13px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        touch-action: manipulation;
        transition: background-color 0.15s ease, transform 0.15s ease;
      }
      .btn-whatsapp:hover {
        background: #1ebe5d;
        transform: translateY(-1px);
      }
    `;
    document.head.appendChild(waStyle);
  }

  function buildSummaryWhatsAppText() {
    const titleEl = document.getElementById("summary-modal-title");
    const bodyEl = document.getElementById("summary-modal-body");
    const totalEl = document.getElementById("summary-modal-total");
    if (!bodyEl) return "";

    const rows = Array.from(bodyEl.querySelectorAll(".summary-row"));
    if (!rows.length) return "";

    const items = [];
    rows.forEach((row) => {
      const cat = (row.querySelector(".badge-cat")?.textContent || "").trim();
      const code = (row.querySelector(".badge-oem")?.textContent || "").trim();
      const title = (row.querySelector(".summary-item-title")?.textContent || "").trim();
      const rowTextLower = (row.textContent || "").toLowerCase();

      if (
        rowTextLower.includes("escluso dal totale") ||
        title.toLowerCase() === "già in possesso" ||
        title.toLowerCase() === "già in garage"
      ) {
        return;
      }

      const rightBox = row.querySelector(".summary-row-right");
      const priceEl = rightBox ? rightBox.querySelector("div:last-child") : null;
      const price = (priceEl?.textContent || "").trim();

      let line = "• ";
      if (cat) line += `*${cat}:* `;
      line += title || "Articolo";
      if (code) line += ` [Cod: ${code}]`;
      if (price) line += ` — ${price}`;
      items.push(line);
    });

    if (!items.length) return "";

    const lines = [];
    const headerTitle = (titleEl?.textContent || "Riepilogo Ciav").replace(/& Checklist.*$/i, "").trim();
    lines.push(`*${headerTitle}*`);

    const sectionGuided = document.getElementById("section-guided");
    const isGuidedActive = sectionGuided ? sectionGuided.classList.contains("active") : true;
    const vehicleInput = document.getElementById(isGuidedActive ? "guided-vehicle" : "manual-vehicle-name");
    const vehicleName = (vehicleInput?.value || "").trim();
    if (vehicleName) {
      lines.push(`*Veicolo:* ${vehicleName}`);
    }

    lines.push("");
    lines.push(...items);

    const totalText = (totalEl?.textContent || "").trim();
    if (totalText) {
      lines.push("");
      lines.push(`*Totale stimato:* ${totalText}`);
    }
    lines.push("_Creato con Ciav_");

    return lines.join("\n");
  }

  function mountWhatsAppButton() {
    const modal = document.getElementById("summary-modal");
    const copyBtn = document.getElementById("btn-copy-from-modal");
    if (!modal || !copyBtn || document.getElementById("btn-whatsapp-from-modal")) return;

    const waBtn = document.createElement("button");
    waBtn.id = "btn-whatsapp-from-modal";
    waBtn.type = "button";
    waBtn.className = "btn-whatsapp";
    waBtn.textContent = "💬 WhatsApp";

    waBtn.addEventListener("click", () => {
      const msg = buildSummaryWhatsAppText();
      if (!msg) {
        window.alert("Aggiungi almeno un componente o ricambio prima di condividere su WhatsApp.");
        return;
      }
      openWhatsApp(msg);
    });

    copyBtn.insertAdjacentElement("afterend", waBtn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountWhatsAppButton);
  } else {
    mountWhatsAppButton();
  }
})();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register("./sw.js").then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

// Pillola flottante globale di caricamento con frasi dinamiche
(function injectGlobalAiLoader() {
  if (window.__ciaviaAiLoaderInstalled) return;
  window.__ciaviaAiLoaderInstalled = true;

  const AI_PATHS = ["/viaggi", "/eventi", "/ricambi", "/build", "/cerca", "/prezzo", "/scrittura", "/ia", "/dieta", "/sport", "/concorsi"];

  const MESSAGES_BY_PATH = {
    "/concorsi": [
      "Cerco bandi, scadenze e link ufficiali...",
      "Preparo quesiti e spiegazioni per il quiz...",
      "Quasi pronto, impagino i risultati..."
    ],
    "/dieta": [
      "Calcolo fabbisogno e strategia nutrizionale...",
      "Bilancio pasti, porzioni e ingredienti...",
      "Preparo il tuo piano alimentare..."
    ],
    "/viaggi": [
      "Cerco le tratte e le alternative migliori...",
      "Controllo collegamenti e compagnie...",
      "Preparo la scheda di viaggio..."
    ],
    "/sport": [
      "Controllo palinsesti TV, orari e dirette...",
      "Verifico classifiche e prossimi turni...",
      "Preparo la scheda sportiva per te..."
    ],
    "/eventi": [
      "Esploro eventi e locali in zona...",
      "Verifico indirizzi e contatti reali...",
      "Organizzo i risultati per te..."
    ],
    "/ricambi": [
      "Controllo compatibilità e codici ricambio...",
      "Confronto le migliori alternative...",
      "Preparo la lista ricambi..."
    ],
    "/build": [
      "Abbino CPU, GPU e componenti compatibili...",
      "Verifico equilibrio e budget della build...",
      "Quasi pronto, impagino la configurazione..."
    ],
    "/cerca": [
      "Cerco i titoli più aggiornati...",
      "Controllo piattaforme, voti e demo...",
      "Preparo il catalogo giochi..."
    ],
    "/prezzo": [
      "Verifico il prezzo aggiornato sullo store...",
      "Controllo eventuale demo gratuita..."
    ],
    "/scrittura": [
      "Imposto tono e struttura del testo...",
      "Rifinisco i dettagli per renderlo pronto all'uso..."
    ],
    "/ia": [
      "Elaborazione risposta in corso...",
      "Metto in ordine i punti principali..."
    ]
  };

  if (!document.getElementById("ciavia-ai-loader-style")) {
    const st = document.createElement("style");
    st.id = "ciavia-ai-loader-style";
    st.textContent = `
      .ciavia-loader-pill {
        position: fixed;
        left: 50%;
        bottom: max(16px, env(safe-area-inset-bottom));
        transform: translateX(-50%) translateY(20px);
        z-index: 99998;
        display: flex;
        align-items: center;
        gap: 11px;
        width: min(92vw, 390px);
        padding: 10px 14px 12px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.96);
        color: #182032;
        border: 1px solid #e5e9f2;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        opacity: 0;
        pointer-events: none;
        overflow: hidden;
        transition: opacity 0.22s ease, transform 0.22s ease;
      }
      body.dark-theme .ciavia-loader-pill {
        background: rgba(30, 41, 59, 0.96);
        color: #f1f5f9;
        border-color: #334155;
        box-shadow: 0 12px 30px rgba(2, 6, 23, 0.55);
      }
      .ciavia-loader-pill.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .ciavia-loader-dot {
        width: 28px;
        height: 28px;
        border-radius: 999px;
        border: 3px solid #3b5bfd;
        border-right-color: transparent;
        flex-shrink: 0;
        animation: ciaviaSpin 0.9s linear infinite;
      }
      .ciavia-loader-body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ciavia-loader-msg {
        font-size: 13px;
        font-weight: 700;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ciavia-loader-sub {
        font-size: 11px;
        opacity: 0.72;
        font-weight: 600;
      }
      .ciavia-loader-timer {
        font-size: 11.5px;
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 999px;
        background: rgba(59, 91, 253, 0.12);
        color: #3b5bfd;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }
      body.dark-theme .ciavia-loader-timer {
        background: rgba(79, 107, 255, 0.24);
        color: #93c5fd;
      }
      .ciavia-loader-bar {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 3px;
        width: 40%;
        background: linear-gradient(90deg, #3b5bfd, #38bdf8);
        animation: ciaviaSlide 1.3s ease-in-out infinite;
      }
      @keyframes ciaviaSpin {
        to { transform: rotate(360deg); }
      }
      @keyframes ciaviaSlide {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(350%); }
      }
    `;
    document.head.appendChild(st);
  }

  let pillEl = null;
  let activeRequests = 0;
  let showDelayTimer = null;
  let tickTimer = null;
  let startTime = 0;
  let currentMessages = ["Elaborazione in corso..."];

  function ensurePill() {
    if (pillEl) return pillEl;
    pillEl = document.createElement("div");
    pillEl.className = "ciavia-loader-pill";
    pillEl.setAttribute("role", "status");
    pillEl.setAttribute("aria-live", "polite");
    pillEl.innerHTML = `
      <div class="ciavia-loader-dot" aria-hidden="true"></div>
      <div class="ciavia-loader-body">
        <div class="ciavia-loader-msg">Elaborazione in corso...</div>
        <div class="ciavia-loader-sub">Ricerca in corso</div>
      </div>
      <div class="ciavia-loader-timer">0s</div>
      <div class="ciavia-loader-bar"></div>
    `;
    document.body.appendChild(pillEl);
    return pillEl;
  }

  function startLoader(matchedPath) {
    activeRequests++;
    currentMessages = MESSAGES_BY_PATH[matchedPath] || ["Elaborazione in corso..."];

    if (activeRequests > 1) return;

    startTime = Date.now();
    clearTimeout(showDelayTimer);
    clearInterval(tickTimer);

    showDelayTimer = setTimeout(() => {
      if (activeRequests <= 0) return;
      const el = ensurePill();
      const msgEl = el.querySelector(".ciavia-loader-msg");
      const subEl = el.querySelector(".ciavia-loader-sub");
      const timerEl = el.querySelector(".ciavia-loader-timer");

      const updateTick = () => {
        const sec = Math.floor((Date.now() - startTime) / 1000);
        if (timerEl) timerEl.textContent = `${sec}s`;
        const idx = Math.floor(sec / 3.5) % currentMessages.length;
        if (msgEl) msgEl.textContent = currentMessages[idx];
        if (subEl) {
          subEl.textContent = sec >= 12
            ? "Il server si sta svegliando, quasi pronto..."
            : "Elaborazione in corso";
        }
      };

      updateTick();
      el.classList.add("show");
      tickTimer = setInterval(updateTick, 500);
    }, 350);
  }

  function stopLoader() {
    activeRequests = Math.max(0, activeRequests - 1);
    if (activeRequests > 0) return;
    clearTimeout(showDelayTimer);
    clearInterval(tickTimer);
    if (pillEl) pillEl.classList.remove("show");
  }

  function matchAiPath(input) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    if (!urlStr.includes("crea-build-server.onrender.com")) return null;
    for (const p of AI_PATHS) {
      if (urlStr.endsWith(p) || urlStr.includes(p + "?")) return p;
    }
    return null;
  }

  const originalFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const matched = matchAiPath(input);
    if (!matched) return originalFetch(input, init);

    startLoader(matched);
    return originalFetch(input, init).finally(stopLoader);
  };
})();

// Sincronizzazione Cloud automatica (0 token, stato gestito nel Menu unico)
(function injectCloudSync() {
  if (window.__ciaviaCloudSyncInstalled) return;
  window.__ciaviaCloudSyncInstalled = true;

  const CLOUD_KEYS = [
    "ciavia_garage_v1",
    "ciavia_saved_builds_v1",
    "ciavia_saved_events_v1",
    "ciavia_viaggi_saved_v1",
    "ciavia_dieta_profile_v1",
    "ciavia_dieta_plan_v1",
    "ciavia_dieta_menu_v1",
    "ciavia_sport_prefs_v1",
    "ciavia_sport_archive_v1",
    "ciavia_scrittura_history_v1",
    "ciavia_concorsi_saved_v1",
    "ciavia_concorsi_progress_v1",
    "ciavia_controtesi_saved_v1",
    "ciavia_giochi_wishlist_v1",
    "ciavia_giochi_searches_v1",
    "ciavia_home_layout_v2",
    "ciavia_home_layout_v3",
    "ciavia_user_theme_override_v1"
  ];
  const TOKEN_KEY = "creabuild_auth_token_v1";
  const API_BASE = (window.CreaBuildQuota && window.CreaBuildQuota.API_BASE) || "https://crea-build-server.onrender.com";

  let cloudReady = false;
  let isApplyingRemote = false;
  let pushTimer = null;
  let currentCloudState = "hidden";
  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;

  function getAuthToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }

  function clearLocalCloudCache() {
    clearTimeout(pushTimer);
    pushTimer = null;
    cloudReady = false;
    isApplyingRemote = true;
    try {
      for (const k of CLOUD_KEYS) {
        origRemoveItem.call(localStorage, k);
      }
    } finally {
      isApplyingRemote = false;
    }
    if (window.CiavIATheme && typeof window.CiavIATheme.resetToDefault === "function") {
      try { window.CiavIATheme.resetToDefault(); } catch {}
    }
    if (typeof window.updateLocalBadges === "function") {
      try { window.updateLocalBadges(); } catch {}
    }
    window.dispatchEvent(new CustomEvent("ciavia:cloud-synced"));
  }

  function flushCloudNow() {
    const token = getAuthToken();
    if (!token || !cloudReady || !pushTimer) return;
    clearTimeout(pushTimer);
    pushTimer = null;
    try {
      fetch(API_BASE + "/cloud/data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({ data: readLocalBundle() }),
        keepalive: true
      }).catch(() => {});
    } catch {}
  }

  window.__ciaviaClearLocalCloud = clearLocalCloudCache;
  window.__ciaviaFlushCloudNow = flushCloudNow;

  if (!getAuthToken()) {
    clearLocalCloudCache();
  }

  if (!document.getElementById("ciavia-cloud-badge-style")) {
    const st = document.createElement("style");
    st.id = "ciavia-cloud-badge-style";
    st.textContent = `
      .cb-quota-stack {
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;
      }
      .cb-cloud-toast {
        position: fixed;
        left: 50%;
        bottom: max(18px, env(safe-area-inset-bottom));
        transform: translateX(-50%) translateY(10px);
        z-index: 100001;
        padding: 9px 15px;
        border-radius: 999px;
        background: #182032;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 700;
        white-space: nowrap;
        max-width: 92vw;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 10px 25px rgba(15, 23, 42, 0.28);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      body.dark-theme .cb-cloud-toast {
        background: #f1f5f9;
        color: #0f172a;
      }
      .cb-cloud-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(st);
  }

  let cloudToastTimer = null;
  function showCloudStatusToast(msg) {
    let toast = document.getElementById("ciavia-cloud-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ciavia-cloud-toast";
      toast.className = "cb-cloud-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    window.__ciaviaStatusToast = showCloudStatusToast;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(cloudToastTimer);
    cloudToastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }
  window.__ciaviaStatusToast = showCloudStatusToast;

  function setCloudState(state) {
    currentCloudState = getAuthToken() ? state : "hidden";
    window.__ciaviaCloudState = {
      state: currentCloudState,
      label: currentCloudState === "syncing"
        ? "Cloud: salvataggio in corso..."
        : (currentCloudState === "offline"
          ? "Cloud: modalità locale (offline)"
          : (currentCloudState === "synced" ? "Cloud: dati sincronizzati" : "Cloud: solo utenti registrati")),
      toastMsg: currentCloudState === "syncing"
        ? "☁️ Salvataggio nel Cloud in corso..."
        : (currentCloudState === "offline"
          ? "☁️ Modalità Locale: server non raggiungibile"
          : (currentCloudState === "synced"
            ? "☁️ Dati sincronizzati nel Cloud"
            : "🔒 Accedi per sincronizzare i dati nel Cloud"))
    };
  }
  setCloudState(getAuthToken() ? "synced" : "hidden");

  function readLocalBundle() {
    const out = {};
    for (const k of CLOUD_KEYS) {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        try { out[k] = JSON.parse(raw); } catch { out[k] = raw; }
      }
    }
    return out;
  }

  async function pushToCloud() {
    const token = getAuthToken();
    if (!token || !cloudReady) return;
    setCloudState("syncing");
    try {
      const res = await fetch(API_BASE + "/cloud/data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({ data: readLocalBundle() })
      });
      setCloudState(res.ok ? "synced" : "offline");
    } catch {
      setCloudState("offline");
    }
  }

  function schedulePush() {
    if (!cloudReady || isApplyingRemote || !getAuthToken()) return;
    setCloudState("syncing");
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushToCloud, 1500);
  }

  async function pullFromCloud() {
    const token = getAuthToken();
    if (!token) {
      clearLocalCloudCache();
      setCloudState("hidden");
      return;
    }
    setCloudState("syncing");
    try {
      const res = await fetch(API_BASE + "/cloud/data", {
        method: "GET",
        headers: { "Authorization": "Bearer " + token }
      });
      if (!res.ok) {
        setCloudState("offline");
        return;
      }
      const json = await res.json().catch(() => ({}));
      const remote = (json && json.data && typeof json.data === "object") ? json.data : {};
      const remoteKeys = Object.keys(remote).filter(k => CLOUD_KEYS.includes(k));

      if (remoteKeys.length > 0) {
        isApplyingRemote = true;
        try {
          for (const k of CLOUD_KEYS) {
            if (Object.prototype.hasOwnProperty.call(remote, k) && remote[k] !== null && remote[k] !== undefined) {
              const val = typeof remote[k] === "string" ? remote[k] : JSON.stringify(remote[k]);
              origSetItem.call(localStorage, k, val);
            }
          }
        } finally {
          isApplyingRemote = false;
        }
        cloudReady = true;
        setCloudState("synced");
        if (window.CiavIATheme && typeof window.CiavIATheme.getCurrentPresetId === "function") {
          try { window.CiavIATheme.setPreset(window.CiavIATheme.getCurrentPresetId()); } catch {}
        }
        if (typeof window.updateLocalBadges === "function") {
          try { window.updateLocalBadges(); } catch {}
        }
        window.dispatchEvent(new CustomEvent("ciavia:cloud-synced"));
      } else {
        cloudReady = true;
        if (Object.keys(readLocalBundle()).length > 0) {
          pushToCloud();
        } else {
          setCloudState("synced");
        }
      }
    } catch {
      setCloudState("offline");
    }
  }

  function showGuestSaveModal() {
    let backdrop = document.getElementById("ciavia-guest-save-modal");
    if (!backdrop) {
      if (!document.getElementById("ciavia-guest-modal-style")) {
        const st = document.createElement("style");
        st.id = "ciavia-guest-modal-style";
        st.textContent = `
          .ciavia-guest-backdrop {
            position: fixed;
            inset: 0;
            z-index: 99999;
            background: rgba(15, 23, 42, 0.58);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
          }
          .ciavia-guest-box {
            width: min(94vw, 390px);
            background: #ffffff;
            color: #182032;
            border: 1px solid #e5e9f2;
            border-radius: 18px;
            padding: 22px 20px;
            box-shadow: 0 20px 45px rgba(15, 23, 42, 0.28);
            text-align: center;
          }
          body.dark-theme .ciavia-guest-box {
            background: #1e293b;
            color: #f1f5f9;
            border-color: #334155;
          }
          .ciavia-guest-box h3 {
            margin: 0 0 10px;
            font-size: 18px;
          }
          .ciavia-guest-box p {
            margin: 0 0 14px;
            font-size: 14px;
            line-height: 1.45;
            opacity: 0.9;
          }
          .ciavia-guest-actions {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-top: 14px;
          }
          .ciavia-guest-btn-primary {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 11px 16px;
            border-radius: 12px;
            background: linear-gradient(135deg, #3b5bfd, #2563eb);
            color: #ffffff !important;
            font-weight: 700;
            font-size: 14px;
            text-decoration: none !important;
          }
          .ciavia-guest-btn-close {
            padding: 9px 14px;
            border-radius: 10px;
            border: 1px solid #cbd5e1;
            background: transparent;
            color: inherit;
            font-weight: 600;
            font-size: 13px;
            cursor: pointer;
          }
          body.dark-theme .ciavia-guest-btn-close {
            border-color: #475569;
          }
        `;
        document.head.appendChild(st);
      }

      backdrop = document.createElement("div");
      backdrop.id = "ciavia-guest-save-modal";
      backdrop.className = "ciavia-guest-backdrop";
      backdrop.innerHTML = `
        <div class="ciavia-guest-box" role="dialog" aria-modal="true">
          <h3>🔒 Salvataggio nel Cloud</h3>
          <p>Crea un account gratuito per salvare i tuoi dati nel Cloud e avere 10 token al giorno (invece di 3).</p>
          <div class="ciavia-guest-actions">
            <a class="ciavia-guest-btn-primary" href="login.html">🚀 Registrati o Accedi gratis</a>
            <button type="button" class="ciavia-guest-btn-close" id="ciavia-guest-close-btn">Continua come ospite</button>
          </div>
        </div>
      `;
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop || e.target.id === "ciavia-guest-close-btn") {
          backdrop.remove();
        }
      });
      document.body.appendChild(backdrop);
    }
  }

  Storage.prototype.setItem = function (key, value) {
    if (this === window.localStorage && CLOUD_KEYS.includes(key)) {
      if (!getAuthToken()) {
        // Consenti sempre la personalizzazione locale della Home e del Tema anche agli ospiti
        if (key === "ciavia_home_layout_v2" || key === "ciavia_home_layout_v3" || key === "ciavia_user_theme_override_v1") {
          origSetItem.call(this, key, value);
          return;
        }
        const v = String(value || "").trim();
        const prev = localStorage.getItem(key) || "";
        if (!v || v === "[]" || v === "{}" || v.length < prev.length) {
          origSetItem.call(this, key, value);
          return;
        }
        showGuestSaveModal();
        return;
      }
      origSetItem.call(this, key, value);
      schedulePush();
      return;
    }
    origSetItem.call(this, key, value);
  };

  Storage.prototype.removeItem = function (key) {
    origRemoveItem.call(this, key);
    if (this === window.localStorage && CLOUD_KEYS.includes(key)) {
      schedulePush();
    }
  };

  if (window.CreaBuildQuota) {
    window.CreaBuildQuota.syncCloudNow = pullFromCloud;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pullFromCloud);
  } else {
    pullFromCloud();
  }
})();

// --- TELEMETRIA SILENZIOSA (0 TOKEN) ---
(function () {
  function getApiBase() {
    return (window.CreaBuildQuota && window.CreaBuildQuota.API_BASE) || "https://crea-build-server.onrender.com";
  }

  function getHeaders() {
    if (window.CreaBuildQuota && typeof window.CreaBuildQuota.getAuthHeaders === "function") {
      return window.CreaBuildQuota.getAuthHeaders();
    }
    return { "Content-Type": "application/json" };
  }

  function detectDevice() {
    const w = window.innerWidth || 0;
    const ua = navigator.userAgent || "";
    if (/ipad|tablet/i.test(ua) || (w >= 681 && w <= 1024 && "ontouchstart" in window)) return "tablet";
    if (w <= 680 || /mobi|android|iphone/i.test(ua)) return "mobile";
    return "desktop";
  }

  function detectTheme() {
    return localStorage.getItem("creabuild_theme_mode") === "dark" ? "dark" : "light";
  }

  function detectModulo() {
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase().replace(/\.html$/, "");
    if (!file || file === "index") return "home";
    return file.replace(/[^a-z0-9_-]/g, "").slice(0, 40) || "home";
  }

  function track(tipoEvento, modulo, dettaglio = null, extra = {}) {
    try {
      const payload = {
        tipo_evento: tipoEvento,
        modulo: modulo || detectModulo(),
        dettaglio: dettaglio || null,
        dispositivo: detectDevice(),
        tema: detectTheme(),
        esito_ok: extra.esito_ok !== false,
        durata_ms: typeof extra.durata_ms === "number" ? extra.durata_ms : null
      };

      fetch(`${getApiBase()}/telemetry`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch {}
  }

  window.CiavIATelemetry = { track, detectDevice, detectTheme, detectModulo };

  window.addEventListener("load", () => {
    setTimeout(() => {
      track("page_view", detectModulo());
    }, 800);
  });
})();

// --- BARRA NAVIGAZIONE UNIFICATA (SOLO ICONE + DOPPIO TAP PROFILO + STILE UNIFORME) ---
(function injectCleanNavBar() {
  if (window.__ciaviaCleanNavInstalled) return;
  window.__ciaviaCleanNavInstalled = true;

  const pageFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const isHomePage = pageFile === "" || pageFile === "index.html";

  if (!document.getElementById("ciavia-clean-nav-style")) {
    const st = document.createElement("style");
    st.id = "ciavia-clean-nav-style";
    st.textContent = `
      .ciavia-moved-to-menu {
        display: none !important;
      }
      /* LOGO CON MICRO-SCRITTA SOTTO */
      .ciavia-arc-logo {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        flex-shrink: 0;
      }
      .ciavia-brand-micro {
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #cbd5e1;
        line-height: 1;
        opacity: 0.85;
      }
      /* NASCONDE DESCRIZIONI SUPERFLUE */
      .brand-tagline,
      .tile-body p,
      .picker-desc {
        display: none !important;
      }
      /* TESTATA BANNER ORIZZONTALE MINIMAL */
      .top-bar {
        background: linear-gradient(135deg, var(--cv-ban-start, #1e3a8a), var(--cv-ban-end, #0f172a)) !important;
        border: 1px solid var(--cv-ban-border, #3b82f6) !important;
        border-radius: var(--cv-ban-r, 20px) !important;
        padding: 13px 16px !important;
        box-shadow: 0 6px 22px rgba(2, 6, 23, 0.25), 0 0 var(--cv-ban-glow, 12px) rgba(59, 130, 246, 0.22) !important;
        color: #f1f5f9 !important;
      }
      .top-bar .brand-text h1,
      .top-bar .brand-inline h1 {
        color: #f1f5f9 !important;
      }
      .top-bar .brand-tagline {
        color: #cbd5e1 !important;
      }
      .top-bar .datetime-ghost {
        color: #94a3b8 !important;
      }
      .top-controls {
        width: 100% !important;
        align-items: stretch !important;
        margin-left: 0 !important;
      }
      /* GRIGLIA A 3 COLONNE: MENU SX / HOME CENTRO / PROFILO DX */
      .utility-toolbar {
        width: 100% !important;
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
        align-items: center !important;
        gap: 10px !important;
      }
      .ciavia-nav-left {
        justify-self: start;
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .ciavia-nav-center {
        justify-self: center;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ciavia-nav-right {
        justify-self: end;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        max-width: 100%;
        min-width: 0;
      }
      /* TASTI SOLO ICONA CON ESPANSIONE AL CLICK */
      .tool-btn.ciavia-nav-pill {
        width: var(--cv-nav-h, 42px) !important;
        min-width: var(--cv-nav-h, 42px) !important;
        height: var(--cv-nav-h, 42px) !important;
        min-height: var(--cv-nav-h, 42px) !important;
        padding: 0 !important;
        border-radius: var(--cv-nav-r, 999px) !important;
        gap: 0 !important;
        font-size: 17px !important;
        font-weight: 700 !important;
        white-space: nowrap !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        background: rgba(15, 23, 42, 0.68) !important;
        color: #f1f5f9 !important;
        border: 1px solid rgba(148, 163, 184, 0.35) !important;
        box-shadow: 0 2px 10px rgba(2, 6, 23, 0.25) !important;
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        transition: all 0.18s ease !important;
      }
      .tool-btn.ciavia-nav-pill:hover,
      .tool-btn.ciavia-nav-pill:focus-visible {
        border-color: var(--cv-nav-accent, #3b82f6) !important;
        background: rgba(30, 41, 59, 0.92) !important;
        box-shadow: 0 0 var(--cv-nav-glow, 10px) rgba(59, 130, 246, 0.45) !important;
        transform: translateY(-1px);
      }
      .tool-btn.ciavia-nav-pill.is-active-home {
        border-color: var(--cv-nav-accent, #3b82f6) !important;
        background: rgba(59, 130, 246, 0.24) !important;
        color: #ffffff !important;
        box-shadow: 0 0 var(--cv-nav-glow, 10px) rgba(59, 130, 246, 0.38) !important;
      }
      /* PROFILO: SOLO ICONA A RIPOSO, RIVELA NICKNAME AL 1° CLICK */
      .tool-btn.ciavia-login-pill [data-profile-label] {
        display: inline-block !important;
        max-width: 0 !important;
        opacity: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        font-size: var(--cv-nav-fs, 13px) !important;
        transition: max-width 0.2s ease, opacity 0.18s ease !important;
      }
      .tool-btn.ciavia-login-pill.is-armed {
        width: auto !important;
        max-width: 158px !important;
        padding: 0 13px !important;
        gap: 7px !important;
        border-color: var(--cv-nav-accent, #3b82f6) !important;
        background: rgba(59, 130, 246, 0.26) !important;
      }
      .tool-btn.ciavia-login-pill.is-armed [data-profile-label] {
        max-width: 96px !important;
        opacity: 1 !important;
      }
      /* CLASSE UNIVERSALE PER TASTI A DOPPIO TAP IN TUTTA LA SUITE */
      .ciavia-arm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0;
        height: 40px;
        min-width: 40px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1px solid var(--border, #334155);
        background: var(--surface-subtle, #0f172a);
        color: var(--text, #f1f5f9);
        font-family: inherit;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
        transition: all 0.18s ease;
      }
      .ciavia-arm-btn .arm-label {
        max-width: 0;
        opacity: 0;
        overflow: hidden;
        white-space: nowrap;
        transition: max-width 0.2s ease, opacity 0.18s ease;
      }
      .ciavia-arm-btn.is-armed {
        gap: 7px;
        padding: 0 14px;
        border-color: var(--primary, #3b82f6);
        background: var(--primary-soft, rgba(59, 130, 246, 0.18));
      }
      .ciavia-arm-btn.is-armed .arm-label {
        max-width: 140px;
        opacity: 1;
      }
      .ciavia-nav-pill + .tool-tooltip {
        display: none !important;
      }
      .ciavia-menu-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
      }
      /* VELO SCURO OPACO SUL RESTO DELLA PAGINA QUANDO IL MENU È APERTO */
      .ciavia-menu-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.68);
        backdrop-filter: blur(3px);
        -webkit-backdrop-filter: blur(3px);
        display: none;
        z-index: 99985;
      }
      .ciavia-menu-backdrop.open {
        display: block;
      }
      .ciavia-menu-dropdown {
        position: absolute;
        top: calc(100% + 10px);
        left: 0;
        min-width: 256px;
        max-width: min(92vw, 310px);
        background: #0f172a;
        color: #f1f5f9;
        border: 1px solid #475569;
        border-radius: 16px;
        padding: 7px;
        box-shadow: 0 20px 46px rgba(2, 6, 23, 0.78);
        display: none;
        flex-direction: column;
        gap: 4px;
        z-index: 99992;
      }
      body:not(.dark-theme) .ciavia-menu-dropdown {
        background: #ffffff;
        color: #0f172a;
        border-color: #cbd5e1;
        box-shadow: 0 20px 46px rgba(15, 23, 42, 0.34);
      }
      .ciavia-menu-dropdown.open {
        display: flex;
      }
      .ciavia-menu-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 13px;
        border: none;
        border-radius: 11px;
        background: transparent;
        color: inherit;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 600;
        text-align: left;
        text-decoration: none;
        cursor: pointer;
        touch-action: manipulation;
        transition: background-color 0.15s ease;
      }
      .ciavia-menu-item:hover {
        background: rgba(148, 163, 184, 0.16);
      }
      .ciavia-menu-item-left {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .ciavia-menu-back {
        justify-content: flex-start;
        font-weight: 800;
        border-bottom: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 11px 11px 4px 4px;
        margin-bottom: 2px;
      }
      .ciavia-acc-section {
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 12px;
        background: rgba(30, 41, 59, 0.96);
        overflow: hidden;
      }
      body:not(.dark-theme) .ciavia-acc-section {
        background: #f8fafc;
        border-color: #cbd5e1;
      }
      .ciavia-acc-trigger {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border: none;
        background: transparent;
        color: inherit;
        font-family: inherit;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .ciavia-acc-trigger:hover {
        background: rgba(148, 163, 184, 0.14);
      }
      .ciavia-acc-body {
        display: none;
        padding: 4px 10px 10px;
        gap: 6px;
        flex-direction: column;
      }
      .ciavia-acc-body.open {
        display: flex;
      }
      .ciavia-mode-pair {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .ciavia-theme-choice {
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.28);
        background: #0f172a;
        color: #f1f5f9;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        text-align: left;
      }
      body:not(.dark-theme) .ciavia-theme-choice {
        background: #ffffff;
        color: #0f172a;
        border-color: #cbd5e1;
      }
      .ciavia-theme-choice.active {
        background: var(--primary, #4f6bff);
        border-color: var(--primary, #4f6bff);
        color: #ffffff;
      }
      .ciavia-preset-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .ciavia-menu-item.is-quota {
        justify-content: flex-start;
        background: rgba(59, 130, 246, 0.18);
        color: #60a5fa;
        font-weight: 700;
      }
      body:not(.dark-theme) .ciavia-menu-item.is-quota {
        background: #eef2ff;
        color: #2563eb;
      }
      .ciavia-menu-item.is-cloud {
        justify-content: flex-start;
        font-size: 12.5px;
        opacity: 0.85;
        border-top: 1px solid rgba(148, 163, 184, 0.24);
        border-radius: 0 0 10px 10px;
        margin-top: 2px;
      }
      .ciavia-menu-item.is-install {
        justify-content: flex-start;
        color: #60a5fa;
      }
      body:not(.dark-theme) .ciavia-menu-item.is-install {
        color: #2563eb;
      }
      @media (max-width: 680px) {
        .top-bar {
          padding: 12px 13px !important;
        }
        .tool-btn.ciavia-login-pill.is-armed {
          max-width: 136px !important;
        }
        .tool-btn.ciavia-login-pill.is-armed [data-profile-label] {
          max-width: 78px !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  // Helper universale per tasti a doppio tap (1° tap rivela etichetta, 2° tap esegue)
  const globalArmTimers = new WeakMap();
  function bindGlobalArmButton(btn, onConfirm) {
    if (!btn || btn.dataset.ciaviaArmBound === "1") return;
    btn.dataset.ciaviaArmBound = "1";
    btn.addEventListener("click", (e) => {
      if (!btn.classList.contains("is-armed")) {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll(".ciavia-arm-btn.is-armed, .ciavia-login-pill.is-armed").forEach(el => {
          if (el !== btn) el.classList.remove("is-armed");
        });
        btn.classList.add("is-armed");
        clearTimeout(globalArmTimers.get(btn));
        globalArmTimers.set(btn, setTimeout(() => btn.classList.remove("is-armed"), 4000));
        return;
      }
      clearTimeout(globalArmTimers.get(btn));
      btn.classList.remove("is-armed");
      if (typeof onConfirm === "function") {
        e.preventDefault();
        onConfirm(e);
      }
    });
  }

  window.CiavIAUi = {
    bindArmButton: bindGlobalArmButton,
    scanArmButtons(root = document) {
      root.querySelectorAll("[data-arm-label]").forEach(btn => {
        if (!btn.querySelector(".arm-label")) {
          const icon = btn.innerHTML;
          const lbl = btn.getAttribute("data-arm-label") || "";
          btn.classList.add("ciavia-arm-btn");
          btn.innerHTML = `<span>${icon}</span><span class="arm-label">${lbl}</span>`;
        }
        bindGlobalArmButton(btn);
      });
    }
  };

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".ciavia-arm-btn") && !e.target.closest(".ciavia-login-pill")) {
      document.querySelectorAll(".ciavia-arm-btn.is-armed, .ciavia-login-pill.is-armed").forEach(el => {
        el.classList.remove("is-armed");
      });
    }
  });

  function hideStandaloneAssistenzaLinks() {
    if (pageFile === "assistenza.html") return;
    document.querySelectorAll('a[href*="assistenza.html"]').forEach(el => {
      if (el.closest(".ciavia-menu-dropdown") || el.closest(".ciavia-sup-box")) return;
      if (el.classList.contains("app-tile") || el.classList.contains("tool-btn") || el.closest(".tool-action")) {
        const target = el.closest(".tool-action") || el;
        target.classList.add("ciavia-moved-to-menu");
      }
    });
  }

  function setupCleanNav() {
    hideStandaloneAssistenzaLinks();
    window.CiavIAUi.scanArmButtons();

    const toolbar = document.querySelector(".utility-toolbar");
    if (!toolbar || toolbar.dataset.cleanNavReady === "1") return;
    toolbar.dataset.cleanNavReady = "1";

    const cfg = window.CreaBuildQuota ? window.CreaBuildQuota.getAppConfig() : null;
    const uTheme = (cfg && cfg.ui_theme) || {};

    let homeLink = toolbar.querySelector('a.tool-btn[href="index.html"]');
    const loginLink = toolbar.querySelector('a.tool-btn[href*="login.html"]');
    const quotaBadge = toolbar.querySelector("[data-quota-badge]");
    const themeBtn = toolbar.querySelector("#btn-theme");
    const customizeBtn = toolbar.querySelector("#btn-customize-home");
    const testerWrap = toolbar.querySelector("#tester-action-wrap");
    const installWrap = toolbar.querySelector("#install-action-wrap");
    const installBtn = toolbar.querySelector("#btn-install-app");

    // 1. Tasto Home centrale (SOLO ICONA)
    if (!homeLink) {
      homeLink = document.createElement("a");
      homeLink.href = "index.html";
      homeLink.className = "tool-btn";
      homeLink.setAttribute("aria-label", "Home");
      homeLink.innerHTML = `<span id="ciavia-nav-icon-home">${uTheme.iconHome || "🏠"}</span>`;
    } else {
      const firstSpan = homeLink.querySelector("span");
      homeLink.innerHTML = `<span id="ciavia-nav-icon-home">${(firstSpan && firstSpan.textContent.trim()) || uTheme.iconHome || "🏠"}</span>`;
    }
    homeLink.classList.add("ciavia-nav-pill");
    if (isHomePage) homeLink.classList.add("is-active-home");

    // 2. Tasto Profilo / Login a destra (SOLO ICONA; SE LOGGATO AL 1° CLICK MOSTRA NICKNAME)
    if (loginLink) {
      loginLink.classList.add("ciavia-nav-pill", "ciavia-login-pill");
      const firstSpan = loginLink.querySelector("span");
      if (firstSpan && !firstSpan.hasAttribute("data-profile-label")) {
        firstSpan.id = "ciavia-nav-icon-profile";
        firstSpan.textContent = uTheme.iconProfile || "👤";
      }
      let profLbl = loginLink.querySelector("[data-profile-label]");
      if (!profLbl) {
        profLbl = document.createElement("span");
        profLbl.setAttribute("data-profile-label", "");
        profLbl.textContent = "Accedi";
        loginLink.appendChild(profLbl);
      }

      const curUser = window.CreaBuildQuota ? window.CreaBuildQuota.getUser() : null;
      if (curUser) {
        profLbl.textContent = curUser.nickname || "Profilo";
        loginLink.dataset.loggedIn = "1";
      }

      let loginArmTimer = null;
      loginLink.addEventListener("click", (e) => {
        const u = window.CreaBuildQuota ? window.CreaBuildQuota.getUser() : null;
        if (!u) return; // Ospite: apre subito login.html

        if (!loginLink.classList.contains("is-armed")) {
          e.preventDefault();
          e.stopPropagation();
          profLbl.textContent = u.nickname || "Profilo";
          loginLink.classList.add("is-armed");
          clearTimeout(loginArmTimer);
          loginArmTimer = setTimeout(() => loginLink.classList.remove("is-armed"), 4000);
        } else {
          clearTimeout(loginArmTimer);
          loginLink.classList.remove("is-armed");
        }
      });
    }

    // 3. Nascondi tasti secondari dalla barra principale
    const hideNode = (el) => {
      if (!el) return;
      const target = el.closest(".tool-action") || el;
      target.classList.add("ciavia-moved-to-menu");
    };
    hideNode(themeBtn);
    hideNode(customizeBtn);
    if (testerWrap) testerWrap.classList.add("ciavia-moved-to-menu");
    if (installWrap) installWrap.classList.add("ciavia-moved-to-menu");

    // 4. Il contatore token vive nel dock in basso a destra: rimuovi ingombri extra nella testata
    if (quotaBadge) {
      const quotaStack = quotaBadge.closest(".cb-quota-stack");
      const supPill = toolbar.querySelector(".cb-supporter-pill");
      (quotaStack || quotaBadge).classList.add("ciavia-moved-to-menu");
      if (supPill) supPill.classList.add("ciavia-moved-to-menu");
    }

    // 5. Colonna SINISTRA: ☰ Menu unico (SOLO ICONA)
    const leftSlot = document.createElement("div");
    leftSlot.className = "ciavia-nav-left";

    const menuWrap = document.createElement("div");
    menuWrap.className = "ciavia-menu-wrap";

    let menuBackdrop = document.getElementById("ciavia-menu-backdrop");
    if (!menuBackdrop) {
      menuBackdrop = document.createElement("div");
      menuBackdrop.id = "ciavia-menu-backdrop";
      menuBackdrop.className = "ciavia-menu-backdrop";
      document.body.appendChild(menuBackdrop);
    }

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "tool-btn ciavia-nav-pill";
    menuBtn.setAttribute("aria-label", "Menu");
    menuBtn.setAttribute("aria-haspopup", "true");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.innerHTML = `<span id="ciavia-nav-icon-menu">${uTheme.iconMenu || "☰"}</span>`;

    const dropdown = document.createElement("div");
    dropdown.className = "ciavia-menu-dropdown";
    dropdown.setAttribute("role", "menu");

    let menuView = "main"; // "main" | "appearance"
    let openAccordion = null; // null | "mode" | "style"

    function renderAppearanceView() {
      dropdown.innerHTML = "";

      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "ciavia-menu-item ciavia-menu-back";
      backBtn.innerHTML = `<span class="ciavia-menu-item-left"><span>←</span><span>Aspetto & Tema</span></span>`;
      backBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        menuView = "main";
        openAccordion = null;
        buildMenuItems();
      });
      dropdown.appendChild(backBtn);

      const isDark = document.body.classList.contains("dark-theme");

      // Sezione 1: Modalità grafica (apribile/chiudibile al click)
      const modeSec = document.createElement("div");
      modeSec.className = "ciavia-acc-section";

      const modeTrigger = document.createElement("button");
      modeTrigger.type = "button";
      modeTrigger.className = "ciavia-acc-trigger";
      modeTrigger.innerHTML = `<span>🌓 Modalità grafica</span><span>${openAccordion === "mode" ? "▾" : "▸"}</span>`;

      const modeBody = document.createElement("div");
      modeBody.className = "ciavia-acc-body" + (openAccordion === "mode" ? " open" : "");

      const modePair = document.createElement("div");
      modePair.className = "ciavia-mode-pair";

      const darkBtn = document.createElement("button");
      darkBtn.type = "button";
      darkBtn.className = "ciavia-theme-choice" + (isDark ? " active" : "");
      darkBtn.textContent = "🌙 Scuro";
      darkBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (window.CiavIATheme && typeof window.CiavIATheme.setMode === "function") {
          window.CiavIATheme.setMode("dark");
        } else {
          document.body.classList.add("dark-theme");
          localStorage.setItem("creabuild_theme_mode", "dark");
        }
        renderAppearanceView();
      });

      const lightBtn = document.createElement("button");
      lightBtn.type = "button";
      lightBtn.className = "ciavia-theme-choice" + (!isDark ? " active" : "");
      lightBtn.textContent = "☀️ Chiaro";
      lightBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (window.CiavIATheme && typeof window.CiavIATheme.setMode === "function") {
          window.CiavIATheme.setMode("light");
        } else {
          document.body.classList.remove("dark-theme");
          localStorage.setItem("creabuild_theme_mode", "light");
        }
        renderAppearanceView();
      });

      modePair.append(darkBtn, lightBtn);
      modeBody.appendChild(modePair);

      modeTrigger.addEventListener("click", (e) => {
        e.stopPropagation();
        openAccordion = openAccordion === "mode" ? null : "mode";
        renderAppearanceView();
      });

      modeSec.append(modeTrigger, modeBody);
      dropdown.appendChild(modeSec);

      // Sezione 2: Stile (apribile/chiudibile al click)
      const styleSec = document.createElement("div");
      styleSec.className = "ciavia-acc-section";

      const styleTrigger = document.createElement("button");
      styleTrigger.type = "button";
      styleTrigger.className = "ciavia-acc-trigger";
      styleTrigger.innerHTML = `<span>🎨 Stile</span><span>${openAccordion === "style" ? "▾" : "▸"}</span>`;

      const styleBody = document.createElement("div");
      styleBody.className = "ciavia-acc-body" + (openAccordion === "style" ? " open" : "");

      const presetList = document.createElement("div");
      presetList.className = "ciavia-preset-list";

      const api = window.CiavIATheme;
      const presets = (api && typeof api.getPresets === "function") ? api.getPresets() : [];
      const activePresetId = (api && typeof api.getCurrentPresetId === "function") ? api.getCurrentPresetId() : "default";

      presets.forEach(p => {
        const pBtn = document.createElement("button");
        pBtn.type = "button";
        pBtn.className = "ciavia-theme-choice" + (p.id === activePresetId ? " active" : "");
        pBtn.textContent = `${p.icon} ${p.label}`;
        pBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (api && typeof api.setPreset === "function") {
            api.setPreset(p.id);
          }
          renderAppearanceView();
        });
        presetList.appendChild(pBtn);
      });

      styleBody.appendChild(presetList);

      styleTrigger.addEventListener("click", (e) => {
        e.stopPropagation();
        openAccordion = openAccordion === "style" ? null : "style";
        renderAppearanceView();
      });

      styleSec.append(styleTrigger, styleBody);
      dropdown.appendChild(styleSec);
    }

    function buildMenuItems() {
      if (menuView === "appearance") {
        renderAppearanceView();
        return;
      }

      dropdown.innerHTML = "";
      const curCfg = window.CreaBuildQuota ? window.CreaBuildQuota.getAppConfig() : null;
      const hideIa = curCfg && curCfg.ui_theme && curCfg.ui_theme.hideIaLabel;

      if (window.CreaBuildQuota) {
        const q = window.CreaBuildQuota.getStatus();
        const roleLabel = q.role === "developer"
          ? "⚡ Piano Sviluppatore"
          : (q.role === "supporter"
            ? "⭐ Piano Supporter"
            : (q.role === "registrato" ? "👤 Utente Registrato" : "👋 Ospite"));
        const tokenWord = hideIa ? "token" : "token IA";
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ciavia-menu-item is-quota";
        item.innerHTML = `<span class="ciavia-menu-item-left"><span>⚡</span><span>Token oggi: ${q.remaining}/${q.limit}</span></span>`;
        item.addEventListener("click", () => {
          closeMenu();
          if (window.__ciaviaStatusToast) {
            window.__ciaviaStatusToast(`${roleLabel} • ${q.remaining} su ${q.limit} ${tokenWord} rimasti oggi`);
          }
        });
        dropdown.appendChild(item);
      }

      if (customizeBtn) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ciavia-menu-item";
        item.innerHTML = `<span class="ciavia-menu-item-left"><span>🎛️</span><span>Personalizza Home</span></span>`;
        item.addEventListener("click", () => {
          closeMenu();
          customizeBtn.click();
        });
        dropdown.appendChild(item);
      }

      const appearanceItem = document.createElement("button");
      appearanceItem.type = "button";
      appearanceItem.className = "ciavia-menu-item";
      appearanceItem.innerHTML = `<span class="ciavia-menu-item-left"><span>🎨</span><span>Aspetto & Tema</span></span><span>▸</span>`;
      appearanceItem.addEventListener("click", (e) => {
        e.stopPropagation();
        menuView = "appearance";
        openAccordion = null;
        renderAppearanceView();
      });
      dropdown.appendChild(appearanceItem);

      const curUser = window.CreaBuildQuota ? window.CreaBuildQuota.getUser() : null;
      if (curUser && curUser.is_tester === true && pageFile !== "tester.html") {
        const testerItem = document.createElement("a");
        testerItem.href = "tester.html";
        testerItem.className = "ciavia-menu-item";
        testerItem.style.color = "#34d399";
        testerItem.innerHTML = `<span class="ciavia-menu-item-left"><span>🧪</span><span>Area Beta Tester</span></span>`;
        dropdown.appendChild(testerItem);
      }
      if (pageFile !== "impostazioni.html") {
        const settingsLink = document.createElement("a");
        settingsLink.href = "impostazioni.html";
        settingsLink.className = "ciavia-menu-item";
        settingsLink.innerHTML = `<span class="ciavia-menu-item-left"><span>⚙️</span><span>Impostazioni</span></span>`;
        dropdown.appendChild(settingsLink);
      }

      if (pageFile !== "assistenza.html") {
        const helpLink = document.createElement("a");
        helpLink.href = "assistenza.html";
        helpLink.className = "ciavia-menu-item";
        helpLink.innerHTML = `<span class="ciavia-menu-item-left"><span>🛟</span><span>Guida & Assistenza</span></span>`;
        dropdown.appendChild(helpLink);
      }

      const isAppInstalled =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;

      if (!isAppInstalled) {
        const installNoticeItem = document.createElement("button");
        installNoticeItem.type = "button";
        installNoticeItem.className = "ciavia-menu-item is-install";
        installNoticeItem.innerHTML = `<span class="ciavia-menu-item-left"><span>📲</span><span>Aggiungi icona ad Home</span></span>`;
        installNoticeItem.addEventListener("click", () => {
          closeMenu();
          if (typeof window.__ciaviaOpenInstallNotice === "function") {
            window.__ciaviaOpenInstallNotice();
          } else if (installBtn) {
            installBtn.click();
          } else {
            let m = document.getElementById("ciavia-global-install-modal");
            if (!m) {
              m = document.createElement("div");
              m.id = "ciavia-global-install-modal";
              m.className = "ciavia-sup-backdrop";
              m.innerHTML = `
                <div class="ciavia-sup-box" role="dialog" aria-modal="true">
                  <div class="ciavia-sup-head">
                    <h3>📲 Aggiungi alla schermata Home</h3>
                    <button type="button" class="ciavia-sup-close" id="ciavia-ginst-close">✕ Chiudi</button>
                  </div>
                  <p class="ciavia-sup-info">Salva l'icona sul tuo dispositivo per aprirla a schermo intero come un'app:</p>
                  <div class="ciavia-sup-card">
                    <div><strong>🍎 iPhone / iPad (Safari):</strong> tocca <strong>Condividi</strong> (quadrato con freccia in su) → <strong>Aggiungi alla schermata Home</strong>.</div>
                    <div style="margin-top:8px;"><strong>🤖 Android (Chrome):</strong> tocca i <strong>3 puntini ⋮</strong> in alto → <strong>Installa app</strong> o <strong>Aggiungi a schermata Home</strong>.</div>
                    <div style="margin-top:8px;"><strong>💻 PC (Chrome / Edge):</strong> clicca l'icona <strong>Installa</strong> nella barra dell'indirizzo in alto a destra.</div>
                  </div>
                  <button type="button" class="ciavia-sup-btn-primary" id="ciavia-ginst-ok">Ho capito</button>
                </div>
              `;
              const closeM = () => m.classList.remove("open");
              m.addEventListener("click", (e) => { if (e.target === m) closeM(); });
              m.querySelector("#ciavia-ginst-close").addEventListener("click", closeM);
              m.querySelector("#ciavia-ginst-ok").addEventListener("click", closeM);
              document.body.appendChild(m);
            }
            m.classList.add("open");
          }
        });
        dropdown.appendChild(installNoticeItem);
      }

      const supportItem = document.createElement("button");
      supportItem.type = "button";
      supportItem.className = "ciavia-menu-item";
      supportItem.style.color = "#fbbf24";
      supportItem.innerHTML = `<span class="ciavia-menu-item-left"><span>☕</span><span>Sostieni il progetto</span></span>`;
      supportItem.addEventListener("click", () => {
        closeMenu();
        if (window.CreaBuildQuota && typeof window.CreaBuildQuota.openSupporterFlow === "function") {
          window.CreaBuildQuota.openSupporterFlow();
        }
      });
      dropdown.appendChild(supportItem);

      const cloudInfo = window.__ciaviaCloudState || {
        label: "Cloud: solo utenti registrati",
        toastMsg: "🔒 Accedi per sincronizzare i dati nel Cloud"
      };
      const cloudItem = document.createElement("button");
      cloudItem.type = "button";
      cloudItem.className = "ciavia-menu-item is-cloud";
      cloudItem.innerHTML = `<span class="ciavia-menu-item-left"><span>☁️</span><span>${cloudInfo.label}</span></span>`;
      cloudItem.addEventListener("click", () => {
        closeMenu();
        if (window.__ciaviaStatusToast) {
          window.__ciaviaStatusToast(cloudInfo.toastMsg);
        }
        if (window.CreaBuildQuota && typeof window.CreaBuildQuota.syncCloudNow === "function") {
          window.CreaBuildQuota.syncCloudNow();
        }
      });
      dropdown.appendChild(cloudItem);
    }

    function openMenu() {
      menuView = "main";
      openAccordion = null;
      buildMenuItems();
      menuBackdrop.classList.add("open");
      dropdown.classList.add("open");
      menuBtn.setAttribute("aria-expanded", "true");
    }

    function closeMenu() {
      menuBackdrop.classList.remove("open");
      dropdown.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
      menuView = "main";
      openAccordion = null;
    }

    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (dropdown.classList.contains("open")) closeMenu();
      else openMenu();
    });
    menuBackdrop.addEventListener("click", () => closeMenu());
    document.addEventListener("click", (e) => {
      if (!menuWrap.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });

    menuWrap.append(menuBtn, dropdown);
    leftSlot.appendChild(menuWrap);

    // 6. Colonna CENTRALE: Home
    const centerSlot = document.createElement("div");
    centerSlot.className = "ciavia-nav-center";
    const homeWrap = homeLink.closest(".tool-action") || homeLink;
    centerSlot.appendChild(homeWrap);

    // 7. Colonna DESTRA: Profilo / Login
    const rightSlot = document.createElement("div");
    rightSlot.className = "ciavia-nav-right";
    if (loginLink) {
      const loginWrap = loginLink.closest(".tool-action") || loginLink;
      rightSlot.appendChild(loginWrap);
    }

    toolbar.prepend(leftSlot, centerSlot, rightSlot);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupCleanNav);
  } else {
    setupCleanNav();
  }
})();

// --- MODALE SUPPORTER PAYPAL A 2 STEP ---
(function injectSupporterDonationModal() {
  if (window.__ciaviaSupporterModalInstalled) return;
  window.__ciaviaSupporterModalInstalled = true;

  const API_BASE = (window.CreaBuildQuota && window.CreaBuildQuota.API_BASE) || "https://crea-build-server.onrender.com";
  const DONATION_URL = (window.CreaBuildQuota && window.CreaBuildQuota.DONATION_URL) || "https://paypal.me/VCiavarella446";

  if (!document.getElementById("ciavia-supporter-modal-style")) {
    const st = document.createElement("style");
    st.id = "ciavia-supporter-modal-style";
    st.textContent = `
      .ciavia-sup-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .ciavia-sup-backdrop.open { display: flex; }
      .ciavia-sup-box {
        width: min(94vw, 460px);
        max-height: 88dvh;
        overflow-y: auto;
        background: var(--card, #1e293b);
        color: var(--text, #f1f5f9);
        border: 1px solid var(--border, #334155);
        border-radius: 18px;
        padding: 20px 22px;
        box-shadow: 0 22px 48px rgba(15, 23, 42, 0.38);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ciavia-sup-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--border, #334155);
      }
      .ciavia-sup-head h3 { margin: 0; font-size: 17px; font-weight: 800; }
      .ciavia-sup-close {
        background: var(--surface-subtle, #0f172a);
        border: 1px solid var(--border, #334155);
        color: var(--text, #f1f5f9);
        padding: 6px 10px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 12px;
        cursor: pointer;
      }
      .ciavia-sup-info {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
        color: var(--muted, #94a3b8);
      }
      .ciavia-sup-info strong { color: var(--text, #f1f5f9); }
      .ciavia-sup-card {
        background: var(--surface-subtle, #0f172a);
        border: 1px solid var(--border, #334155);
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 13px;
        line-height: 1.5;
        color: var(--muted, #94a3b8);
      }
      .ciavia-sup-card strong { color: var(--text, #f1f5f9); }
      .ciavia-sup-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ciavia-sup-field label {
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--muted, #94a3b8);
      }
      .ciavia-sup-field input {
        width: 100%;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--border, #334155);
        background: var(--surface-subtle, #0f172a);
        color: var(--text, #f1f5f9);
        font-size: 14px;
        font-family: inherit;
      }
      .ciavia-sup-actions {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 4px;
      }
      .ciavia-sup-btn-gold {
        width: 100%;
        padding: 11px 16px;
        border: none;
        border-radius: 12px;
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #ffffff;
        font-weight: 800;
        font-size: 14px;
        cursor: pointer;
      }
      .ciavia-sup-btn-primary {
        width: 100%;
        padding: 11px 16px;
        border: none;
        border-radius: 12px;
        background: var(--primary, #4f6bff);
        color: #ffffff;
        font-weight: 800;
        font-size: 14px;
        cursor: pointer;
      }
      .ciavia-sup-btn-sec {
        width: 100%;
        padding: 9px 14px;
        border-radius: 10px;
        border: 1px solid var(--border, #334155);
        background: transparent;
        color: var(--text, #f1f5f9);
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
        text-align: center;
        text-decoration: none;
      }
      .ciavia-sup-msg {
        font-size: 13px;
        font-weight: 700;
        padding: 9px 12px;
        border-radius: 10px;
        display: none;
      }
      .ciavia-sup-msg.err { display: block; background: #fee2e2; color: #b91c1c; }
      .ciavia-sup-msg.ok { display: block; background: #dcfce7; color: #15803d; }
    `;
    document.head.appendChild(st);
  }

  let modalEl = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "ciavia-supporter-modal";
    modalEl.className = "ciavia-sup-backdrop";
    modalEl.innerHTML = `
      <div class="ciavia-sup-box" role="dialog" aria-modal="true">
        <div class="ciavia-sup-head">
          <h3 id="ciavia-sup-title">⭐ Diventa Supporter</h3>
          <button type="button" class="ciavia-sup-close" id="ciavia-sup-close">✕ Chiudi</button>
        </div>

        <div id="ciavia-sup-step1">
          <p class="ciavia-sup-info">
            Con una <strong>donazione libera</strong> (nessun abbonamento automatico) sostieni i costi dei server e sblocchi subito sul tuo account:
          </p>
          <div class="ciavia-sup-card" style="margin-top:10px;">
            <div>⚡ <strong>30 Token al giorno</strong> (invece di 10)</div>
            <div>🚀 <strong>10 utilizzi giornalieri Pro</strong></div>
            <div>🔍 <strong>Verifica manuale:</strong> dopo la donazione su PayPal torna qui e conferma. Attiveremo il tuo account appena verificato il movimento.</div>
          </div>
          <div class="ciavia-sup-actions" style="margin-top:12px;">
            <button type="button" class="ciavia-sup-btn-gold" id="ciavia-sup-go-paypal">☕ Vai a PayPal.Me</button>
            <button type="button" class="ciavia-sup-btn-sec" id="ciavia-sup-already-paid">Ho già effettuato la donazione</button>
            <a class="ciavia-sup-btn-sec" href="assistenza.html?tab=assistenza&oggetto=supporter">✉️ Hai dubbi? Contatta Assistenza</a>
          </div>
        </div>

        <div id="ciavia-sup-step2" style="display:none;">
          <p class="ciavia-sup-info">
            <strong>Hai completato la donazione?</strong> Compila questi 2 campi per inviare la richiesta di attivazione:
          </p>
          <div class="ciavia-sup-field" style="margin-top:10px;">
            <label for="ciavia-sup-amount">Importo donato *</label>
            <input type="text" id="ciavia-sup-amount" placeholder="Es. 5 €" maxlength="40" />
          </div>
          <div class="ciavia-sup-field" style="margin-top:8px;">
            <label for="ciavia-sup-ref">Nome o email PayPal (facoltativo)</label>
            <input type="text" id="ciavia-sup-ref" placeholder="Solo se diverso dal tuo account" maxlength="120" />
          </div>
          <div id="ciavia-sup-msg" class="ciavia-sup-msg" style="margin-top:8px;"></div>
          <div class="ciavia-sup-actions" style="margin-top:10px;">
            <button type="button" class="ciavia-sup-btn-primary" id="ciavia-sup-submit">✅ Ho donato, richiedi attivazione</button>
            <button type="button" class="ciavia-sup-btn-sec" id="ciavia-sup-back">← Torna indietro</button>
          </div>
        </div>

        <div id="ciavia-sup-pending" style="display:none;">
          <div class="ciavia-sup-card">
            <strong>⏳ Richiesta già in attesa di verifica</strong><br />
            <span id="ciavia-sup-pending-txt">Abbiamo già ricevuto la tua conferma di donazione. Appena verificata su PayPal attiveremo il piano Supporter e ti avviseremo via email.</span>
          </div>
          <div class="ciavia-sup-actions" style="margin-top:10px;">
            <a class="ciavia-sup-btn-sec" href="assistenza.html?tab=assistenza&oggetto=supporter">✉️ Scrivi ad Assistenza</a>
          </div>
        </div>

        <div id="ciavia-sup-already" style="display:none;">
          <p class="ciavia-sup-info">
            <strong>Sei già Supporter ⭐ — Grazie mille!</strong><br />
            Il tuo account ha già attivi i <strong>30 Token/giorno + 10 Pro</strong>.
          </p>
          <div class="ciavia-sup-card" style="margin-top:10px;">
            Se ti piace il progetto e vuoi offrirci un altro caffè per sostenere i server, puoi fare una donazione libera diretta su PayPal.Me.
          </div>
          <div class="ciavia-sup-actions" style="margin-top:12px;">
            <a class="ciavia-sup-btn-gold" href="${DONATION_URL}" target="_blank" rel="noopener noreferrer" style="text-align:center;text-decoration:none;">☕ Offri un caffè su PayPal.Me</a>
            <button type="button" class="ciavia-sup-btn-sec" id="ciavia-sup-already-close">Chiudi</button>
          </div>
        </div>
      </div>
    `;

    const closeModal = () => modalEl.classList.remove("open");
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) closeModal(); });
    modalEl.querySelector("#ciavia-sup-close").addEventListener("click", closeModal);
    modalEl.querySelector("#ciavia-sup-already-close").addEventListener("click", closeModal);

    const showStep = (name) => {
      modalEl.querySelector("#ciavia-sup-already").style.display = name === "already" ? "block" : "none";
      modalEl.querySelector("#ciavia-sup-step1").style.display = name === "step1" ? "block" : "none";
      modalEl.querySelector("#ciavia-sup-step2").style.display = name === "step2" ? "block" : "none";
      modalEl.querySelector("#ciavia-sup-pending").style.display = name === "pending" ? "block" : "none";
      const msg = modalEl.querySelector("#ciavia-sup-msg");
      msg.className = "ciavia-sup-msg";
      msg.textContent = "";
    };

    modalEl.querySelector("#ciavia-sup-go-paypal").addEventListener("click", () => {
      window.open(DONATION_URL, "_blank", "noopener,noreferrer");
      showStep("step2");
    });

    modalEl.querySelector("#ciavia-sup-already-paid").addEventListener("click", () => showStep("step2"));
    modalEl.querySelector("#ciavia-sup-back").addEventListener("click", () => showStep("step1"));

    modalEl.querySelector("#ciavia-sup-submit").addEventListener("click", async () => {
      const btn = modalEl.querySelector("#ciavia-sup-submit");
      const msg = modalEl.querySelector("#ciavia-sup-msg");
      const importo = modalEl.querySelector("#ciavia-sup-amount").value.trim();
      const paypalRef = modalEl.querySelector("#ciavia-sup-ref").value.trim();

      if (!importo) {
        msg.className = "ciavia-sup-msg err";
        msg.textContent = "Inserisci l'importo donato (es. 5 €).";
        return;
      }

      btn.disabled = true;
      btn.textContent = "⏳ Invio in corso...";
      msg.className = "ciavia-sup-msg";

      try {
        const res = await fetch(API_BASE + "/supporter/request", {
          method: "POST",
          headers: window.CreaBuildQuota.getAuthHeaders(),
          body: JSON.stringify({ importo, paypalRef })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          msg.className = "ciavia-sup-msg err";
          msg.textContent = data.errore || "Errore durante l'invio della richiesta.";
        } else {
          modalEl.querySelector("#ciavia-sup-pending-txt").textContent =
            data.messaggio || "Richiesta inviata! Verificheremo la donazione e attiveremo il piano Supporter appena possibile.";
          showStep("pending");
        }
      } catch {
        msg.className = "ciavia-sup-msg err";
        msg.textContent = "Errore di connessione al server. Riprova tra poco.";
      } finally {
        btn.disabled = false;
        btn.textContent = "✅ Ho donato, richiedi attivazione";
      }
    });

    modalEl.__showStep = showStep;
    document.body.appendChild(modalEl);
    return modalEl;
  }

  async function openSupporterFlow() {
    const token = localStorage.getItem("creabuild_auth_token_v1");
    if (!token) {
      if (window.__ciaviaStatusToast) {
        window.__ciaviaStatusToast("🔒 Registrati o accedi prima di supportare il progetto.");
      }
      window.location.href = "login.html?supporter=1";
      return;
    }

    const status = window.CreaBuildQuota ? window.CreaBuildQuota.getStatus() : null;
    if (status && (status.role === "supporter" || status.role === "developer")) {
      const modal = ensureModal();
      modal.__showStep("already");
      modal.classList.add("open");
      return;
    }

    const modal = ensureModal();
    modal.__showStep("step1");
    modal.classList.add("open");

    try {
      const res = await fetch(API_BASE + "/supporter/my-request", {
        headers: window.CreaBuildQuota.getAuthHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.pending) {
        modal.querySelector("#ciavia-sup-pending-txt").textContent =
          `Hai già inviato una conferma di donazione (${data.pending.importo}). Appena verificata su PayPal attiveremo il piano Supporter e ti avviseremo via email.`;
        modal.__showStep("pending");
      }
    } catch {}
  }

  if (window.CreaBuildQuota) {
    window.CreaBuildQuota.openSupporterFlow = openSupporterFlow;
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="paypal.me"]');
    if (!link || link.closest("#ciavia-supporter-modal")) return;
    e.preventDefault();
    openSupporterFlow();
  });
})();

// --- AVVISO REGALO SUPPORTER + MESSAGGIO PERSONALE ADMIN ---
(function injectSupporterGiftModal() {
  if (window.__ciaviaGiftModalInstalled) return;
  window.__ciaviaGiftModalInstalled = true;

  const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (["benvenuto.html", "login.html"].includes(page)) return;

  const API_BASE = (window.CreaBuildQuota && window.CreaBuildQuota.API_BASE) || "https://crea-build-server.onrender.com";
  let alreadyOpened = false;

  function dismissGiftOnServer() {
    try {
      const raw = localStorage.getItem("creabuild_user_v1");
      if (raw) {
        const u = JSON.parse(raw);
        u.supporter_gift_notice = false;
        localStorage.setItem("creabuild_user_v1", JSON.stringify(u));
      }
    } catch {}

    if (window.CreaBuildQuota && typeof window.CreaBuildQuota.getAuthHeaders === "function") {
      fetch(API_BASE + "/user/dismiss-gift-notice", {
        method: "POST",
        headers: window.CreaBuildQuota.getAuthHeaders(),
        keepalive: true
      }).catch(() => {});
    }
  }

  function showGiftModal(user) {
    if (alreadyOpened || document.getElementById("ciavia-gift-modal")) return;
    alreadyOpened = true;

    const feedbackHref = user.is_tester ? "tester.html" : "assistenza.html?tab=assistenza";
    const feedbackLabel = user.is_tester
      ? "🧪 Apri Area Tester e lascia un feedback"
      : "🧪 Lascia un feedback in Assistenza";

    const backdrop = document.createElement("div");
    backdrop.id = "ciavia-gift-modal";
    backdrop.className = "ciavia-sup-backdrop open";
    backdrop.innerHTML = `
      <div class="ciavia-sup-box" role="dialog" aria-modal="true">
        <div class="ciavia-sup-head">
          <h3>🎁 Regalo dallo sviluppatore!</h3>
          <button type="button" class="ciavia-sup-close" id="ciavia-gift-close-top">✕</button>
        </div>

        <p class="ciavia-sup-info">
          Ciao <strong>${(user.nickname || "amico").replace(/</g, "<")}</strong>! Lo sviluppatore ti ha regalato la modalità <strong>⭐ Supporter</strong>.
        </p>

        <div class="ciavia-sup-card">
          <div>⚡ Ora hai <strong>30 Token al giorno + 10 Pro</strong> attivi sul tuo account.</div>
          <div style="margin-top:6px;">💬 Se non l'hai già fatto, ci aiuteresti tantissimo lasciando un breve feedback!</div>
        </div>

        <div class="ciavia-sup-actions">
          <a class="ciavia-sup-btn-gold" id="ciavia-gift-feedback-link" href="${feedbackHref}" style="text-align:center;text-decoration:none;">
            ${feedbackLabel}
          </a>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin-top:4px;">
          <input type="checkbox" id="ciavia-gift-ack" style="width:17px;height:17px;accent-color:var(--primary,#4f6bff);cursor:pointer;" />
          <span>Ho preso visione, non mostrare più questo avviso</span>
        </label>

        <button type="button" class="ciavia-sup-btn-sec" id="ciavia-gift-close-btn">Chiudi</button>
      </div>
    `;

    const closeModal = () => {
      if (backdrop.querySelector("#ciavia-gift-ack")?.checked) {
        dismissGiftOnServer();
      }
      backdrop.remove();
    };

    backdrop.querySelector("#ciavia-gift-close-top").addEventListener("click", closeModal);
    backdrop.querySelector("#ciavia-gift-close-btn").addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    backdrop.querySelector("#ciavia-gift-feedback-link").addEventListener("click", () => {
      if (backdrop.querySelector("#ciavia-gift-ack")?.checked) {
        dismissGiftOnServer();
      }
    });

    document.body.appendChild(backdrop);
  }

  function checkGiftNotice() {
    if (alreadyOpened) return;
    try {
      const token = localStorage.getItem("creabuild_auth_token_v1");
      if (!token) return;
      const u = JSON.parse(localStorage.getItem("creabuild_user_v1") || "null");
      if (u && u.ruolo === "supporter" && u.supporter_gift_notice === true) {
        showGiftModal(u);
      }
    } catch {}
  }

  window.addEventListener("load", () => {
    checkGiftNotice();
    setTimeout(checkGiftNotice, 1500);
  });

  const PREVIEW_MODULES_KEY = "ciavia_preview_modules_v1";
  let adminMsgOpened = false;

  function syncPreviewModulesFromUser(u) {
    try {
      const list = (u && Array.isArray(u.preview_modules)) ? u.preview_modules : [];
      localStorage.setItem(PREVIEW_MODULES_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent("ciavia:preview-modules-updated", { detail: list }));
    } catch {}
  }

  async function dismissAdminMessageOnServer() {
    try {
      const token = localStorage.getItem("creabuild_auth_token_v1");
      if (!token) return;
      await fetch(`${API_BASE}/user/dismiss-admin-message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      const rawUser = localStorage.getItem("creabuild_user_v1");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        parsed.admin_message = null;
        localStorage.setItem("creabuild_user_v1", JSON.stringify(parsed));
      }
    } catch {}
  }

  function showAdminMessageModal(u) {
    const msg = u && u.admin_message;
    if (!msg || !String(msg.text || "").trim()) return;
    if (adminMsgOpened || document.getElementById("ciavia-admin-msg-backdrop") || document.getElementById("admin-message-modal")) return;
    adminMsgOpened = true;

    const safeName = String(u.nickname || "utente").replace(/</g, "<");
    const safeText = String(msg.text || "").trim().replace(/</g, "<");
    const safeLink = String(msg.link || "").trim();
    const safeLabel = String(msg.link_label || "Apri link").trim().replace(/</g, "<");

    const backdrop = document.createElement("div");
    backdrop.id = "ciavia-admin-msg-backdrop";
    backdrop.className = "ciavia-sup-backdrop open";

    const linkHtml = safeLink && !/^javascript:/i.test(safeLink)
      ? `<a class="ciavia-sup-btn-gold" href="${safeLink}" style="text-align:center;text-decoration:none;">${safeLabel}</a>`
      : "";

    backdrop.innerHTML = `
      <div class="ciavia-sup-box" role="dialog" aria-modal="true">
        <div class="ciavia-sup-head">
          <h3>💬 Messaggio per te</h3>
          <button type="button" class="ciavia-sup-close" id="ciavia-adm-close-top">✕</button>
        </div>
        <p class="ciavia-sup-info">Ciao <strong>${safeName}</strong>, hai un messaggio personale dallo sviluppatore:</p>
        <div class="ciavia-sup-card" style="white-space:pre-line;line-height:1.5;">${safeText}</div>
        <div class="ciavia-sup-actions">${linkHtml}</div>
        <button type="button" class="ciavia-sup-btn-primary" id="ciavia-adm-read-btn">✓ Ho letto</button>
      </div>
    `;

    const closeAndMarkRead = () => {
      dismissAdminMessageOnServer();
      backdrop.remove();
    };

    backdrop.querySelector("#ciavia-adm-close-top").addEventListener("click", closeAndMarkRead);
    backdrop.querySelector("#ciavia-adm-read-btn").addEventListener("click", closeAndMarkRead);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeAndMarkRead();
    });

    document.body.appendChild(backdrop);
  }

  function checkUserExtras() {
    try {
      const token = localStorage.getItem("creabuild_auth_token_v1");
      if (!token) {
        syncPreviewModulesFromUser(null);
        return;
      }
      const u = JSON.parse(localStorage.getItem("creabuild_user_v1") || "null");
      syncPreviewModulesFromUser(u);
      if (u && u.admin_message && String(u.admin_message.text || "").trim()) {
        showAdminMessageModal(u);
      }
    } catch {}
  }

  window.addEventListener("load", () => {
    checkUserExtras();
    setTimeout(checkUserExtras, 1600);
  });
})();
// --- AUTOCOMPLETAMENTO CITTÀ GLOBALE (ITALIA + EUROPA + MONDO, 0 TOKEN) ---
(function injectGlobalCityAutocomplete() {
  if (window.__ciaviaCityAcInstalled) return;
  window.__ciaviaCityAcInstalled = true;

  const LOCAL_CITIES = [
    // Capoluoghi e principali città italiane
    "Agrigento", "Alessandria", "Ancona", "Aosta", "Arezzo", "Ascoli Piceno", "Asti", "Avellino",
    "Bari", "Barletta", "Belluno", "Benevento", "Bergamo", "Biella", "Bologna", "Bolzano", "Brescia", "Brindisi",
    "Cagliari", "Caltanissetta", "Campobasso", "Caserta", "Catania", "Catanzaro", "Chieti", "Como", "Cosenza", "Cremona", "Crotone", "Cuneo",
    "Enna", "Fermo", "Ferrara", "Firenze", "Foggia", "Forlì", "Frosinone", "Genova", "Gorizia", "Grosseto",
    "Imperia", "Isernia", "L'Aquila", "La Spezia", "Latina", "Lecce", "Lecco", "Livorno", "Lodi", "Lucca",
    "Macerata", "Mantova", "Massa", "Matera", "Messina", "Milano", "Modena", "Monza", "Napoli", "Novara", "Nuoro",
    "Olbia", "Oristano", "Padova", "Palermo", "Parma", "Pavia", "Perugia", "Pesaro", "Pescara", "Piacenza", "Pisa", "Pistoia", "Pordenone", "Potenza", "Prato",
    "Ragusa", "Ravenna", "Reggio Calabria", "Reggio Emilia", "Rieti", "Rimini", "Roma", "Rovigo",
    "Salerno", "Sassari", "Savona", "Siena", "Siracusa", "Sondrio", "Taormina", "Taranto", "Teramo", "Terni", "Torino", "Trapani", "Trento", "Treviso", "Trieste", "Tropea",
    "Udine", "Varese", "Venezia", "Verbania", "Vercelli", "Verona", "Vibo Valentia", "Vicenza", "Villa San Giovanni", "Viterbo",
    // Principali città Europa & Mondo
    "Amsterdam", "Atene", "Barcellona", "Berlino", "Bruxelles", "Budapest", "Copenaghen", "Dublino", "Dubrovnik",
    "Edimburgo", "Francoforte", "Ginevra", "Istanbul", "Lisbona", "Londra", "Madrid", "Malta", "Marsiglia", "Monaco di Baviera",
    "Nizza", "Oslo", "Parigi", "Praga", "Reykjavik", "Siviglia", "Sofia", "Spalato", "Stoccolma", "Valencia", "Varsavia", "Vienna", "Zurigo",
    "Bangkok", "Buenos Aires", "Dubai", "Los Angeles", "Miami", "New York", "Rio de Janeiro", "San Francisco", "Sydney", "Tokyo", "Toronto"
  ];

  const CITY_INPUT_SELECTOR = [
    "[data-city-autocomplete]",
    "#hub-city-input",
    "#v-partenza",
    "#v-destinazione",
    "#t-citta",
    "#a-partenza",
    "#reg-region",
    "input[name*='citta' i]",
    "input[id*='citta' i]"
  ].join(", ");

  if (!document.getElementById("ciavia-city-ac-style")) {
    const st = document.createElement("style");
    st.id = "ciavia-city-ac-style";
    st.textContent = `
      .ciavia-city-ac-menu {
        position: fixed;
        z-index: 100500;
        background: var(--card, #1e293b);
        color: var(--text, #f1f5f9);
        border: 1px solid var(--border, #334155);
        border-radius: 14px;
        box-shadow: 0 14px 34px rgba(2, 6, 23, 0.42);
        max-height: 230px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 5px;
        display: none;
        flex-direction: column;
        gap: 2px;
      }
      .ciavia-city-ac-menu.open { display: flex; }
      .ciavia-city-ac-item {
        width: 100%;
        border: none;
        background: transparent;
        color: inherit;
        font-family: inherit;
        text-align: left;
        padding: 9px 11px;
        border-radius: 10px;
        cursor: pointer;
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        font-size: 13.5px;
        font-weight: 700;
      }
      .ciavia-city-ac-item:hover,
      .ciavia-city-ac-item.active {
        background: var(--surface-hover, #273549);
        color: var(--primary, #4f6bff);
      }
      .ciavia-city-ac-sub {
        font-size: 11px;
        font-weight: 600;
        color: var(--muted, #94a3b8);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 55%;
      }
    `;
    document.head.appendChild(st);
  }

  let menuEl = null;
  let activeInput = null;
  let fetchTimer = null;
  let fetchCtrl = null;
  let isPicking = false;

  function ensureMenu() {
    if (menuEl) return menuEl;
    menuEl = document.createElement("div");
    menuEl.className = "ciavia-city-ac-menu";
    menuEl.setAttribute("role", "listbox");
    document.body.appendChild(menuEl);
    return menuEl;
  }

  function closeMenu() {
    if (menuEl) menuEl.classList.remove("open");
    activeInput = null;
  }

  function positionMenu(input) {
    if (!menuEl || !input) return;
    const rect = input.getBoundingClientRect();
    menuEl.style.left = `${Math.max(8, rect.left)}px`;
    menuEl.style.top = `${Math.min(window.innerHeight - 60, rect.bottom + 4)}px`;
    menuEl.style.width = `${Math.min(window.innerWidth - 16, Math.max(220, rect.width))}px`;
  }

  function pickCity(name) {
    if (!activeInput) return;
    const target = activeInput;
    isPicking = true;
    target.value = name;
    closeMenu();
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
    target.dispatchEvent(new CustomEvent("ciavia:city-picked", { detail: { city: name }, bubbles: true }));
    setTimeout(() => { isPicking = false; }, 120);
  }

  function renderSuggestions(items) {
    const m = ensureMenu();
    if (!activeInput || !items.length) {
      m.classList.remove("open");
      return;
    }
    positionMenu(activeInput);
    m.innerHTML = "";
    items.slice(0, 8).forEach(it => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ciavia-city-ac-item";
      const main = document.createElement("span");
      main.textContent = it.name;
      btn.appendChild(main);
      if (it.sub) {
        const sub = document.createElement("span");
        sub.className = "ciavia-city-ac-sub";
        sub.textContent = it.sub;
        btn.appendChild(sub);
      }
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        pickCity(it.name);
      });
      m.appendChild(btn);
    });
    m.classList.add("open");
  }

  function getLocalMatches(q) {
    const low = q.toLowerCase();
    const starts = [];
    const contains = [];
    for (const c of LOCAL_CITIES) {
      const cl = c.toLowerCase();
      if (cl.startsWith(low)) starts.push({ name: c, sub: "" });
      else if (cl.includes(low)) contains.push({ name: c, sub: "" });
    }
    return [...starts, ...contains].slice(0, 6);
  }

  async function queryRemoteCities(q, localItems) {
    if (fetchCtrl) fetchCtrl.abort();
    fetchCtrl = new AbortController();
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=it&format=json`;
      const res = await fetch(url, { signal: fetchCtrl.signal });
      const data = await res.json().catch(() => ({}));
      const results = Array.isArray(data.results) ? data.results : [];
      const seen = new Set(localItems.map(x => x.name.toLowerCase()));
      const merged = [...localItems];

      for (const r of results) {
        const name = String(r.name || "").trim();
        if (!name) continue;
        const sub = [r.admin1, r.country].filter(Boolean).join(", ");
        const key = name.toLowerCase();
        if (seen.has(key)) {
          const existing = merged.find(x => x.name.toLowerCase() === key);
          if (existing && !existing.sub && sub) existing.sub = sub;
          continue;
        }
        seen.add(key);
        merged.push({ name, sub });
      }
      if (activeInput && activeInput.value.trim().toLowerCase() === q.toLowerCase()) {
        renderSuggestions(merged);
      }
    } catch {}
  }

  function handleInput(input) {
    if (isPicking) return;
    activeInput = input;
    const q = String(input.value || "").trim();
    clearTimeout(fetchTimer);

    if (q.length < 2) {
      if (menuEl) menuEl.classList.remove("open");
      return;
    }

    const local = getLocalMatches(q);
    renderSuggestions(local);

    if (q.length >= 3) {
      fetchTimer = setTimeout(() => queryRemoteCities(q, local), 240);
    }
  }

  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (el && el.matches && el.matches(CITY_INPUT_SELECTOR)) {
      el.setAttribute("autocomplete", "off");
      if (el.value.trim().length >= 2) handleInput(el);
    }
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el && el.matches && el.matches(CITY_INPUT_SELECTOR)) {
      handleInput(el);
    }
  });

  document.addEventListener("click", (e) => {
    if (menuEl && !menuEl.contains(e.target) && e.target !== activeInput) {
      closeMenu();
    }
  });

  window.addEventListener("scroll", () => {
    if (activeInput && menuEl && menuEl.classList.contains("open")) {
      positionMenu(activeInput);
    }
  }, true);

  window.addEventListener("resize", closeMenu);
})();
// --- WIDGET FLOTTANTE GLOBALE: TOKEN + CAFFÈ (TUTTI) + TESTER RAPIDO (SOLO TESTER) ---
(function initCiavFloatingDock() {
  if (document.getElementById("ciav-float-dock")) return;
  if (/admin|benvenuto|login/i.test(location.pathname)) return;

  const style = document.createElement("style");
  style.textContent = `
    .supporter-banner,
    .cb-supporter-pill,
    #ciavia-header-star-pill {
      display: none !important;
    }
    #ciav-float-dock {
      position: fixed;
      right: 14px;
      bottom: max(16px, env(safe-area-inset-bottom));
      z-index: 20050;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.8);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(148, 163, 184, 0.28);
      box-shadow: 0 8px 24px rgba(2, 6, 23, 0.45);
    }
    .ciav-dock-pill {
      height: 40px;
      min-width: 40px;
      padding: 0 11px;
      border-radius: 999px;
      border: 1px solid rgba(251, 191, 36, 0.35);
      background: rgba(30, 41, 59, 0.92);
      color: #fcd34d;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0;
      cursor: pointer;
      white-space: nowrap;
      touch-action: manipulation;
      transition: transform 0.2s ease, border-color 0.15s ease, padding 0.22s ease, gap 0.22s ease;
    }
    .ciav-dock-pill:hover {
      border-color: #fbbf24;
      transform: scale(1.04);
    }
    .ciav-dock-pill .ciav-dock-token-detail {
      display: inline-block;
      max-width: 0;
      opacity: 0;
      overflow: hidden;
      white-space: nowrap;
      transition: max-width 0.26s ease, opacity 0.2s ease;
    }
    .ciav-dock-pill.is-expanded {
      gap: 6px;
      padding: 0 14px;
      border-color: #fbbf24;
    }
    .ciav-dock-pill.is-expanded .ciav-dock-token-detail {
      max-width: 150px;
      opacity: 1;
    }
    .ciav-dock-btn {
      width: 40px;
      height: 40px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(30, 41, 59, 0.92);
      color: #f8fafc;
      font-size: 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      touch-action: manipulation;
      transition: transform 0.24s cubic-bezier(.34,1.56,.64,1), border-color 0.15s ease, opacity 0.2s ease;
    }
    .ciav-dock-btn:hover { border-color: #4f6bff; transform: scale(1.08); }
    .ciav-dock-btn.is-tester {
      background: linear-gradient(135deg, #10b981, #059669);
      border-color: transparent;
      color: #052e16;
    }
    .ciav-dock-btn.is-coffee.magnet {
      transform: translateX(4px) scale(0.9);
      opacity: 0.82;
    }
    #ciav-float-dock:hover .ciav-dock-btn.is-coffee.magnet,
    #ciav-float-dock.magnet-open .ciav-dock-btn.is-coffee.magnet {
      transform: translateX(0) scale(1);
      opacity: 1;
    }

    #ciav-quick-tester-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 20100;
    }
    #ciav-quick-tester-backdrop.open { display: flex; }
    #ciav-quick-tester-box {
      width: 100%;
      max-width: 420px;
      background: #1e293b;
      color: #f1f5f9;
      border: 1px solid #334155;
      border-radius: 18px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 20px 48px rgba(2, 6, 23, 0.55);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .cqt-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .cqt-head strong { font-size: 15.5px; }
    .cqt-close {
      border: 1px solid #334155; background: #0f172a; color: #f1f5f9;
      border-radius: 999px; padding: 5px 10px; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .cqt-meta { font-size: 11.5px; color: #94a3b8; }
    .cqt-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .cqt-chip {
      flex: 1; min-width: 90px; padding: 8px 10px; border-radius: 999px;
      border: 1px solid #334155; background: #0f172a; color: #cbd5e1;
      font-size: 12.5px; font-weight: 700; cursor: pointer; text-align: center;
    }
    .cqt-chip.active { background: #4f6bff; border-color: #4f6bff; color: #fff; }
    .cqt-textarea {
      width: 100%; padding: 10px 12px; border-radius: 12px; border: 1px solid #334155;
      background: #0f172a; color: #f1f5f9; font-family: inherit; font-size: 14px; resize: vertical; outline: none;
    }
    .cqt-textarea:focus { border-color: #4f6bff; }
    .cqt-submit {
      width: 100%; padding: 11px; border: none; border-radius: 999px;
      background: #10b981; color: #052e16; font-size: 14px; font-weight: 800; cursor: pointer;
    }
    .cqt-submit:disabled { opacity: 0.55; cursor: wait; }
    .cqt-foot { display: flex; align-items: center; justify-content: space-between; font-size: 12px; }
    .cqt-foot a { color: #60a5fa; text-decoration: none; font-weight: 700; }
    .cqt-status { font-size: 12.5px; font-weight: 700; display: none; }
    .cqt-status.show { display: block; }
  `;
  document.head.appendChild(style);

  const dock = document.createElement("div");
  dock.id = "ciav-float-dock";
  dock.innerHTML = `
    <button type="button" class="ciav-dock-pill" id="ciav-dock-quota" aria-label="Token rimasti"><span>⭐</span><span class="ciav-dock-token-detail" id="ciav-dock-quota-detail"></span></button>
    <button type="button" class="ciav-dock-btn is-coffee" id="ciav-dock-coffee" title="Offri un caffè / Supporter" aria-label="Offri un caffè">☕</button>
    <button type="button" class="ciav-dock-btn is-tester" id="ciav-dock-tester" title="Segnala bug o consiglio" aria-label="Report Tester" style="display:none;">🧪</button>
  `;
  document.body.appendChild(dock);

  const modal = document.createElement("div");
  modal.id = "ciav-quick-tester-backdrop";
  modal.innerHTML = `
    <div id="ciav-quick-tester-box" role="dialog" aria-modal="true">
      <div class="cqt-head">
        <strong>🧪 Report rapido</strong>
        <button type="button" class="cqt-close" id="cqt-close">✕</button>
      </div>
      <div class="cqt-meta" id="cqt-context-label"></div>

      <div class="cqt-chips">
        <button type="button" class="cqt-chip active" data-cqt-type="bug">🐞 Bug</button>
        <button type="button" class="cqt-chip" data-cqt-type="consiglio">💡 Consiglio</button>
        <button type="button" class="cqt-chip" data-cqt-type="poco_chiaro">🤔 Poco chiaro</button>
      </div>

      <div class="cqt-chips" id="cqt-sev-chips">
        <button type="button" class="cqt-chip active" data-cqt-sev="lieve">Lieve</button>
        <button type="button" class="cqt-chip" data-cqt-sev="fastidioso">Fastidioso</button>
        <button type="button" class="cqt-chip" data-cqt-sev="bloccante">Bloccante</button>
      </div>

      <textarea class="cqt-textarea" id="cqt-text" rows="3" maxlength="800" placeholder="Descrivi in 2 righe cosa succede o cosa miglioreresti..."></textarea>
      <button type="button" class="cqt-submit" id="cqt-send">🚀 Invia report</button>
      <div class="cqt-status" id="cqt-status"></div>

      <div class="cqt-foot">
        <span style="color:#94a3b8;">Solo Tester</span>
        <a href="tester.html">Scheda completa →</a>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let qType = "bug";
  let qSev = "lieve";
  let quotaCollapseTimer = null;

  function getCurrentPageLabel() {
    const file = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/i, "");
    const openMod = document.querySelector(".modal-backdrop.open h3, .modal.open h3");
    return openMod ? `${file} › ${openMod.textContent.trim().slice(0, 35)}` : file;
  }

  function syncDockQuota() {
    const detailEl = document.getElementById("ciav-dock-quota-detail");
    if (!detailEl || !window.CreaBuildQuota) return;
    const q = window.CreaBuildQuota.getStatus();
    detailEl.textContent = `${q.remaining}/${q.limit} rimasti`;
  }

  function syncDock() {
    syncDockQuota();
    const u = window.CreaBuildQuota && typeof window.CreaBuildQuota.getUser === "function"
      ? window.CreaBuildQuota.getUser()
      : null;
    const isTester = Boolean(u && u.is_tester);
    const btnTester = document.getElementById("ciav-dock-tester");
    const btnCoffee = document.getElementById("ciav-dock-coffee");
    if (!btnTester || !btnCoffee) return;
    btnTester.style.display = isTester ? "inline-flex" : "none";
    btnCoffee.classList.toggle("magnet", isTester);
  }

  window.__ciaviaSyncDockQuota = syncDockQuota;

  const quotaDockBtn = document.getElementById("ciav-dock-quota");
  quotaDockBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    syncDockQuota();
    const isOpen = quotaDockBtn.classList.contains("is-expanded");
    clearTimeout(quotaCollapseTimer);
    if (isOpen) {
      quotaDockBtn.classList.remove("is-expanded");
      return;
    }
    quotaDockBtn.classList.add("is-expanded");
    quotaCollapseTimer = setTimeout(() => {
      quotaDockBtn.classList.remove("is-expanded");
    }, 3200);
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#ciav-dock-quota")) {
      clearTimeout(quotaCollapseTimer);
      quotaDockBtn.classList.remove("is-expanded");
    }
  });

  document.getElementById("ciav-dock-coffee").addEventListener("click", () => {
    if (window.CreaBuildQuota && typeof window.CreaBuildQuota.openSupporterFlow === "function") {
      window.CreaBuildQuota.openSupporterFlow();
    }
  });

  document.getElementById("ciav-dock-tester").addEventListener("click", () => {
    dock.classList.add("magnet-open");
    document.getElementById("cqt-context-label").textContent = `📍 Pagina: ${getCurrentPageLabel()}`;
    const st = document.getElementById("cqt-status");
    st.className = "cqt-status";
    st.textContent = "";
    modal.classList.add("open");
    setTimeout(() => document.getElementById("cqt-text").focus(), 60);
  });

  const closeQuick = () => { modal.classList.remove("open"); dock.classList.remove("magnet-open"); };
  document.getElementById("cqt-close").addEventListener("click", closeQuick);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeQuick(); });

  modal.querySelectorAll("[data-cqt-type]").forEach(btn => {
    btn.addEventListener("click", () => {
      qType = btn.dataset.cqtType;
      modal.querySelectorAll("[data-cqt-type]").forEach(b => b.classList.toggle("active", b === btn));
      document.getElementById("cqt-sev-chips").style.display = qType === "bug" ? "flex" : "none";
    });
  });

  modal.querySelectorAll("[data-cqt-sev]").forEach(btn => {
    btn.addEventListener("click", () => {
      qSev = btn.dataset.cqtSev;
      modal.querySelectorAll("[data-cqt-sev]").forEach(b => b.classList.toggle("active", b === btn));
    });
  });

  document.getElementById("cqt-send").addEventListener("click", async () => {
    const txt = document.getElementById("cqt-text").value.trim();
    const st = document.getElementById("cqt-status");
    const sendBtn = document.getElementById("cqt-send");
    if (txt.length < 3) {
      st.style.color = "#f87171";
      st.textContent = "Scrivi almeno un paio di parole.";
      st.className = "cqt-status show";
      return;
    }

    sendBtn.disabled = true;
    try {
      const Q = window.CreaBuildQuota;
      const base = (Q && Q.API_BASE) || "https://crea-build-server.onrender.com";
      const headers = (Q && typeof Q.getAuthHeaders === "function") ? Q.getAuthHeaders() : { "Content-Type": "application/json" };
      const res = await fetch(`${base}/tester-feedback`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          tipo_report: "rapido",
          pagina: getCurrentPageLabel(),
          categoria: qType,
          gravita: qType === "bug" ? qSev : "",
          messaggio: txt,
          dispositivo: window.innerWidth <= 680 ? "mobile" : "desktop"
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.errore || "Errore invio");

      document.getElementById("cqt-text").value = "";
      st.style.color = "#4ade80";
      st.textContent = "✅ Inviato! Grazie.";
      st.className = "cqt-status show";
      setTimeout(closeQuick, 1100);
    } catch (err) {
      st.style.color = "#f87171";
      st.textContent = "⚠️ " + err.message;
      st.className = "cqt-status show";
    } finally {
      sendBtn.disabled = false;
    }
  });

  window.__ciaviaSyncTesterBtn = syncDock;
  syncDock();
  setTimeout(syncDock, 1200);
})();