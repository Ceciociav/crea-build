(function () {
  const API_BASE = "https://crea-build-server.onrender.com";
  const DONATION_URL = "https://paypal.me/VCiavarella446";
  const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 ora (in millisecondi)

  const KEYS = {
    welcome: "creabuild_welcome_choice_v1",
    guestId: "creabuild_guest_id_v1",
    token: "creabuild_auth_token_v1",
    user: "creabuild_user_v1",
    quota: "creabuild_quota_cache_v1",
    lastActive: "ciavia_last_active_v1"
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
      localStorage.removeItem(KEYS.user);
      localStorage.removeItem(KEYS.lastActive);
      localStorage.setItem(KEYS.quota, JSON.stringify({ limit: 3, used: 0, remaining: 3, role: "ospite" }));
      try { sessionStorage.setItem("ciavia_session_expired", "1"); } catch {}

      if (page !== "login.html") {
        window.location.replace("login.html?expired=1");
        return true;
      }
      return false;
    }

    touchActivity();
    return false;
  }

  // Controllo immediato all'apertura della pagina
  if (checkSessionExpiry()) return;

  // Aggiorna l'orario di attività mentre l'utente usa l'app o quando la chiude/mette in background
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
    const limit = role === "supporter" ? 30 : (role === "registrato" ? 10 : 3);
    return { limit, used: 0, remaining: limit, role };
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

  function syncSupporterButtons(q) {
    const isSupporter = q.role === "supporter";
    const hideOnThisPage = skipWelcomePages.includes(page);

    document.querySelectorAll("[data-quota-badge]").forEach(badge => {
      let btn = badge.parentElement ? badge.parentElement.querySelector(".cb-supporter-pill") : null;

      if (isSupporter || hideOnThisPage) {
        if (btn) btn.remove();
        return;
      }

      if (!btn) {
        btn = document.createElement("a");
        btn.className = "cb-supporter-pill";
        btn.href = DONATION_URL;
        btn.target = "_blank";
        btn.rel = "noopener noreferrer";
        btn.title = "Supporta il progetto e sblocca 30 Token al giorno";
        badge.insertAdjacentElement("afterend", btn);
      }

      if (q.remaining <= 0) {
        btn.textContent = "⭐ Sblocca 30 Token";
        btn.classList.add("is-empty");
      } else {
        btn.textContent = "☕ Supporter";
        btn.classList.remove("is-empty");
      }
    });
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

    syncSupporterButtons(q);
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
    DONATION_URL,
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

// Stili globali pulsante Supporter + Mobile Responsive
const mobileStyle = document.createElement("style");
mobileStyle.textContent = `
  .cb-supporter-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    margin-left: 8px;
    padding: 5px 11px;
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
    .cb-supporter-pill { margin-left: 0; margin-top: 6px; }
  }
`;
document.head.appendChild(mobileStyle);

// Adattamento automatico layout su smartphone e finestre PC strette
(function injectResponsiveLayout() {
  if (document.getElementById("ciavia-responsive-style")) return;
  const style = document.createElement("style");
  style.id = "ciavia-responsive-style";
  style.textContent = `
    html, body {
      max-width: 100%;
      overflow-x: hidden;
    }
    @media (max-width: 768px) {
      body {
        padding: 14px !important;
      }
      .top-bar {
        flex-direction: column-reverse !important;
        align-items: center !important;
        gap: 12px !important;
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
        width: 100% !important;
      }
      .brand-logo {
        height: 96px !important;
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

      // Esclude le voci già possedute / saltate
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
    const headerTitle = (titleEl?.textContent || "Riepilogo CiavIA").replace(/& Checklist.*$/i, "").trim();
    lines.push(`*${headerTitle}*`);

    // Se siamo in ricambi.html aggiunge automaticamente il veicolo attivo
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
    lines.push("_Creato con CiavIA_");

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
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}