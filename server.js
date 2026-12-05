const http = require("http");
const crypto = require("crypto");

const PORTA = Number(process.env.PORT) || 8787;
const CHIAVE_GEMINI = process.env.GEMINI_API_KEY;
const MODELLO = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || "";
const AUTH_SECRET = process.env.AUTH_SECRET || SUPABASE_KEY || "creabuild-local-secret";
const CODICI_SUPPORTER = (process.env.SUPPORTER_CODES || "SUPPORTER30,CREABUILD-VIP")
  .split(",")
  .map(c => c.trim().toUpperCase())
  .filter(Boolean);

// Listino stimato USD per 1 milione di token (modificabile da Render se cambia il modello)
const COST_INPUT_PER_1M = Number(process.env.COST_INPUT_PER_1M || 0.10);
const COST_OUTPUT_PER_1M = Number(process.env.COST_OUTPUT_PER_1M || 0.40);

if (!CHIAVE_GEMINI) {
  console.error("ERRORE: variabile GEMINI_API_KEY non trovata.");
  process.exit(1);
}

const DB_ATTIVO = Boolean(SUPABASE_URL && SUPABASE_KEY);
if (!DB_ATTIVO) {
  console.warn("AVVISO: SUPABASE_URL o SUPABASE_SERVICE_KEY mancanti. Database disattivato.");
}

// --- ISTRUZIONI GEMINI ---
const ISTRUZIONI_CATALOGO = `Sei un assistente specializzato in videogiochi e simulatori PC.
Non usare ricerca web in questa fase: usa la tua conoscenza generale per stimare un prezzo previsto in Euro.
Rispondi ESCLUSIVAMENTE con un JSON valido (senza markdown, senza \`\`\`json) con questa struttura esatta:
{
  "titolo_ricerca": "Titolo sintetico della ricerca",
  "giochi": [
    {
      "titolo": "Nome del gioco",
      "genere": "Es. Simulatore / Gestionale",
      "piattaforma": "Es. Steam",
      "data_uscita": "Anno o data indicativa (es. 2023 o TBA)",
      "prezzo_previsto_numero": 19.99,
      "prezzo_previsto_testo": "~19,99 €",
      "demo_gratuita": false,
      "nota_prezzo": "Stima base / spesso in sconto",
      "voto_grafica": 4,
      "voto_community": 4,
      "descrizione": "Breve descrizione di stile grafico e meccaniche gestionali (max 22 parole)"
    }
  ]
}
Restituisci da 6 a 8 titoli pertinenti. I voti devono essere numeri interi da 1 a 5.`;

const ISTRUZIONI_PREZZO = `Trova prezzo EUR e demo per il gioco sulla piattaforma indicata. Rispondi SOLO JSON:
{"prezzo_numero":14.99,"prezzo_testo":"~14,99 €","demo_gratuita":false,"nota_prezzo":"breve nota"}`;

const ISTRUZIONI_BUILD = `Sei un assistente esperto di configurazioni PC gaming e workstation.
Non usare ricerca web in questa fase: usa la tua conoscenza generale per stimare prezzi previsti in Euro e compatibilità.
Rispondi ESCLUSIVAMENTE con un JSON valido (senza markdown, senza \`\`\`json) con questa struttura esatta:
{
  "titolo_build": "Titolo sintetico della build",
  "compatibilita": "Breve nota su piattaforma, RAM e wattaggio alimentatore consigliato",
  "componenti": [
    {
      "categoria": "CPU",
      "modello": "Nome esatto del componente",
      "specifiche": "Dettagli chiave (es. 6 core / 12 thread, AM5)",
      "prezzo_numero": 189.99,
      "prezzo_testo": "~189,99 €",
      "motivo": "Spiegazione sintetica in 1 riga"
    }
  ]
}
Includi sempre questi componenti in ordine: CPU, Scheda Madre, RAM, Scheda Video, SSD, Alimentatore, Case, Dissipatore.`;

// --- UTILITY SICUREZZA E TOKEN ---
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(hash, "hex");
  return candidate.length === original.length && crypto.timingSafeEqual(candidate, original);
}

function creaToken(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    email: user.email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30 // 30 giorni
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verificaToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.id || (data.exp && Date.now() > data.exp)) return null;
    return data;
  } catch {
    return null;
  }
}

function oggiISO() {
  return new Date().toISOString().slice(0, 10);
}

function limitePerRuolo(ruolo) {
  if (ruolo === "supporter") return 30;
  if (ruolo === "registrato") return 10;
  return 3;
}

