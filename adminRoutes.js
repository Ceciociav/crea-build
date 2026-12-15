const crypto = require("crypto");

let emergencyMode = "normal"; // "normal" | "all_blocked" | "admin_only" | "total_lock"
let maintenanceMessage = "Stiamo effettuando un breve aggiornamento. Torniamo online tra poco!";
const adminLoginAttempts = new Map();

// Configurazione globale moduli (default: solo Viaggi attivo al lancio)
const ALLOWED_MODULE_KEYS = [
  "viaggi",
  "concorsi",
  "pc_giochi",
  "testi",
  "ogni_giorno",
  "eventi",
  "sport",
  "dieta",
  "ricambi",
  "ia",
  "scrittura",
  "build",
  "giochi"
];

const DEFAULT_MODULES_VISIBILITY = {
  viaggi: "attivo",       // "attivo" | "anteprima" | "nascosto"
  concorsi: "anteprima",
  pc_giochi: "anteprima",
  testi: "anteprima",
  ogni_giorno: "anteprima"
};

const DEFAULT_GLOBAL_BANNER = {
  active: false,
  text: "",
  link: "",
  link_label: "",
  type: "info",           // "info" | "warn" | "ok"
  target: "tutti",        // "tutti" | "registrati" | "ospiti"
  ack_required: false,
  updated_at: null
};

const DEFAULT_UI_THEME = {
  brandName: "Ciav",
  hideIaLabel: true,
  defaultTheme: "dark",
  logoColorStart: "#ffffff",
  logoColorEnd: "#2563eb",
  logoDotColor: "#06b6d4",
  logoGlow: 14,
  logoSize: 44,
  iconMenu: "☰",
  iconHome: "🏠",
  iconProfile: "👤",
  navBtnHeight: 44,
  navBtnRadius: 999,
  navFontSize: 13.5,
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
};

let appConfigCache = {
  loadedFromDb: false,
  modules: { ...DEFAULT_MODULES_VISIBILITY },
  banner: { ...DEFAULT_GLOBAL_BANNER },
  ui_theme: { ...DEFAULT_UI_THEME }
};

