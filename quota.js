(function () {
  const API_BASE = "https://crea-build-server.onrender.com";

  const KEYS = {
    welcome: "creabuild_welcome_choice_v1",
    guestId: "creabuild_guest_id_v1",
    token: "creabuild_auth_token_v1",
    user: "creabuild_user_v1",
    quota: "creabuild_quota_cache_v1"
  };

  const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const skipWelcomePages = ["benvenuto.html", "login.html", "assistenza.html", "privacy.html"];
  if (!localStorage.getItem(KEYS.welcome) && !skipWelcomePages.includes(page)) {
    window.location.replace("benvenuto.html");
    return;
  }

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
    const limit = role === "supporter" ? 30 : (role === "registrato" ? 10 : 3);
    return { limit, used: 0, remaining: limit, role };
  }

  function saveState({ token, user, quota }) {
    if (token !== undefined) {
      if (token) localStorage.setItem(KEYS.token, token);
      else localStorage.removeItem(KEYS.token);
    }
    if (user !== undefined) {
      if (user) localStorage.setItem(KEYS.user, JSON.stringify(user));
      else localStorage.removeItem(KEYS.user);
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

  function updateUI() {
    const user = getUser();
    const q = getCachedQuota();

    document.querySelectorAll("[data-quota-badge]").forEach(el => {
      const icon = q.role === "supporter" ? "⭐" : "⚡";
      el.textContent = `${icon} Ricerche IA: ${q.remaining}/${q.limit}`;
    });

    document.querySelectorAll("[data-profile-label]").forEach(el => {
      el.textContent = user ? user.nickname : "Accedi";
    });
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

  async function syncWithServer() {
    try {
      const data = await apiCall("/quota");
      saveState({ user: data.user || null, quota: data.quota });
      return data;
    } catch {
      updateUI();
      return null;
    }
  }

  window.CreaBuildQuota = {
    API_BASE,
    getAuthHeaders,
    getUser,
    getStatus: getCachedQuota,
    syncWithServer,

    applyServerQuota(quota) {
      if (quota) saveState({ quota });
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
      await syncWithServer();
    },

    async sendSupport({ email, nickname, oggetto, messaggio }) {
      return await apiCall("/support", {
        method: "POST",
        body: { email, nickname, oggetto, messaggio }
      });
    },

    logout() {
      saveState({ token: "", user: null, quota: { limit: 3, used: 0, remaining: 3, role: "ospite" } });
      syncWithServer();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      updateUI();
      syncWithServer();
    });
  } else {
    updateUI();
    syncWithServer();
  }
})();
// Adattamento automatico per schermi smartphone (Mobile Responsive)
  const mobileStyle = document.createElement("style");
  mobileStyle.textContent = `
    @media (max-width: 640px) {
      body { padding: 12px !important; }
      .brand-logo { height: 80px !important; }
      .top-bar { gap: 12px !important; }
      .utility-toolbar { width: 100%; gap: 8px !important; }
      .tool-btn { min-height: 40px !important; padding: 8px 12px !important; font-size: 13px !important; }
      .tool-tooltip, #btn-close { display: none !important; }
      .card, .hero, .nav-card { padding: 16px !important; }
      h1 { font-size: 24px !important; }
      .google-search-input { min-width: 0 !important; max-width: 100% !important; }
      table { display: block; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    }
  `;
  document.head.appendChild(mobileStyle);
