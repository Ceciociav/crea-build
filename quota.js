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
  const hasWelcomeAccess =
    Boolean(localStorage.getItem(KEYS.welcome)) ||
    Boolean(localStorage.getItem(KEYS.user)) ||
    localStorage.getItem("ciavia_guest_session_v1") === "1" ||
    sessionStorage.getItem("ciavia_guest_session_v1") === "1";

  if (!hasWelcomeAccess && !skipWelcomePages.includes(page)) {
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
          btn.title = "Registrati gratis per avere 10 Token IA al giorno";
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

    const roleLabel = q.role === "supporter"
      ? "⭐ Piano Supporter"
      : (q.role === "registrato" ? "👤 Utente Registrato" : "👋 Ospite");
    const quotaMsg = `${roleLabel} • ${q.remaining} su ${q.limit} token IA rimasti oggi`;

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

    document.querySelectorAll("[data-profile-label]").forEach(el => {
      el.textContent = user ? user.nickname : "Accedi";
    });

    syncSupporterButtons(q);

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
// Pillola flottante globale di caricamento IA con mini-mascotte e frasi dinamiche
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
      "CiavIA sta elaborando la risposta...",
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
      .ciavia-loader-mascot {
        width: 38px;
        height: 38px;
        object-fit: contain;
        flex-shrink: 0;
        animation: ciaviaBounce 1.2s ease-in-out infinite;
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
      @keyframes ciaviaBounce {
        0%, 100% { transform: translateY(0) scale(1); }
        50% { transform: translateY(-4px) scale(1.05); }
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
  let currentMessages = ["CiavIA sta elaborando..."];

  function ensurePill() {
    if (pillEl) return pillEl;
    pillEl = document.createElement("div");
    pillEl.className = "ciavia-loader-pill";
    pillEl.setAttribute("role", "status");
    pillEl.setAttribute("aria-live", "polite");
    pillEl.innerHTML = `
      <img class="ciavia-loader-mascot" src="Assets/logo.webp" alt="" />
      <div class="ciavia-loader-body">
        <div class="ciavia-loader-msg">CiavIA sta elaborando...</div>
        <div class="ciavia-loader-sub">Ricerca IA in corso</div>
      </div>
      <div class="ciavia-loader-timer">0s</div>
      <div class="ciavia-loader-bar"></div>
    `;
    document.body.appendChild(pillEl);
    return pillEl;
  }

  function startLoader(matchedPath) {
    activeRequests++;
    currentMessages = MESSAGES_BY_PATH[matchedPath] || ["CiavIA sta elaborando..."];

    if (activeRequests > 1) return;

    startTime = Date.now();
    clearTimeout(showDelayTimer);
    clearInterval(tickTimer);

    // Ritardo di 350ms per non lampeggiare sulle risposte lampo
    showDelayTimer = setTimeout(() => {
      if (activeRequests <= 0) return;
      const el = ensurePill();
      const pageLogo = document.querySelector(".brand-logo");
      const img = el.querySelector(".ciavia-loader-mascot");
      if (img) img.src = (pageLogo && pageLogo.getAttribute("src")) || "Assets/logo.webp";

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
            : "Ricerca IA in corso";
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
// Sincronizzazione Cloud automatica + Indicatore visivo (0 token, solo utenti loggati)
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
    "ciavia_giochi_wishlist_v1",
    "ciavia_giochi_searches_v1"
  ];
  const TOKEN_KEY = "creabuild_auth_token_v1";
  const API_BASE = (window.CreaBuildQuota && window.CreaBuildQuota.API_BASE) || "https://crea-build-server.onrender.com";

  let cloudReady = false;
  let isApplyingRemote = false;
  let pushTimer = null;
  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;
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
      .cb-cloud-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 13px;
        line-height: 1.2;
        cursor: pointer;
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
        border: 1px solid rgba(16, 185, 129, 0.3);
        touch-action: manipulation;
        transition: transform 0.15s ease, opacity 0.2s ease, background-color 0.2s ease;
      }
      .cb-cloud-pill:active { transform: scale(0.94); }
      body.dark-theme .cb-cloud-pill {
        background: rgba(16, 185, 129, 0.2);
        color: #6ee7b7;
        border-color: rgba(16, 185, 129, 0.38);
      }
      .cb-cloud-pill.is-syncing {
        background: rgba(59, 130, 246, 0.14);
        color: #2563eb;
        border-color: rgba(59, 130, 246, 0.32);
        animation: ciaviaCloudPulse 1.1s ease-in-out infinite;
      }
      body.dark-theme .cb-cloud-pill.is-syncing {
        background: rgba(59, 130, 246, 0.24);
        color: #93c5fd;
        border-color: rgba(59, 130, 246, 0.42);
      }
      .cb-cloud-pill.is-offline {
        background: rgba(245, 158, 11, 0.14);
        color: #b45309;
        border-color: rgba(245, 158, 11, 0.32);
      }
      body.dark-theme .cb-cloud-pill.is-offline {
        background: rgba(245, 158, 11, 0.2);
        color: #fcd34d;
        border-color: rgba(245, 158, 11, 0.38);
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
      @keyframes ciaviaCloudPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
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

  function getAuthToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }
  window.__ciaviaStatusToast = showCloudStatusToast;

  function setCloudBadge(state) {
    const hasToken = !!getAuthToken();
    const existing = document.getElementById("ciavia-cloud-pill");

    if (!hasToken || state === "hidden") {
      if (existing) existing.remove();
      return;
    }

    const slot = document.getElementById("ciavia-cloud-slot");
    let pill = existing;

    if (!pill) {
      pill = document.createElement("button");
      pill.id = "ciavia-cloud-pill";
      pill.type = "button";
      pill.className = "cb-cloud-pill";
      pill.setAttribute("aria-label", "Stato sincronizzazione Cloud");
      pill.addEventListener("click", () => {
        showCloudStatusToast(pill.dataset.cloudMsg || "☁️ Dati sincronizzati nel Cloud");
      });
    }

    if (slot) {
      if (pill.parentElement !== slot) slot.appendChild(pill);
    } else {
      const badge = document.querySelector("[data-quota-badge]");
      if (badge && badge.parentElement && !pill.parentElement) {
        badge.insertAdjacentElement("afterend", pill);
      }
    }

    pill.classList.remove("is-syncing", "is-offline");
    pill.textContent = "☁️";

    if (state === "syncing") {
      pill.classList.add("is-syncing");
      pill.dataset.cloudMsg = "☁️ Salvataggio nel Cloud in corso...";
    } else if (state === "offline") {
      pill.classList.add("is-offline");
      pill.dataset.cloudMsg = "☁️ Modalità Locale: server non raggiungibile";
    } else {
      pill.dataset.cloudMsg = "☁️ Dati sincronizzati nel Cloud";
    }
    pill.title = pill.dataset.cloudMsg;
  }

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
    setCloudBadge("syncing");
    try {
      const res = await fetch(API_BASE + "/cloud/data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({ data: readLocalBundle() })
      });
      setCloudBadge(res.ok ? "synced" : "offline");
    } catch {
      setCloudBadge("offline");
    }
  }

  function schedulePush() {
    if (!cloudReady || isApplyingRemote || !getAuthToken()) return;
    setCloudBadge("syncing");
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushToCloud, 1500);
  }

  async function pullFromCloud() {
    const token = getAuthToken();
    if (!token) {
      clearLocalCloudCache();
      setCloudBadge("hidden");
      return;
    }
    setCloudBadge("syncing");
    try {
      const res = await fetch(API_BASE + "/cloud/data", {
        method: "GET",
        headers: { "Authorization": "Bearer " + token }
      });
      if (!res.ok) {
        setCloudBadge("offline");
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
        setCloudBadge("synced");
        if (typeof window.updateLocalBadges === "function") {
          try { window.updateLocalBadges(); } catch {}
        }
        window.dispatchEvent(new CustomEvent("ciavia:cloud-synced"));
      } else {
        cloudReady = true;
        if (Object.keys(readLocalBundle()).length > 0) {
          pushToCloud();
        } else {
          setCloudBadge("synced");
        }
      }
    } catch {
      setCloudBadge("offline");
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
        const v = String(value || "").trim();
        const prev = localStorage.getItem(key) || "";
        // Permette sempre di eliminare/svuotare vecchi dati rimasti in locale
        if (!v || v === "[]" || v === "{}" || v.length < prev.length) {
          origSetItem.call(this, key, value);
          return;
        }
        showGuestSaveModal();
        return; // Blocca i nuovi salvataggi per gli ospiti e apre l'avviso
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
// --- TELEMETRIA SILENZIOSA & HELPER CIAVIA (0 TOKEN) ---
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

  // Traccia automaticamente 1 page_view all'apertura della pagina
  window.addEventListener("load", () => {
    setTimeout(() => {
      track("page_view", detectModulo());
    }, 800);
  });
})();
// --- BARRA NAVIGAZIONE UNIFICATA (MENU SX / HOME + NUVOLA CENTRO / LOGIN DX) ---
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
      /* TESTATA CON SFONDO SFUMATO */
      .top-bar {
        background: linear-gradient(145deg, rgba(59, 91, 253, 0.20) 0%, rgba(14, 165, 233, 0.12) 52%, rgba(255, 255, 255, 0.96) 100%);
        border: 1px solid rgba(59, 91, 253, 0.24);
        border-radius: 18px;
        padding: 14px 16px;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.07);
      }
      body.dark-theme .top-bar {
        background: linear-gradient(145deg, rgba(79, 107, 255, 0.34) 0%, rgba(14, 165, 233, 0.18) 52%, rgba(30, 41, 59, 0.96) 100%);
        border-color: rgba(79, 107, 255, 0.38);
        box-shadow: 0 8px 24px rgba(2, 6, 23, 0.42);
      }
      .top-controls {
        width: 100% !important;
        align-items: stretch !important;
        margin-left: 0 !important;
      }
      /* GRIGLIA RIGIDA A 3 COLONNE: SX / CENTRO / DX */
      .utility-toolbar {
        width: 100% !important;
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) !important;
        align-items: start !important;
        gap: 8px !important;
      }
      .ciavia-nav-left {
        justify-self: start;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .tool-btn.ciavia-tester-btn {
        width: 38px !important;
        height: 38px !important;
        min-height: 38px !important;
        padding: 0 !important;
        border-color: #10b981 !important;
        background: rgba(16, 185, 129, 0.14) !important;
        color: #10b981 !important;
        font-size: 16px !important;
      }
      .ciavia-nav-center {
        justify-self: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      .ciavia-nav-right {
        justify-self: end;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        min-width: 0;
      }
      .ciavia-star-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
        height: 34px;
        padding: 0 9px;
        margin-right: 6px;
        border-radius: 999px;
        background: linear-gradient(135deg, #fef3c7, #fde68a);
        border: 1px solid #f59e0b;
        color: #92400e !important;
        font-size: 12px;
        font-weight: 800;
        text-decoration: none !important;
        white-space: nowrap;
        flex-shrink: 0;
      }
      body.dark-theme .ciavia-star-pill {
        background: rgba(245, 158, 11, 0.22);
        border-color: rgba(251, 191, 36, 0.55);
        color: #fcd34d !important;
      }
      .ciavia-cloud-slot {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 22px;
      }
      .ciavia-cloud-slot:empty {
        display: none;
      }
      .ciavia-sub-quota-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .tool-btn.ciavia-nav-pill {
        width: auto !important;
        height: 38px !important;
        min-height: 38px !important;
        padding: 0 11px !important;
        gap: 6px !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        white-space: nowrap !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        max-width: 100% !important;
      }
      .tool-btn.ciavia-nav-pill.is-active-home {
        border-color: var(--primary, #3b5bfd) !important;
        background: var(--primary-soft, #eef2ff) !important;
        color: var(--primary, #3b5bfd) !important;
      }
      /* LIMITE RIGIDO NOME UTENTE NEL LOGIN */
      .tool-btn.ciavia-login-pill {
        max-width: 138px !important;
        overflow: hidden !important;
      }
      .tool-btn.ciavia-login-pill [data-profile-label] {
        display: inline-block !important;
        max-width: 92px !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        vertical-align: middle;
      }
      .ciavia-nav-pill + .tool-tooltip {
        display: none !important;
      }
      .ciavia-menu-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
      }
      .ciavia-menu-dropdown {
        position: absolute;
        top: calc(100% + 8px);
        left: 0;
        min-width: 235px;
        background: var(--card, #ffffff);
        color: var(--text, #182032);
        border: 1px solid var(--border, #e5e9f2);
        border-radius: 14px;
        padding: 6px;
        box-shadow: 0 14px 34px rgba(15, 23, 42, 0.22);
        display: none;
        flex-direction: column;
        gap: 4px;
        z-index: 99990;
      }
      .ciavia-menu-dropdown.open {
        display: flex;
      }
      .ciavia-menu-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border: none;
        border-radius: 10px;
        background: transparent;
        color: var(--text, #182032);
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
        background: var(--surface-hover, #f1f5f9);
      }
      .ciavia-menu-item.is-quota {
        background: var(--primary-soft, #eef2ff);
        color: var(--primary, #3b5bfd);
        font-weight: 700;
      }
      .ciavia-menu-item.is-tester {
        color: #10b981;
      }
      .ciavia-menu-item.is-install {
        color: var(--primary, #3b5bfd);
      }
      @media (max-width: 680px) {
        .top-bar {
          padding: 12px 12px;
          border-radius: 16px;
        }
        .tool-btn.ciavia-nav-pill {
          padding: 0 9px !important;
          font-size: 12.5px !important;
        }
        .tool-btn.ciavia-login-pill {
          max-width: 112px !important;
        }
        .tool-btn.ciavia-login-pill [data-profile-label] {
          max-width: 68px !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function setupCleanNav() {
    const toolbar = document.querySelector(".utility-toolbar");
    if (!toolbar || toolbar.dataset.cleanNavReady === "1") return;
    toolbar.dataset.cleanNavReady = "1";

    let homeLink = toolbar.querySelector('a.tool-btn[href="index.html"]');
    const loginLink = toolbar.querySelector('a.tool-btn[href*="login.html"]');
    const quotaBadge = toolbar.querySelector("[data-quota-badge]");
    const themeBtn = toolbar.querySelector("#btn-theme");
    const customizeBtn = toolbar.querySelector("#btn-customize-home");
    const testerWrap = toolbar.querySelector("#tester-action-wrap");
    const installWrap = toolbar.querySelector("#install-action-wrap");
    const installBtn = toolbar.querySelector("#btn-install-app");

    // 1. Tasto Home (sempre presente su tutte le pagine)
    if (!homeLink) {
      homeLink = document.createElement("a");
      homeLink.href = "index.html";
      homeLink.className = "tool-btn";
      homeLink.setAttribute("aria-label", "Home");
      homeLink.innerHTML = "<span>🏠</span>";
    }
    homeLink.classList.add("ciavia-nav-pill");
    if (isHomePage) homeLink.classList.add("is-active-home");
    if (!homeLink.querySelector(".ciavia-nav-label")) {
      const lbl = document.createElement("span");
      lbl.className = "ciavia-nav-label";
      lbl.textContent = "Home";
      homeLink.appendChild(lbl);
    }

    // 2. Tasto Login / Profilo con larghezza bloccata
    if (loginLink) {
      loginLink.classList.add("ciavia-nav-pill", "ciavia-login-pill");
      const profLbl = loginLink.querySelector("[data-profile-label]");
      if (profLbl) {
        profLbl.style.display = "inline-block";
      } else {
        const lbl = document.createElement("span");
        lbl.setAttribute("data-profile-label", "");
        lbl.textContent = "Accedi";
        loginLink.appendChild(lbl);
      }
    }

    // 3. Nascondi i tasti secondari originali nella barra
    const hideNode = (el) => {
      if (!el) return;
      const target = el.closest(".tool-action") || el;
      target.classList.add("ciavia-moved-to-menu");
    };
    hideNode(themeBtn);
    hideNode(customizeBtn);
    if (testerWrap) testerWrap.classList.add("ciavia-moved-to-menu");
    if (installWrap) installWrap.classList.add("ciavia-moved-to-menu");

    // 4. Posizionamento contatore token
    if (quotaBadge) {
      const quotaStack = quotaBadge.closest(".cb-quota-stack");
      const supPill = toolbar.querySelector(".cb-supporter-pill");

      if (isHomePage) {
        (quotaStack || quotaBadge).classList.add("ciavia-moved-to-menu");
        if (supPill) supPill.classList.add("ciavia-moved-to-menu");
      } else {
        const brandText = document.querySelector(".brand-text") || document.querySelector(".brand-inline");
        if (brandText) {
          const subRow = document.createElement("div");
          subRow.className = "ciavia-sub-quota-row";
          subRow.appendChild(quotaBadge);
          if (supPill) subRow.appendChild(supPill);
          brandText.appendChild(subRow);
          if (quotaStack && quotaStack.children.length === 0) quotaStack.remove();
        }
      }
    }

    // 5. Crea ☰ Menu a SINISTRA
    const leftSlot = document.createElement("div");
    leftSlot.className = "ciavia-nav-left";

    const menuWrap = document.createElement("div");
    menuWrap.className = "ciavia-menu-wrap";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "tool-btn ciavia-nav-pill";
    menuBtn.setAttribute("aria-haspopup", "true");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.innerHTML = "<span>☰</span><span>Menu</span>";

    const dropdown = document.createElement("div");
    dropdown.className = "ciavia-menu-dropdown";
    dropdown.setAttribute("role", "menu");

    function buildMenuItems() {
      dropdown.innerHTML = "";

      if (isHomePage && window.CreaBuildQuota) {
        const q = window.CreaBuildQuota.getStatus();
        const roleLabel = q.role === "supporter"
          ? "⭐ Piano Supporter"
          : (q.role === "registrato" ? "👤 Utente Registrato" : "👋 Ospite");
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ciavia-menu-item is-quota";
        item.innerHTML = `<span>⚡</span><span>Token oggi: ${q.remaining}/${q.limit}</span>`;
        item.addEventListener("click", () => {
          closeMenu();
          if (window.__ciaviaStatusToast) {
            window.__ciaviaStatusToast(`${roleLabel} • ${q.remaining} su ${q.limit} token IA rimasti oggi`);
          }
        });
        dropdown.appendChild(item);
      }

      if (customizeBtn) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ciavia-menu-item";
        item.innerHTML = "<span>🎛️</span><span>Personalizza Home</span>";
        item.addEventListener("click", () => {
          closeMenu();
          customizeBtn.click();
        });
        dropdown.appendChild(item);
      }

      if (themeBtn) {
        const isDark = document.body.classList.contains("dark-theme");
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ciavia-menu-item";
        item.innerHTML = isDark
          ? "<span>☀️</span><span>Modalità Chiara</span>"
          : "<span>🌙</span><span>Modalità Scura</span>";
        item.addEventListener("click", () => {
          themeBtn.click();
          closeMenu();
        });
        dropdown.appendChild(item);
      }

      const isAppInstalled =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;

      if (!isAppInstalled) {
        const installNoticeItem = document.createElement("button");
        installNoticeItem.type = "button";
        installNoticeItem.className = "ciavia-menu-item is-install";
        installNoticeItem.innerHTML = "<span>📲</span><span>Avviso & Guida icona</span>";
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
                    <h3>📲 Aggiungi CiavIA alla Home</h3>
                    <button type="button" class="ciavia-sup-close" id="ciavia-ginst-close">✕ Chiudi</button>
                  </div>
                  <p class="ciavia-sup-info">Salva CiavIA come icona sul tuo dispositivo per aprirla a schermo intero come un'app:</p>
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
      supportItem.style.color = "#d97706";
      supportItem.innerHTML = "<span>☕</span><span>Sostieni CiavIA</span>";
      supportItem.addEventListener("click", () => {
        closeMenu();
        if (window.CreaBuildQuota && typeof window.CreaBuildQuota.openSupporterFlow === "function") {
          window.CreaBuildQuota.openSupporterFlow();
        }
      });
      dropdown.appendChild(supportItem);
    }

    function openMenu() {
      buildMenuItems();
      dropdown.classList.add("open");
      menuBtn.setAttribute("aria-expanded", "true");
    }

    function closeMenu() {
      dropdown.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (dropdown.classList.contains("open")) closeMenu();
      else openMenu();
    });
    document.addEventListener("click", (e) => {
      if (!menuWrap.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });

    menuWrap.append(menuBtn, dropdown);
    leftSlot.appendChild(menuWrap);
    const testerHeaderLink = document.createElement("a");
    testerHeaderLink.id = "ciavia-header-tester-btn";
    testerHeaderLink.href = "tester.html";
    testerHeaderLink.className = "tool-btn ciavia-tester-btn";
    testerHeaderLink.title = "Area Beta Tester";
    testerHeaderLink.setAttribute("aria-label", "Area Beta Tester");
    testerHeaderLink.innerHTML = "<span>🧪</span>";
    testerHeaderLink.style.display = "none";
    leftSlot.appendChild(testerHeaderLink);

    function syncTesterHeaderBtn() {
      const u = window.CreaBuildQuota && typeof window.CreaBuildQuota.getUser === "function"
        ? window.CreaBuildQuota.getUser()
        : null;
      const show = Boolean(u && u.is_tester === true) && pageFile !== "tester.html";
      testerHeaderLink.style.display = show ? "inline-flex" : "none";
    }
    window.__ciaviaSyncTesterBtn = syncTesterHeaderBtn;
    syncTesterHeaderBtn();

    // 6. Crea colonna CENTRALE: [🏠 Home] + sotto [☁️ Cloud]
    const centerSlot = document.createElement("div");
    centerSlot.className = "ciavia-nav-center";
    const homeWrap = homeLink.closest(".tool-action") || homeLink;
    centerSlot.appendChild(homeWrap);

    const cloudSlot = document.createElement("div");
    cloudSlot.id = "ciavia-cloud-slot";
    cloudSlot.className = "ciavia-cloud-slot";
    const existingCloud = document.getElementById("ciavia-cloud-pill");
    if (existingCloud) cloudSlot.appendChild(existingCloud);
    centerSlot.appendChild(cloudSlot);

    // 7. Crea colonna DESTRA: [👤 Login]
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
// --- MODALE SUPPORTER PAYPAL A 2 STEP (STILE SUITE) ---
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
        background: var(--card, #ffffff);
        color: var(--text, #182032);
        border: 1px solid var(--border, #e5e9f2);
        border-radius: 18px;
        padding: 20px 22px;
        box-shadow: 0 22px 48px rgba(15, 23, 42, 0.30);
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
        border-bottom: 1px solid var(--border, #e5e9f2);
      }
      .ciavia-sup-head h3 { margin: 0; font-size: 17px; font-weight: 800; }
      .ciavia-sup-close {
        background: var(--surface-subtle, #f8fafc);
        border: 1px solid var(--border, #e5e9f2);
        color: var(--text, #182032);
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
        color: var(--muted, #5f6c84);
      }
      .ciavia-sup-info strong { color: var(--text, #182032); }
      .ciavia-sup-card {
        background: var(--surface-subtle, #f8fafc);
        border: 1px solid var(--border, #e5e9f2);
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 13px;
        line-height: 1.5;
        color: var(--muted, #5f6c84);
      }
      .ciavia-sup-card strong { color: var(--text, #182032); }
      .ciavia-sup-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ciavia-sup-field label {
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--muted, #5f6c84);
      }
      .ciavia-sup-field input {
        width: 100%;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--border, #e5e9f2);
        background: var(--surface-subtle, #f8fafc);
        color: var(--text, #182032);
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
        background: var(--primary, #3b5bfd);
        color: #ffffff;
        font-weight: 800;
        font-size: 14px;
        cursor: pointer;
      }
      .ciavia-sup-btn-sec {
        width: 100%;
        padding: 9px 14px;
        border-radius: 10px;
        border: 1px solid var(--border, #e5e9f2);
        background: transparent;
        color: var(--text, #182032);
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
          <h3 id="ciavia-sup-title">⭐ Diventa Supporter CiavIA</h3>
          <button type="button" class="ciavia-sup-close" id="ciavia-sup-close">✕ Chiudi</button>
        </div>

        <div id="ciavia-sup-step1">
          <p class="ciavia-sup-info">
            Con una <strong>donazione libera</strong> (nessun abbonamento automatico) sostieni i costi dei server e sblocchi subito sul tuo account:
          </p>
          <div class="ciavia-sup-card" style="margin-top:10px;">
            <div>⚡ <strong>30 Token IA al giorno</strong> (invece di 10)</div>
            <div>🚀 <strong>10 utilizzi giornalieri IA Pro</strong></div>
            <div>🔍 <strong>Verifica manuale:</strong> dopo la donazione su PayPal torna qui e conferma. Attiveremo il tuo account appena verificato il movimento (di solito entro poche ore).</div>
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
            <input type="text" id="ciavia-sup-ref" placeholder="Solo se diverso dal tuo account CiavIA" maxlength="120" />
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
            Il tuo account ha già attivi i <strong>30 Token IA/giorno + 10 IA Pro</strong>.
          </p>
          <div class="ciavia-sup-card" style="margin-top:10px;">
            Se ti piace CiavIA e vuoi offrirci un altro caffè per sostenere i server, puoi fare una donazione libera diretta su PayPal.Me (non serve inviare nessuna nuova richiesta di attivazione).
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
            data.messaggio || "Richiesta inviata! Verificheremo la donazione e attiveremo il tuo piano Supporter appena possibile.";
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
        window.__ciaviaStatusToast("🔒 Registrati o accedi prima di supportare CiavIA.");
      }
      window.location.href = "login.html?supporter=1";
      return;
    }

    const status = window.CreaBuildQuota ? window.CreaBuildQuota.getStatus() : null;
    if (status && status.role === "supporter") {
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
    if (!link) return;
    e.preventDefault();
    openSupporterFlow();
  });
})();
// --- AVVISO REGALO SUPPORTER DA ADMIN (CON PRESA VISIONE) ---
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
          Ciao <strong>${(user.nickname || "amico").replace(/</g, "<")}</strong>! Lo sviluppatore ti ha regalato la modalità <strong>⭐ Supporter</strong> su CiavIA.
        </p>

        <div class="ciavia-sup-card">
          <div>⚡ Ora hai <strong>30 Token IA al giorno + 10 IA Pro</strong> attivi sul tuo account.</div>
          <div style="margin-top:6px;">💬 Se non l'hai già fatto, ci aiuteresti tantissimo lasciando un breve feedback cliccando il pulsante qui sotto!</div>
        </div>

        <div class="ciavia-sup-actions">
          <a class="ciavia-sup-btn-gold" id="ciavia-gift-feedback-link" href="${feedbackHref}" style="text-align:center;text-decoration:none;">
            ${feedbackLabel}
          </a>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin-top:4px;">
          <input type="checkbox" id="ciavia-gift-ack" style="width:17px;height:17px;accent-color:var(--primary,#3b5bfd);cursor:pointer;" />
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
    if (adminMsgOpened || document.getElementById("ciavia-admin-msg-backdrop")) return;
    adminMsgOpened = true;

    const safeName = String(u.nickname || "utente").replace(/</g, "");
    const safeText = String(msg.text || "").trim().replace(/</g, "");
    const safeLink = String(msg.link || "").trim();
    const safeLabel = String(msg.link_label || "Apri link").trim().replace(/</g, "");

    const backdrop = document.createElement("div");
    backdrop.id = "ciavia-admin-msg-backdrop";
    backdrop.className = "ciavia-sup-backdrop";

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
        <button type="button" class="ciavia-sup-btn-prim" id="ciavia-adm-read-btn">✓ Ho letto</button>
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
  (function initAccountStarBadge() {
    function ensureStarBadge() {
      const loginLink = document.querySelector('a.tool-btn[href*="login.html"]');
      const rightSlot = loginLink ? (loginLink.closest(".ciavia-nav-right") || loginLink.parentElement) : null;
      if (!rightSlot) return null;

      let pill = document.getElementById("ciavia-header-star-pill");
      if (!pill) {
        pill = document.createElement("a");
        pill.id = "ciavia-header-star-pill";
        pill.href = "login.html#account-rank-box";
        pill.className = "ciavia-star-pill";
        pill.style.display = "none";
        rightSlot.prepend(pill);
      }
      return pill;
    }

    function syncStarBadge() {
      const pill = ensureStarBadge();
      if (!pill) return;

      const u = window.CreaBuildQuota && typeof window.CreaBuildQuota.getUser === "function"
        ? window.CreaBuildQuota.getUser()
        : null;
      if (!u) {
        pill.style.display = "none";
        return;
      }

      let stars = 0;
      try {
        const prog = JSON.parse(localStorage.getItem("ciavia_concorsi_progress_v1") || "null");
        stars = Math.max(0, Number(prog?.stars || 0));
      } catch {}

      if (stars > 0) {
        pill.textContent = `⭐ ${stars}`;
        pill.title = `Traguardi Account: ${stars} ${stars === 1 ? "Stella" : "Stelle"}`;
        pill.style.display = "inline-flex";
      } else {
        pill.style.display = "none";
      }
    }

    window.__ciaviaSyncStarBadge = syncStarBadge;

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(syncStarBadge, 50));
    } else {
      setTimeout(syncStarBadge, 50);
    }

    window.addEventListener("ciavia:cloud-synced", syncStarBadge);
    window.addEventListener("ciavia:cloud-local-updated", syncStarBadge);
  })();
})();