function sanitizeColor(val, fallback) {
  const s = String(val || "").trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

function sanitizeNum(val, min, max, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function sanitizeUiTheme(raw = {}, base = DEFAULT_UI_THEME) {
  const cleanIcon = (v, fb) => String(v || "").replace(/[<>]/g, "").trim().slice(0, 8) || fb;
  return {
    brandName: String(raw.brandName ?? base.brandName).replace(/[<>]/g, "").trim().slice(0, 24) || "Ciav",
    hideIaLabel: raw.hideIaLabel !== undefined ? Boolean(raw.hideIaLabel) : base.hideIaLabel,
    defaultTheme: ["dark", "light"].includes(raw.defaultTheme) ? raw.defaultTheme : base.defaultTheme,
    logoColorStart: sanitizeColor(raw.logoColorStart, base.logoColorStart),
    logoColorEnd: sanitizeColor(raw.logoColorEnd, base.logoColorEnd),
    logoDotColor: sanitizeColor(raw.logoDotColor, base.logoDotColor),
    logoGlow: sanitizeNum(raw.logoGlow, 0, 30, base.logoGlow),
    logoSize: sanitizeNum(raw.logoSize, 30, 68, base.logoSize),
    iconMenu: cleanIcon(raw.iconMenu, base.iconMenu),
    iconHome: cleanIcon(raw.iconHome, base.iconHome),
    iconProfile: cleanIcon(raw.iconProfile, base.iconProfile),
    navBtnHeight: sanitizeNum(raw.navBtnHeight, 36, 56, base.navBtnHeight),
    navBtnRadius: sanitizeNum(raw.navBtnRadius, 8, 999, base.navBtnRadius),
    navFontSize: sanitizeNum(raw.navFontSize, 12, 16, base.navFontSize),
    navAccentColor: sanitizeColor(raw.navAccentColor, base.navAccentColor),
    navGlow: sanitizeNum(raw.navGlow, 0, 28, base.navGlow),
    bannerGradStart: sanitizeColor(raw.bannerGradStart, base.bannerGradStart),
    bannerGradEnd: sanitizeColor(raw.bannerGradEnd, base.bannerGradEnd),
    bannerBorderColor: sanitizeColor(raw.bannerBorderColor, base.bannerBorderColor),
    bannerRadius: sanitizeNum(raw.bannerRadius, 10, 32, base.bannerRadius),
    bannerGlow: sanitizeNum(raw.bannerGlow, 0, 30, base.bannerGlow),
    fontFamily: ["system", "sans", "rounded", "mono"].includes(raw.fontFamily) ? raw.fontFamily : base.fontFamily,
    bgColorDark: sanitizeColor(raw.bgColorDark, base.bgColorDark),
    bgGradEndDark: sanitizeColor(raw.bgGradEndDark, base.bgGradEndDark),
    cardBgDark: sanitizeColor(raw.cardBgDark, base.cardBgDark),
    cardOpacity: sanitizeNum(raw.cardOpacity, 60, 100, base.cardOpacity),
    cardBorderColor: sanitizeColor(raw.cardBorderColor, base.cardBorderColor),
    cardRadius: sanitizeNum(raw.cardRadius, 10, 28, base.cardRadius),
    cardGlow: sanitizeNum(raw.cardGlow, 0, 24, base.cardGlow),
    cardBlur: sanitizeNum(raw.cardBlur, 0, 20, base.cardBlur),
    accentColor: sanitizeColor(raw.accentColor, base.accentColor)
  };
}

function getEmergencyMode() {
  return emergencyMode;
}

function getMaintenanceMessage() {
  return maintenanceMessage;
}

function setEmergencyMode(mode, message) {
  const valid = ["normal", "all_blocked", "admin_only", "total_lock"];
  if (!valid.includes(mode)) return false;
  emergencyMode = mode;
  if (typeof message === "string") {
    const clean = message.replace(/[<>]/g, "").trim().slice(0, 300);
    maintenanceMessage = clean || "Stiamo effettuando un breve aggiornamento. Torniamo online tra poco!";
  }
  return true;
}

function getAppConfig() {
  return {
    modules: { ...appConfigCache.modules },
    banner: { ...appConfigCache.banner },
    ui_theme: { ...appConfigCache.ui_theme },
    maintenance: {
      mode: emergencyMode,
      message: maintenanceMessage
    }
  };
}

async function ensureAppConfigLoaded(DB_ATTIVO, supabaseRequest) {
  if (!DB_ATTIVO || appConfigCache.loadedFromDb) return getAppConfig();
  try {
    const rows = await supabaseRequest("app_settings?select=key,value&key=in.(modules_visibility,global_banner,ui_theme,maintenance_state)");
    for (const r of (rows || [])) {
      if (r.key === "modules_visibility" && r.value && typeof r.value === "object") {
        appConfigCache.modules = { ...DEFAULT_MODULES_VISIBILITY, ...r.value };
      }
      if (r.key === "global_banner" && r.value && typeof r.value === "object") {
        appConfigCache.banner = { ...DEFAULT_GLOBAL_BANNER, ...r.value };
      }
      if (r.key === "ui_theme" && r.value && typeof r.value === "object") {
        appConfigCache.ui_theme = sanitizeUiTheme(r.value, DEFAULT_UI_THEME);
      }
      if (r.key === "maintenance_state" && r.value && typeof r.value === "object") {
        setEmergencyMode(r.value.mode || "normal", r.value.message);
      }
    }
    appConfigCache.loadedFromDb = true;
  } catch (err) {
    console.warn("[AppConfig] Tabella app_settings non letta, uso defaults in memoria:", err.message);
  }
  return getAppConfig();
}

function sameSecret(aStr, bStr) {
  if (!aStr || !bStr) return false;
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// --- TOTP (GOOGLE AUTHENTICATOR, ZERO LIBRERIE ESTERNE) ---
function decodeBase32(str) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = String(str || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of clean) {
    const val = alphabet.indexOf(ch);
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function generaTotp(secretBase32, counter) {
  const key = decodeBase32(secretBase32);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, "0");
  return code;
}

function verificaTotp(secretBase32, codeInput) {
  const cleanCode = String(codeInput || "").replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleanCode)) return false;
  const step = Math.floor(Date.now() / 1000 / 30);
  for (let delta = -1; delta <= 1; delta++) {
    if (sameSecret(cleanCode, generaTotp(secretBase32, step + delta))) {
      return true;
    }
  }
  return false;
}

// --- TOKEN DI SESSIONE ADMIN (VALIDO 8 ORE) ---
function getAdminSessionSecret() {
  return String(process.env.ADMIN_KEY || "") + ":" + String(process.env.ADMIN_TOTP_SECRET || "ciavia-admin");
}

function creaAdminSessionToken(role) {
  const payload = Buffer.from(JSON.stringify({
    role,
    exp: Date.now() + 8 * 60 * 60 * 1000
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", getAdminSessionSecret()).update(payload).digest("base64url");
  return `adm_${payload}.${sig}`;
}

function verificaAdminSessionToken(token) {
  if (!token || !token.startsWith("adm_")) return null;
  const raw = token.slice(4);
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", getAdminSessionSecret()).update(payload).digest("base64url");
  if (!sameSecret(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.role || !data.exp || Date.now() > data.exp) return null;
    return { ok: true, role: data.role };
  } catch {
    return null;
  }
}

function verificaCredenzialiAdmin(req) {
  const adminKey = String(process.env.ADMIN_KEY || "").trim();
  const viewerKey = String(process.env.ADMIN_VIEWER_KEY || "").trim();
  const totpSecret = String(process.env.ADMIN_TOTP_SECRET || "").trim();

  if (!adminKey && !viewerKey) {
    return { ok: false, status: 503, errore: "ADMIN_KEY non configurata sul server." };
  }

  const provided = String(req.headers["x-admin-key"] || "").trim();
  if (!provided) {
    return { ok: false, status: 401, errore: "Chiave admin mancante." };
  }

  const sess = verificaAdminSessionToken(provided);
  if (sess) return sess;

  if (sameSecret(provided, viewerKey)) {
    return { ok: true, role: "viewer" };
  }

  if (sameSecret(provided, adminKey)) {
    if (totpSecret) {
      return { ok: false, status: 401, errore: "2FA attiva: accedi inserendo anche il codice Google Authenticator." };
    }
    return { ok: true, role: "admin" };
  }

  return { ok: false, status: 401, errore: "Chiave admin o sessione non valida." };
}

function daysAgoISO(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

async function handleAdminRoutes(req, res, urlPath, deps) {
  const {
    DB_ATTIVO,
    supabaseRequest,
    inviaEmailBrevo,
    inviaJson,
    leggiBodyJson,
    escapeHtml,
    moduleModelConfig = {},
    DEFAULT_MODULE_PROFILES = {},
    PROFILI_MODELLI = {}
  } = deps;

  // 0. LOGIN ADMIN CON 2FA + ANTI-BRUTE-FORCE
  if (req.method === "POST" && urlPath === "/admin/login") {
    const adminKey = String(process.env.ADMIN_KEY || "").trim();
    const viewerKey = String(process.env.ADMIN_VIEWER_KEY || "").trim();
    const totpSecret = String(process.env.ADMIN_TOTP_SECRET || "").trim();

    if (!adminKey && !viewerKey) {
      inviaJson(res, 503, { errore: "ADMIN_KEY non configurata sul server." });
      return true;
    }

    const ipKey = "adm:" + String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anon").split(",").pop().trim();
    const finestraMs = 10 * 60 * 1000;
    const ora = Date.now();
    const entry = adminLoginAttempts.get(ipKey);

    if (entry && ora - entry.primoTentativo > finestraMs) {
      adminLoginAttempts.delete(ipKey);
    }

    const curEntry = adminLoginAttempts.get(ipKey);
    if (curEntry && curEntry.tentativi >= 5) {
      const minRimasti = Math.ceil((finestraMs - (ora - curEntry.primoTentativo)) / 60000);
      inviaJson(res, 429, { errore: `Troppi tentativi falliti. Riprova tra circa ${minRimasti} minuti.` });
      return true;
    }

    const registraFallimentoAdmin = () => {
      const att = adminLoginAttempts.get(ipKey);
      if (!att || ora - att.primoTentativo > finestraMs) {
        adminLoginAttempts.set(ipKey, { tentativi: 1, primoTentativo: ora });
      } else {
        att.tentativi += 1;
      }
    };

    const body = await leggiBodyJson(req);
    const providedKey = String(body.key || req.headers["x-admin-key"] || "").trim();
    const totpCode = String(body.totpCode || "").trim();

    if (sameSecret(providedKey, viewerKey)) {
      adminLoginAttempts.delete(ipKey);
      inviaJson(res, 200, {
        ok: true,
        role: "viewer",
        canWrite: false,
        sessionToken: creaAdminSessionToken("viewer"),
        emergencyMode,
        db: DB_ATTIVO
      });
      return true;
    }

    if (!sameSecret(providedKey, adminKey)) {
      registraFallimentoAdmin();
      inviaJson(res, 401, { errore: "Chiave admin non valida." });
      return true;
    }

    if (totpSecret && !verificaTotp(totpSecret, totpCode)) {
      registraFallimentoAdmin();
      inviaJson(res, 401, { errore: "Codice Google Authenticator mancante o non valido." });
      return true;
    }

    adminLoginAttempts.delete(ipKey);
    inviaJson(res, 200, {
      ok: true,
      role: "admin",
      canWrite: true,
      sessionToken: creaAdminSessionToken("admin"),
      emergencyMode,
      db: DB_ATTIVO
    });
    return true;
  }

  const auth = verificaCredenzialiAdmin(req);
  if (!auth.ok) {
    inviaJson(res, auth.status, { errore: auth.errore });
    return true;
  }

  const isViewer = auth.role === "viewer";

  // 1. PING
  if (req.method === "GET" && urlPath === "/admin/ping") {
    inviaJson(res, 200, {
      ok: true,
      role: auth.role,
      canWrite: !isViewer,
      emergencyMode,
      maintenanceMessage,
      db: DB_ATTIVO,
      timestamp: new Date().toISOString()
    });
    return true;
  }

  // 1-BIS. CONTROLLO ON-DEMAND COLLEGATI
  if (req.method === "GET" && urlPath === "/admin/active-check") {
    if (!DB_ATTIVO) {
      inviaJson(res, 503, { errore: "Database Supabase non attivo." });
      return true;
    }

    const [utentiRows, telemetriaRows, giornaliereRows] = await Promise.all([
      supabaseRequest("utenti?select=id,email,nickname,ruolo,ultimo_accesso,bannato,is_tester&order=ultimo_accesso.desc.nullslast&limit=200"),
      supabaseRequest("telemetria_eventi?select=utente_id,ruolo,sessione_hash,modulo,tipo_evento,dispositivo,id&order=id.desc&limit=400"),
      supabaseRequest(`ricerche_giornaliere?data_giorno=eq.${encodeURIComponent(daysAgoISO(0))}&select=identificativo,conteggio,data_giorno&limit=300`)
    ]);

    const ultimiEventiUtente = new Map();
    const ospitiMap = new Map();

    for (const ev of (telemetriaRows || [])) {
      if (ev.utente_id && !ultimiEventiUtente.has(String(ev.utente_id))) {
        ultimiEventiUtente.set(String(ev.utente_id), {
          modulo: ev.modulo || "-",
          tipo_evento: ev.tipo_evento || "-",
          dispositivo: ev.dispositivo || "-"
        });
      }
      if (ev.ruolo === "ospite") {
        const key = ev.sessione_hash ? `sess:${ev.sessione_hash}` : `ev:${ev.id}`;
        if (!ospitiMap.has(key)) {
          ospitiMap.set(key, {
            id: key,
            sessione_hash: ev.sessione_hash || "-",
            ultimo_modulo: ev.modulo || "-",
            ultimo_evento: ev.tipo_evento || "-",
            dispositivo: ev.dispositivo || "-",
            origine: "telemetria"
          });
        }
      }
    }

    for (const g of (giornaliereRows || [])) {
      const ident = String(g.identificativo || "");
      if (ident.startsWith("guest:")) {
        const key = `guest:${ident}`;
        if (!ospitiMap.has(key)) {
          ospitiMap.set(key, {
            id: key,
            sessione_hash: ident.slice(0, 24),
            ultimo_modulo: "ricerca_ia",
            ultimo_evento: `richieste_oggi:${Number(g.conteggio || 0)}`,
            dispositivo: "-",
            origine: "ricerche_giornaliere"
          });
        }
      }
    }

    const registrati = (utentiRows || []).map(u => {
      const evInfo = ultimiEventiUtente.get(String(u.id)) || {};
      return {
        id: u.id,
        nickname: u.nickname || "Utente",
        email: u.email || "",
        ruolo: u.ruolo || "registrato",
        is_tester: Boolean(u.is_tester),
        bannato: Boolean(u.bannato),
        ultimo_accesso: u.ultimo_accesso || null,
        ultimo_modulo: evInfo.modulo || "-",
        dispositivo: evInfo.dispositivo || "-"
      };
    });

    const ospiti = Array.from(ospitiMap.values());
    inviaJson(res, 200, {
      ok: true,
      checkedAt: new Date().toISOString(),
      counts: { registrati: registrati.length, ospiti: ospiti.length, totale: registrati.length + ospiti.length },
      registrati,
      ospiti
    });
    return true;
  }

  // 2. STATO EMERGENZA & MANUTENZIONE (PERSISTENTE SU SUPABASE)
  if (req.method === "POST" && urlPath === "/admin/emergency") {
    if (isViewer) {
      inviaJson(res, 403, { errore: "Accesso in sola lettura." });
      return true;
    }
    const { mode, message } = await leggiBodyJson(req);
    const modeClean = String(mode || "").trim();
    if (!setEmergencyMode(modeClean, message)) {
      inviaJson(res, 400, { errore: "Modalità emergenza non valida." });
      return true;
    }

    let dbSaved = false;
    if (DB_ATTIVO) {
      try {
        await supabaseRequest("app_settings", {
          method: "POST",
          prefer: "resolution=merge-duplicates",
          body: {
            key: "maintenance_state",
            value: { mode: emergencyMode, message: maintenanceMessage },
            updated_at: new Date().toISOString()
          }
        });
        dbSaved = true;
      } catch (err) {
        console.warn("[Maintenance] Errore salvataggio su DB:", err.message);
      }
    }

    inviaJson(res, 200, { ok: true, dbSaved, emergencyMode, maintenanceMessage });
    return true;
  }

  // 2-BIS. CONFIGURAZIONE APP: VISIBILITÀ MODULI + BANNER GLOBALE + ASPETTO UI
  if (req.method === "GET" && urlPath === "/admin/app-config") {
    const cfg = await ensureAppConfigLoaded(DB_ATTIVO, supabaseRequest);
    inviaJson(res, 200, { ok: true, canWrite: !isViewer, defaults_ui: DEFAULT_UI_THEME, ...cfg });
    return true;
  }

  if (req.method === "POST" && urlPath === "/admin/app-config") {
    if (isViewer) {
      inviaJson(res, 403, { errore: "Accesso in sola lettura." });
      return true;
    }
    await ensureAppConfigLoaded(DB_ATTIVO, supabaseRequest);
    const body = await leggiBodyJson(req);
    let dbSaved = false;
    let dbWarning = "";

    if (body.modules && typeof body.modules === "object") {
      const validStates = ["attivo", "anteprima", "nascosto"];
      const macroKeys = new Set(["viaggi", "concorsi", "pc_giochi", "testi", "ogni_giorno"]);
      const nextMods = { ...DEFAULT_MODULES_VISIBILITY };
      for (const k of ALLOWED_MODULE_KEYS) {
        if (validStates.includes(body.modules[k])) {
          nextMods[k] = body.modules[k];
        } else if (!macroKeys.has(k)) {
          delete nextMods[k];
        }
      }
      appConfigCache.modules = nextMods;

      if (DB_ATTIVO) {
        try {
          await supabaseRequest("app_settings", {
            method: "POST",
            prefer: "resolution=merge-duplicates",
            body: { key: "modules_visibility", value: nextMods, updated_at: new Date().toISOString() }
          });
          dbSaved = true;
        } catch (err) {
          dbWarning = err.message || "Errore salvataggio modules_visibility";
        }
      }
    }

    if (body.banner && typeof body.banner === "object") {
      const b = body.banner;
      const nextBanner = {
        active: Boolean(b.active),
        text: String(b.text || "").trim().slice(0, 800),
        link: String(b.link || "").trim().slice(0, 200),
        link_label: String(b.link_label || "").trim().slice(0, 60),
        type: ["info", "warn", "ok"].includes(b.type) ? b.type : "info",
        target: ["tutti", "registrati", "ospiti"].includes(b.target) ? b.target : "tutti",
        ack_required: Boolean(b.ack_required),
        updated_at: new Date().toISOString()
      };
      if (!nextBanner.text) nextBanner.active = false;
      appConfigCache.banner = nextBanner;

      if (DB_ATTIVO) {
        try {
          await supabaseRequest("app_settings", {
            method: "POST",
            prefer: "resolution=merge-duplicates",
            body: { key: "global_banner", value: nextBanner, updated_at: new Date().toISOString() }
          });
          dbSaved = true;
        } catch (err) {
          dbWarning = err.message || "Errore salvataggio global_banner";
        }
      }
    }

    if (body.ui_theme && typeof body.ui_theme === "object") {
      const nextUi = sanitizeUiTheme(body.ui_theme, appConfigCache.ui_theme);
      appConfigCache.ui_theme = nextUi;

      if (DB_ATTIVO) {
        try {
          await supabaseRequest("app_settings", {
            method: "POST",
            prefer: "resolution=merge-duplicates",
            body: { key: "ui_theme", value: nextUi, updated_at: new Date().toISOString() }
          });
          dbSaved = true;
        } catch (err) {
          dbWarning = err.message || "Errore salvataggio ui_theme";
        }
      }
    }

    inviaJson(res, 200, { ok: true, dbSaved, dbWarning, ...getAppConfig() });
    return true;
  }

  if (!DB_ATTIVO) {
    inviaJson(res, 503, { errore: "Database Supabase non attivo." });
    return true;
  }

  // 3. OVERVIEW
  if (req.method === "GET" && urlPath === "/admin/overview") {
    const da30Giorni = daysAgoISO(30);
    const [utenti, giornaliere, telemetria] = await Promise.all([
      supabaseRequest("utenti?select=id,email,nickname,ruolo,regione,bannato,is_tester,ultimo_accesso,ricerche_totali,token_input_totali,token_output_totali,costo_stimato_usd,admin_message,preview_modules&order=id.desc&limit=500"),
      supabaseRequest(`ricerche_giornaliere?data_giorno=gte.${da30Giorni}&select=identificativo,data_giorno,conteggio,token_input,token_output,costo_stimato_usd&order=data_giorno.asc&limit=3000`),
      supabaseRequest("telemetria_eventi?select=id,utente_id,ruolo,sessione_hash,tipo_evento,modulo,dettaglio,dispositivo,tema,esito_ok,durata_ms&order=id.desc&limit=1500")
    ]);

    inviaJson(res, 200, {
      ok: true,
      role: auth.role,
      emergencyMode,
      utenti: utenti || [],
      ricerche_giornaliere: giornaliere || [],
      telemetria: telemetria || []
    });
    return true;
  }

  // 4. AGGIORNA UTENTE
  if (req.method === "POST" && urlPath === "/admin/users/update") {
    if (isViewer) {
      inviaJson(res, 403, { errore: "Accesso in sola lettura." });
      return true;
    }

    const body = await leggiBodyJson(req);
    const userId = String(body.id || "").trim();
    if (!userId) {
      inviaJson(res, 400, { errore: "ID utente mancante." });
      return true;
    }

    const patch = {};
    if (typeof body.is_tester === "boolean") patch.is_tester = body.is_tester;
    if (typeof body.bannato === "boolean") patch.bannato = body.bannato;
    if (["registrato", "supporter", "developer"].includes(body.ruolo)) patch.ruolo = body.ruolo;
    if (typeof body.supporter_gift_notice === "boolean") patch.supporter_gift_notice = body.supporter_gift_notice;
    if (body.admin_message !== undefined) {
      patch.admin_message = body.admin_message && typeof body.admin_message === "object"
        ? {
            text: String(body.admin_message.text || "").trim().slice(0, 1000),
            link: String(body.admin_message.link || "").trim().slice(0, 200),
            link_label: String(body.admin_message.link_label || "").trim().slice(0, 60),
            ack_required: body.admin_message.ack_required !== false,
            sent_at: new Date().toISOString()
          }
        : null;
    }
    if (Array.isArray(body.preview_modules)) {
      patch.preview_modules = body.preview_modules
        .map(m => String(m || "").trim().toLowerCase())
        .filter(Boolean);
    }
    if (!Object.keys(patch).length) {
      inviaJson(res, 400, { errore: "Nessun campo valido da aggiornare." });
      return true;
    }

    await supabaseRequest(`utenti?id=eq.${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: patch
    });

    inviaJson(res, 200, { ok: true, id: userId, updated: patch });
    return true;
  }

  // 5. SEGNALAZIONI & FEEDBACK TESTER
  if (req.method === "GET" && urlPath === "/admin/support") {
    const [segnalazioni, feedback] = await Promise.all([
      supabaseRequest("segnalazioni?select=*&order=id.desc&limit=200"),
      supabaseRequest("feedback_tester?select=*&order=id.desc&limit=200")
    ]);
    inviaJson(res, 200, { ok: true, role: auth.role, segnalazioni: segnalazioni || [], feedback_tester: feedback || [] });
    return true;
  }

  // 6. CAMBIA STATO SEGNALAZIONE O REPORT TESTER
  if (req.method === "POST" && urlPath === "/admin/support/status") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { id, stato, sourceType } = await leggiBodyJson(req);
    const statoClean = stato === "chiusa" ? "chiusa" : (stato === "aperta" ? "aperta" : "");
    const table = sourceType === "feedback_tester" ? "feedback_tester" : "segnalazioni";
    if (!id || !statoClean) {
      inviaJson(res, 400, { errore: "Specifica id valido e stato ('aperta' o 'chiusa')." });
      return true;
    }
    await supabaseRequest(`${table}?id=eq.${encodeURIComponent(String(id))}`, { method: "PATCH", body: { stato: statoClean } });
    inviaJson(res, 200, { ok: true, id, stato: statoClean, table });
    return true;
  }

  // 7. RISPOSTA DIRETTA VIA BREVO + BANNER IN-APP
  if (req.method === "POST" && urlPath === "/admin/support/reply") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { id, sourceType, userId, toEmail, toName, subject, message, closeTicket = true, sendBanner = true } = await leggiBodyJson(req);
    const emailClean = String(toEmail || "").trim().toLowerCase();
    const oggClean = String(subject || "").trim().slice(0, 150);
    const msgClean = String(message || "").trim().slice(0, 4000);
    const table = sourceType === "feedback_tester" ? "feedback_tester" : "segnalazioni";
    const nowIso = new Date().toISOString();
    const mailMittente = String(process.env.MAIL_FROM || "").trim();

    if (!emailClean.includes("@") || !oggClean || msgClean.length < 3) {
      inviaJson(res, 400, { errore: "Compila email destinatario, oggetto e testo della risposta." });
      return true;
    }

    await inviaEmailBrevo({
      toEmail: emailClean,
      toName: String(toName || emailClean).trim(),
      subject: oggClean,
      htmlContent: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#182032;line-height:1.6;">
          <h2 style="margin:0 0 12px;color:#3b5bfd;">Risposta Supporto Ciav</h2>
          <div style="white-space:pre-wrap;font-size:14.5px;background:#f8fafc;border:1px solid #e5e9f2;border-radius:10px;padding:14px;">${escapeHtml(msgClean)}</div>
          <p style="margin-top:16px;font-size:12.5px;color:#5f6c84;">Grazie per averci scritto! — Team Ciav</p>
        </div>
      `,
      throwOnError: true
    });

    if (id) {
      const patchRow = { risposto_il: nowIso };
      if (closeTicket) patchRow.stato = "chiusa";
      await supabaseRequest(`${table}?id=eq.${encodeURIComponent(String(id))}`, { method: "PATCH", body: patchRow }).catch(() => {});
    }

    let bannerSent = false;
    if (sendBanner) {
      const userFilter = userId ? `id=eq.${encodeURIComponent(String(userId))}` : `email=eq.${encodeURIComponent(emailClean)}`;
      const tipoLabel = table === "feedback_tester" ? "al tuo report Beta Tester" : "alla tua segnalazione";
      const daIndirizzo = mailMittente ? ` dall'indirizzo ${mailMittente}` : "";
      const bannerText = `Abbiamo risposto ${tipoLabel} via email${daIndirizzo}. Controlla la tua casella di posta (anche Spam/Promozioni).`;
      try {
        await supabaseRequest(`utenti?${userFilter}`, {
          method: "PATCH",
          body: { admin_message: { text: bannerText, link: "", link_label: "", ack_required: true, sent_at: nowIso } }
        });
        bannerSent = true;
      } catch {}
    }

    inviaJson(res, 200, { ok: true, closed: Boolean(closeTicket && id), risposto_il: nowIso, bannerSent });
    return true;
  }

  // 8. RICHIESTE SUPPORTER
  if (req.method === "GET" && urlPath === "/admin/supporter-requests") {
    const requests = await supabaseRequest("supporter_requests?select=*&order=created_at.desc&limit=100");
    inviaJson(res, 200, { ok: true, role: auth.role, requests: requests || [] });
    return true;
  }

  // 9. RISOLVI RICHIESTA SUPPORTER
  if (req.method === "POST" && urlPath === "/admin/supporter-requests/resolve") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { id, action, noteAdmin } = await leggiBodyJson(req);
    const reqId = String(id || "").trim();
    const act = String(action || "").trim().toLowerCase();
    const noteClean = String(noteAdmin || "").trim().slice(0, 400) || null;
    if (!reqId || !["approva", "rifiuta"].includes(act)) {
      inviaJson(res, 400, { errore: "Specifica id valido e action ('approva' o 'rifiuta')." });
      return true;
    }

    const rows = await supabaseRequest(`supporter_requests?id=eq.${encodeURIComponent(reqId)}&select=*`);
    const item = rows?.[0];
    if (!item) { inviaJson(res, 404, { errore: "Richiesta non trovata." }); return true; }

    const nuovoStato = act === "approva" ? "approvata" : "rifiutata";
    await supabaseRequest(`supporter_requests?id=eq.${encodeURIComponent(reqId)}`, {
      method: "PATCH",
      body: { stato: nuovoStato, note_admin: noteClean, resolved_at: new Date().toISOString() }
    });

    if (act === "approva") {
      const userFilter = item.user_id ? `id=eq.${encodeURIComponent(String(item.user_id))}` : `email=eq.${encodeURIComponent(String(item.email))}`;
      await supabaseRequest(`utenti?${userFilter}`, { method: "PATCH", body: { ruolo: "supporter" } });
      await inviaEmailBrevo({
        toEmail: item.email,
        toName: item.nickname || item.email,
        subject: "⭐ Piano Supporter attivato su Ciav!",
        htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;padding:20px;color:#182032;line-height:1.6;">
            <h2 style="margin:0 0 12px;color:#d97706;">Grazie mille ${escapeHtml(item.nickname || "")}! ⭐</h2>
            <p>Abbiamo verificato la tua donazione (${escapeHtml(item.importo)}) e attivato il <strong>Piano Supporter</strong> sul tuo account <strong>Ciav</strong>.</p>
            <p>Da subito hai a disposizione <strong>30 token al giorno + 10 utilizzi Pro</strong>.</p>
            <p style="font-size:13px;color:#5f6c84;">Grazie per sostenere il progetto! — Team Ciav</p>
          </div>
        `
      });
    }

    inviaJson(res, 200, { ok: true, id: item.id, stato: nuovoStato, promoted: act === "approva" });
    return true;
  }

  // 10. DIAGNOSTICA & CACHE
  if (req.method === "GET" && urlPath === "/admin/diagnostica") {
    const giornoFiltro = String((req.url || "").split("?")[1] || "")
      .split("&").map(p => p.split("=")).find(([k]) => k === "giorno")?.[1] || "";
    const giornoClean = decodeURIComponent(giornoFiltro).trim().slice(0, 10);

    const logQuery = giornoClean
      ? `log_modelli_ia?select=*&data_giorno=eq.${encodeURIComponent(giornoClean)}&order=id.desc&limit=1000`
      : `log_modelli_ia?select=*&order=id.desc&limit=1000`;
    const cacheQuery = giornoClean
      ? `cache_ricerche_ia?select=chiave,modulo,data_giorno,query_testo,modello_usato,utente_label,hits,created_at,expires_at&data_giorno=eq.${encodeURIComponent(giornoClean)}&order=created_at.desc&limit=300`
      : `cache_ricerche_ia?select=chiave,modulo,data_giorno,query_testo,modello_usato,utente_label,hits,created_at,expires_at&order=created_at.desc&limit=300`;

    const [logs, cacheRows, allDaysRows] = await Promise.all([
      supabaseRequest(logQuery).catch(() => []),
      supabaseRequest(cacheQuery).catch(() => []),
      supabaseRequest("cache_ricerche_ia?select=data_giorno&order=data_giorno.desc&limit=200").catch(() => [])
    ]);

    const giorniDisponibili = [...new Set([
      ...(allDaysRows || []).map(r => r.data_giorno),
      ...(logs || []).map(r => r.data_giorno),
      daysAgoISO(0)
    ].filter(Boolean))].sort((a, b) => String(b).localeCompare(String(a)));

    inviaJson(res, 200, { ok: true, role: auth.role, canWrite: !isViewer, giorno: giornoClean || "tutti", giorniDisponibili, logs: logs || [], cacheItems: cacheRows || [] });
    return true;
  }

  if (req.method === "POST" && urlPath === "/admin/cache/clear-day") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { giorno, modulo } = await leggiBodyJson(req);
    const giornoClean = String(giorno || "").trim().slice(0, 10);
    const moduloClean = String(modulo || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!giornoClean) { inviaJson(res, 400, { errore: "Specifica una data (YYYY-MM-DD)." }); return true; }
    let filter = `data_giorno=eq.${encodeURIComponent(giornoClean)}`;
    if (moduloClean && moduloClean !== "tutti") filter += `&modulo=eq.${encodeURIComponent(moduloClean)}`;
    await supabaseRequest(`cache_ricerche_ia?${filter}`, { method: "DELETE" });
    inviaJson(res, 200, { ok: true, giorno: giornoClean, modulo: moduloClean || "tutti" });
    return true;
  }

  if (req.method === "POST" && urlPath === "/admin/cache/clear-all") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    await supabaseRequest("cache_ricerche_ia?chiave=neq.__NONE__", { method: "DELETE" });
    inviaJson(res, 200, { ok: true, clearedAll: true });
    return true;
  }

  if (req.method === "POST" && urlPath === "/admin/cache/delete-item") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { chiave } = await leggiBodyJson(req);
    const chiaveClean = String(chiave || "").trim();
    if (!chiaveClean) { inviaJson(res, 400, { errore: "Chiave cache mancante." }); return true; }
    await supabaseRequest(`cache_ricerche_ia?chiave=eq.${encodeURIComponent(chiaveClean)}`, { method: "DELETE" });
    inviaJson(res, 200, { ok: true, chiave: chiaveClean });
    return true;
  }

  // 11. MODELLI IA
  if (req.method === "GET" && urlPath === "/admin/models-config") {
    inviaJson(res, 200, { ok: true, role: auth.role, canWrite: !isViewer, config: moduleModelConfig, defaults: DEFAULT_MODULE_PROFILES, profili: PROFILI_MODELLI });
    return true;
  }

  if (req.method === "POST" && urlPath === "/admin/models-config") {
    if (isViewer) { inviaJson(res, 403, { errore: "Accesso in sola lettura." }); return true; }
    const { modulo, profilo } = await leggiBodyJson(req);
    const modClean = String(modulo || "").trim();
    const profClean = String(profilo || "").trim();
    if (!DEFAULT_MODULE_PROFILES[modClean]) { inviaJson(res, 400, { errore: "Modulo non valido." }); return true; }
    if (!PROFILI_MODELLI[profClean]) { inviaJson(res, 400, { errore: "Profilo modello non valido." }); return true; }

    moduleModelConfig[modClean] = profClean;
    let dbSaved = false;
    let dbWarning = "";
    if (DB_ATTIVO) {
      try {
        await supabaseRequest("config_modelli_ia", {
          method: "POST",
          prefer: "resolution=merge-duplicates",
          body: { modulo: modClean, profilo: profClean, updated_at: new Date().toISOString() }
        });
        dbSaved = true;
      } catch (dbErr) {
        dbWarning = dbErr.message || "Errore salvataggio su DB";
      }
    }
    inviaJson(res, 200, { ok: true, dbSaved, dbWarning, modulo: modClean, profilo: profClean, config: moduleModelConfig });
    return true;
  }

  return false;
}

module.exports = handleAdminRoutes;
module.exports.getEmergencyMode = getEmergencyMode;
module.exports.setEmergencyMode = setEmergencyMode;
module.exports.verificaCredenzialiAdmin = verificaCredenzialiAdmin;
module.exports.getAppConfig = getAppConfig;
module.exports.ensureAppConfigLoaded = ensureAppConfigLoaded;
module.exports.DEFAULT_UI_THEME = DEFAULT_UI_THEME;