function calcolaCostoUsd(inputTokens, outputTokens) {
  const costo = ((inputTokens || 0) / 1_000_000) * COST_INPUT_PER_1M
              + ((outputTokens || 0) / 1_000_000) * COST_OUTPUT_PER_1M;
  return Number(costo.toFixed(6));
}

function pulisciUtentePubblico(u) {
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    nickname: u.nickname,
    ruolo: u.ruolo,
    regione: u.regione || "Non indicata",
    ultimo_accesso: u.ultimo_accesso || null
  };
}

// --- HELPER SUPABASE (REST API NATIVA) ---
async function supabaseRequest(path, { method = "GET", body = null, prefer = "" } = {}) {
  if (!DB_ATTIVO) {
    const err = new Error("Database non configurato sul server.");
    err.status = 503;
    throw err;
  }
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json"
  };
  if (prefer) headers.Prefer = prefer;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(json?.message || json?.details || "Errore database");
    err.status = res.status;
    throw err;
  }
  return json;
}

async function getUtenteById(id, includePassword = false) {
  const cols = includePassword
    ? "id,email,nickname,password_hash,ruolo,regione,bannato,ultimo_accesso,ricerche_totali,token_input_totali,token_output_totali,costo_stimato_usd"
    : "id,email,nickname,ruolo,regione,bannato,ultimo_accesso,ricerche_totali,token_input_totali,token_output_totali,costo_stimato_usd";
  const rows = await supabaseRequest(`utenti?id=eq.${encodeURIComponent(id)}&select=${cols}`);
  return rows?.[0] || null;
}

async function getUtenteByEmail(email) {
  const cols = "id,email,nickname,password_hash,ruolo,regione,bannato,ultimo_accesso,ricerche_totali,token_input_totali,token_output_totali,costo_stimato_usd";
  const rows = await supabaseRequest(`utenti?email=eq.${encodeURIComponent(email)}&select=${cols}`);
  return rows?.[0] || null;
}

async function aggiornaUltimoAccesso(userId) {
  if (!DB_ATTIVO || !userId) return;
  try {
    await supabaseRequest(`utenti?id=eq.${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: { ultimo_accesso: new Date().toISOString() }
    });
  } catch {}
}

async function getQuotaStato(identificativo, ruolo) {
  const limit = limitePerRuolo(ruolo);
  if (!DB_ATTIVO) {
    return { limit, used: 0, remaining: limit, role: ruolo, date: oggiISO(), token_input: 0, token_output: 0, costo_stimato_usd: 0 };
  }
  const data = oggiISO();
  const rows = await supabaseRequest(
    `ricerche_giornaliere?identificativo=eq.${encodeURIComponent(identificativo)}&data_giorno=eq.${data}&select=conteggio,token_input,token_output,costo_stimato_usd`
  );
  const row = rows?.[0] || {};
  const used = Number(row.conteggio || 0);
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    role: ruolo,
    date: data,
    token_input: Number(row.token_input || 0),
    token_output: Number(row.token_output || 0),
    costo_stimato_usd: Number(row.costo_stimato_usd || 0)
  };
}

async function registraUtilizzo(identificativo, ruolo, userObj, usage) {
  const stato = await getQuotaStato(identificativo, ruolo);
  if (!DB_ATTIVO) return stato;

  const inTok = Number(usage?.inputTokens || 0);
  const outTok = Number(usage?.outputTokens || 0);
  const cost = Number(usage?.costUsd || 0);

  const nuovoConteggio = stato.used + 1;
  const nuovoIn = stato.token_input + inTok;
  const nuovoOut = stato.token_output + outTok;
  const nuovoCosto = Number((stato.costo_stimato_usd + cost).toFixed(6));

  await supabaseRequest("ricerche_giornaliere", {
    method: "POST",
    prefer: "resolution=merge-duplicates",
    body: {
      identificativo,
      data_giorno: stato.date,
      conteggio: nuovoConteggio,
      token_input: nuovoIn,
      token_output: nuovoOut,
      costo_stimato_usd: nuovoCosto
    }
  });

  if (userObj && userObj.id) {
    await supabaseRequest(`utenti?id=eq.${encodeURIComponent(userObj.id)}`, {
      method: "PATCH",
      body: {
        ultimo_accesso: new Date().toISOString(),
        ricerche_totali: Number(userObj.ricerche_totali || 0) + 1,
        token_input_totali: Number(userObj.token_input_totali || 0) + inTok,
        token_output_totali: Number(userObj.token_output_totali || 0) + outTok,
        costo_stimato_usd: Number((Number(userObj.costo_stimato_usd || 0) + cost).toFixed(6))
      }
    });
  }

  return {
    limit: stato.limit,
    used: nuovoConteggio,
    remaining: Math.max(0, stato.limit - nuovoConteggio),
    role: ruolo,
    date: stato.date
  };
}

async function risolviIdentita(req) {
  const tokenData = verificaToken(req.headers.authorization);
  if (tokenData && DB_ATTIVO) {
    const user = await getUtenteById(tokenData.id);
    if (user) {
      if (user.bannato) {
        const err = new Error("Questo account è stato sospeso. Contatta l'assistenza se ritieni ci sia un errore.");
        err.status = 403;
        err.isUserMessage = true;
        throw err;
      }
      return { identificativo: `user:${user.id}`, ruolo: user.ruolo, user };
    }
  }
  const guestHeader = String(req.headers["x-guest-id"] || "").trim().slice(0, 64);
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "anon").split(",")[0].trim();
  const guestId = guestHeader || `ip:${ip}`;
  return { identificativo: `guest:${guestId}`, ruolo: "ospite", user: null };
}

// --- CHIAMATA GEMINI CON PULIZIA JSON, RETRY E CONTEGGIO TOKEN ---
function parseJsonSicuro(testoGrezzo) {
  let testo = (testoGrezzo || "{}")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const inizio = testo.indexOf("{");
  const fine = testo.lastIndexOf("}");
  if (inizio !== -1 && fine !== -1 && fine > inizio) {
    testo = testo.slice(inizio, fine + 1);
  }
  testo = testo.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(testo);
}

async function chiamaGemini({ systemText, userText, useSearch = false, tentativi = 2 }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODELLO}:generateContent?key=${encodeURIComponent(CHIAVE_GEMINI)}`;
  const payload = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents: [{ parts: [{ text: userText }] }]
  };

  if (useSearch) {
    payload.tools = [{ google_search: {} }];
  } else {
    payload.generationConfig = { responseMimeType: "application/json" };
  }

  let ultimoErrore = null;
  let totIn = 0;
  let totOut = 0;

  for (let i = 1; i <= tentativi; i++) {
    const rispostaGoogle = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const dati = await rispostaGoogle.json();
    if (!rispostaGoogle.ok) {
      const err = new Error(dati?.error?.message || "Errore API Gemini");
      err.status = rispostaGoogle.status;
      throw err;
    }

    const meta = dati.usageMetadata || {};
    totIn += Number(meta.promptTokenCount || 0);
    totOut += Number(meta.candidatesTokenCount || 0);

    const testo = dati.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "{}";
    try {
      const parsed = parseJsonSicuro(testo);
      return {
        data: parsed,
        usage: {
          inputTokens: totIn,
          outputTokens: totOut,
          costUsd: calcolaCostoUsd(totIn, totOut)
        }
      };
    } catch (parseErr) {
      ultimoErrore = parseErr;
      console.warn(`Tentativo ${i}/${tentativi}: JSON non valido, riprovo automaticamente...`);
    }
  }
  throw ultimoErrore || new Error("Risposta IA non valida");
}

// --- HELPER RISPOSTE HTTP ---
function inviaJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

async function leggiBodyJson(req) {
  let corpo = "";
  for await (const chunk of req) corpo += chunk;
  if (!corpo.trim()) return {};
  return JSON.parse(corpo);
}

// --- SERVER HTTP ---
const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-guest-id");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const urlPath = (req.url || "").split("?")[0];

  try {
    // 1. STATO SERVER
    if (req.method === "GET" && urlPath === "/health") {
      return inviaJson(res, 200, { ok: true, db: DB_ATTIVO, modello: MODELLO });
    }

    // 2. STATO QUOTA E PROFILO
    if (req.method === "GET" && urlPath === "/quota") {
      const idInfo = await risolviIdentita(req);
      if (idInfo.user) aggiornaUltimoAccesso(idInfo.user.id);
      const quota = await getQuotaStato(idInfo.identificativo, idInfo.ruolo);
      return inviaJson(res, 200, {
        user: pulisciUtentePubblico(idInfo.user),
        quota: { limit: quota.limit, used: quota.used, remaining: quota.remaining, role: quota.role, date: quota.date }
      });
    }

    // 3. REGISTRAZIONE
    if (req.method === "POST" && urlPath === "/auth/register") {
      const { email, nickname, password, regione } = await leggiBodyJson(req);
      const emailClean = String(email || "").trim().toLowerCase();
      const nickClean = String(nickname || "").trim();
      const passClean = String(password || "");
      const regClean = String(regione || "").trim().slice(0, 80) || "Non indicata";

      if (!emailClean.includes("@") || nickClean.length < 2 || passClean.length < 6) {
        return inviaJson(res, 400, { errore: "Inserisci email valida, nickname (min 2 caratteri) e password (min 6 caratteri)." });
      }

      const esistente = await getUtenteByEmail(emailClean);
      if (esistente) {
        return inviaJson(res, 409, { errore: "Esiste già un account con questa email." });
      }

      const inseriti = await supabaseRequest("utenti", {
        method: "POST",
        prefer: "return=representation",
        body: {
          email: emailClean,
          nickname: nickClean,
          password_hash: hashPassword(passClean),
          ruolo: "registrato",
          regione: regClean,
          ultimo_accesso: new Date().toISOString()
        }
      });

      const user = pulisciUtentePubblico(inseriti[0]);
      const token = creaToken(user);
      const quota = await getQuotaStato(`user:${user.id}`, user.ruolo);
      return inviaJson(res, 201, { token, user, quota });
    }

    // 4. LOGIN
    if (req.method === "POST" && urlPath === "/auth/login") {
      const { email, password } = await leggiBodyJson(req);
      const emailClean = String(email || "").trim().toLowerCase();
      const passClean = String(password || "");

      const trovato = await getUtenteByEmail(emailClean);
      if (!trovato || !verifyPassword(passClean, trovato.password_hash)) {
        return inviaJson(res, 401, { errore: "Email o password non corretti." });
      }
      if (trovato.bannato) {
        return inviaJson(res, 403, { errore: "Questo account è stato sospeso. Contatta l'assistenza se ritieni ci sia un errore." });
      }

      await aggiornaUltimoAccesso(trovato.id);
      const user = pulisciUtentePubblico({ ...trovato, ultimo_accesso: new Date().toISOString() });
      const token = creaToken(user);
      const quota = await getQuotaStato(`user:${user.id}`, user.ruolo);
      return inviaJson(res, 200, { token, user, quota });
    }

    // 5. CAMBIO PASSWORD (DA LOGGATO)
    if (req.method === "POST" && urlPath === "/auth/change-password") {
      const idInfo = await risolviIdentita(req);
      if (!idInfo.user) {
        return inviaJson(res, 401, { errore: "Devi accedere al tuo account per cambiare password." });
      }
      const { currentPassword, newPassword } = await leggiBodyJson(req);
      const oldPass = String(currentPassword || "");
      const newPass = String(newPassword || "");

      if (newPass.length < 6) {
        return inviaJson(res, 400, { errore: "La nuova password deve avere almeno 6 caratteri." });
      }

      const fullUser = await getUtenteById(idInfo.user.id, true);
      if (!fullUser || !verifyPassword(oldPass, fullUser.password_hash)) {
        return inviaJson(res, 401, { errore: "La password attuale non è corretta." });
      }

      await supabaseRequest(`utenti?id=eq.${encodeURIComponent(idInfo.user.id)}`, {
        method: "PATCH",
        body: { password_hash: hashPassword(newPass) }
      });

      return inviaJson(res, 200, { ok: true, messaggio: "Password aggiornata con successo." });
    }

    // 6. ATTIVAZIONE SUPPORTER
    if (req.method === "POST" && urlPath === "/auth/supporter") {
      const idInfo = await risolviIdentita(req);
      if (!idInfo.user) {
        return inviaJson(res, 401, { errore: "Devi accedere al tuo account per attivare il codice Supporter." });
      }
      const { code } = await leggiBodyJson(req);
      const codeClean = String(code || "").trim().toUpperCase();
      if (!CODICI_SUPPORTER.includes(codeClean)) {
        return inviaJson(res, 400, { errore: "Codice Supporter non valido." });
      }

      await supabaseRequest(`utenti?id=eq.${encodeURIComponent(idInfo.user.id)}`, {
        method: "PATCH",
        body: { ruolo: "supporter" }
      });

      const user = pulisciUtentePubblico({ ...idInfo.user, ruolo: "supporter" });
      const quota = await getQuotaStato(`user:${user.id}`, "supporter");
      return inviaJson(res, 200, { user, quota });
    }

    // 7. ELIMINAZIONE ACCOUNT
    if (req.method === "DELETE" && urlPath === "/auth/account") {
      const idInfo = await risolviIdentita(req);
      if (!idInfo.user) {
        return inviaJson(res, 401, { errore: "Devi essere autenticato per eliminare l'account." });
      }
      await supabaseRequest(`ricerche_giornaliere?identificativo=eq.${encodeURIComponent(`user:${idInfo.user.id}`)}`, {
        method: "DELETE"
      });
      await supabaseRequest(`utenti?id=eq.${encodeURIComponent(idInfo.user.id)}`, {
        method: "DELETE"
      });
      return inviaJson(res, 200, { ok: true, messaggio: "Account eliminato definitivamente." });
    }

    // 8. INVIO SEGNALAZIONE / CONTATTO ASSISTENZA
    if (req.method === "POST" && urlPath === "/support") {
      const idInfo = await risolviIdentita(req).catch(() => ({ user: null }));
      const { email, nickname, oggetto, messaggio } = await leggiBodyJson(req);

      const emailClean = String(email || idInfo.user?.email || "").trim().toLowerCase();
      const nickClean = String(nickname || idInfo.user?.nickname || "Ospite").trim().slice(0, 60);
      const oggClean = String(oggetto || "").trim().slice(0, 120);
      const msgClean = String(messaggio || "").trim().slice(0, 2000);

      if (!emailClean.includes("@") || oggClean.length < 3 || msgClean.length < 10) {
        return inviaJson(res, 400, { errore: "Compila email valida, oggetto (min 3 caratteri) e messaggio (min 10 caratteri)." });
      }

      await supabaseRequest("segnalazioni", {
        method: "POST",
        body: {
          utente_id: idInfo.user ? idInfo.user.id : null,
          email: emailClean,
          nickname: nickClean,
          oggetto: oggClean,
          messaggio: msgClean,
          stato: "aperta"
        }
      });

      return inviaJson(res, 201, { ok: true, messaggio: "Segnalazione inviata con successo! Ti risponderemo al più presto." });
    }

    // 9. ENDPOINT IA (/cerca, /prezzo, /build) CON CONTROLLO QUOTA + TOKEN/COSTI
    if (req.method === "POST" && ["/cerca", "/prezzo", "/build"].includes(urlPath)) {
      const datiInput = await leggiBodyJson(req);
      const idInfo = await risolviIdentita(req);
      const quotaAttuale = await getQuotaStato(idInfo.identificativo, idInfo.ruolo);

      if (quotaAttuale.remaining <= 0) {
        return inviaJson(res, 429, {
          errore: `Hai esaurito le ${quotaAttuale.limit} ricerche IA di oggi. Accedi o passa a Supporter per sbloccarne altre!`,
          quota: quotaAttuale
        });
      }

      let esito;
      if (urlPath === "/cerca") {
        const query = datiInput.query || "Simulatori di costruzione PC e incrementali su Steam";
        esito = await chiamaGemini({ systemText: ISTRUZIONI_CATALOGO, userText: query, useSearch: false });
      } else if (urlPath === "/prezzo") {
        const titolo = (datiInput.titolo || "").trim();
        const piattaforma = (datiInput.piattaforma || "PC").trim();
        const platLower = piattaforma.toLowerCase();
        let focus = piattaforma;
        if (platLower.includes("steam")) focus = "Steam store.steampowered.com";
        else if (platLower.includes("gog")) focus = "GOG gog.com";
        else if (platLower.includes("epic")) focus = "Epic Games Store";
        esito = await chiamaGemini({
          systemText: ISTRUZIONI_PREZZO,
          userText: `"${titolo}" su ${focus} prezzo EUR demo`,
          useSearch: true
        });
      } else {
        const budget = datiInput.budget || 1200;
        const obiettivo = datiInput.obiettivo || "1080p / 1440p Gaming";
        const preferenze = datiInput.preferenze || "Buon rapporto qualità/prezzo e silenziosità";
        esito = await chiamaGemini({
          systemText: ISTRUZIONI_BUILD,
          userText: `Crea una build PC completa con budget indicativo di ${budget} EUR. Obiettivo: ${obiettivo}. Preferenze/giochi: ${preferenze}.`,
          useSearch: false
        });
      }

      const quotaAggiornata = await registraUtilizzo(idInfo.identificativo, idInfo.ruolo, idInfo.user, esito.usage);
      return inviaJson(res, 200, { ...esito.data, _quota: quotaAggiornata });
    }

    return inviaJson(res, 404, { errore: "Endpoint non trovato" });
  } catch (err) {
    console.error("Errore elaborazione:", err.status || "", err.message);
    const status = err.status || 500;
    const messaggioUtente = err.isUserMessage
      ? err.message
      : (status === 429
        ? "Troppe richieste in questo momento. Attendi qualche secondo e riprova."
        : "Si è verificato un piccolo intoppo temporaneo durante l'elaborazione. Riprova l'operazione.");
    return inviaJson(res, status, { errore: messaggioUtente });
  }
});

server.listen(PORTA, "0.0.0.0", () => {
  console.log(`Server CREA BUILD attivo su porta ${PORTA} (DB Supabase: ${DB_ATTIVO ? "ATTIVO" : "OFFLINE"})`);
});