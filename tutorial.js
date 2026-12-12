(function () {
  if (window.CiavIATutorial) return;

  const PREFS_KEY = "ciavia_tutorial_prefs_v1";

  /* =========================================================
     REGISTRO TUTORIAL PER PAGINA
     Per aggiungere un nuovo tutorial in futuro, aggiungi una
     chiave col nome file (es. "concorsi.html") seguendo lo
     stesso schema di "index.html".
     ========================================================= */
  const TUTORIALS = {
    "index.html": {
      title: "Guida rapida a CiavIA",
      scenes: [
        {
          icon: "🏠",
          badge: "1 di 4 • La tua Suite",
          heading: "Tutti gli strumenti CiavIA in un unico posto",
          text: "Ogni scheda apre un modulo dedicato (IA, Eventi, Ricambi, Scrittura, Build PC, Giochi, Viaggi, Dieta, Sport, Concorsi) con schermate pulite e finestre dedicate per ogni funzione.",
          visual: `
            <div class="ct-mini-grid">
              <div class="ct-mini-tile ct-anim-pop">🤖<span>IA</span></div>
              <div class="ct-mini-tile ct-anim-pop" style="animation-delay:.08s">🏍️<span>Ricambi</span></div>
              <div class="ct-mini-tile ct-anim-pop" style="animation-delay:.16s">✈️<span>Viaggi</span></div>
              <div class="ct-mini-tile ct-anim-pop" style="animation-delay:.24s">🏛️<span>Concorsi</span></div>
            </div>
          `
        },
        {
          icon: "⚡",
          badge: "2 di 4 • Token & Cloud",
          heading: "Ricerche IA e salvataggi a 0 token",
          text: "Hai 3 token/giorno da Ospite, 10 gratis registrandoti (con salvataggi sincronizzati in Cloud tra telefono e PC) e 30 da Supporter. Tutto ciò che salvi si riapre sempre a 0 token.",
          visual: `
            <div class="ct-mini-bar" style="flex-wrap:wrap; justify-content:center;">
              <span class="ct-pill-demo">👤 Ospite: 3</span>
              <span class="ct-pill-demo ct-pulse">✅ Gratis: 10 + ☁️</span>
              <span class="ct-pill-demo">⭐ Supporter: 30</span>
            </div>
          `
        },
        {
          icon: "☰",
          badge: "3 di 4 • Barra Unificata",
          heading: "Menu a sinistra, Home al centro, Profilo a destra",
          text: "A sinistra trovi ☰ Menu (con Token, Personalizza Home e Tema chiaro/scuro). Al centro 🏠 Home e lo stato ☁️ Cloud. A destra 👤 Profilo per accedere o gestire l'account.",
          visual: `
            <div class="ct-mini-nav">
              <span class="ct-btn-demo ct-pulse" style="width:auto; padding:0 10px; font-size:12px; font-weight:700;">☰ Menu</span>
              <div style="display:flex; flex-direction:column; align-items:center; gap:3px;">
                <span class="ct-btn-demo" style="width:auto; padding:0 10px; font-size:12px; font-weight:700;">🏠 Home</span>
                <span style="font-size:11px; opacity:0.85;">☁️</span>
              </div>
              <span class="ct-btn-demo" style="width:auto; padding:0 10px; font-size:12px; font-weight:700;">👤 Profilo</span>
            </div>
          `
        },
        {
          icon: "🛟",
          badge: "4 di 4 • Sempre aggiornata",
          heading: "Nuovi moduli e Assistenza dedicata",
          text: "Quando esce una nuova scheda ti avvisiamo senza stravolgere la tua Home personalizzata. Per dubbi, FAQ o segnalazioni apri la scheda Assistenza & Guida.",
          visual: `
            <div class="ct-mini-toast ct-anim-slide">
              <span>🎉 Nuovi moduli in arrivo</span>
              <span class="ct-mini-cta">+ Aggiungi</span>
            </div>
          `
        }
      ]
    }

    /* --- MODELLO PER FUTURE PAGINE ---
    "concorsi.html": {
      title: "Guida rapida — Concorsi",
      scenes: [
        {
          icon: "🏛️",
          badge: "1 di 2 • Cerca & Agenda",
          heading: "Titolo slide",
          text: "Descrizione breve...",
          visual: `<div class="ct-mini-bar"><span class="ct-pill-demo">🔍 Cerca</span></div>`
        }
      ]
    }
    */
  };

  function getCurrentPage() {
    const p = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    return p || "index.html";
  }

  function loadPrefs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (parsed && typeof parsed === "object") {
        return {
          enabled: parsed.enabled !== false,
          dismissedPages: Array.isArray(parsed.dismissedPages) ? parsed.dismissedPages : []
        };
      }
    } catch {}
    return { enabled: true, dismissedPages: [] };
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById("ciavia-tutorial-style")) return;
    const st = document.createElement("style");
    st.id = "ciavia-tutorial-style";
    st.textContent = `
      .ct-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: rgba(15, 23, 42, 0.68);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        opacity: 0;
        transition: opacity 0.2s ease;
      }
      .ct-backdrop.open { opacity: 1; }
      .ct-modal {
        width: min(94vw, 430px);
        background: #ffffff;
        color: #182032;
        border: 1px solid #e5e9f2;
        border-radius: 20px;
        padding: 20px;
        box-shadow: 0 24px 55px rgba(2, 6, 23, 0.35);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      body.dark-theme .ct-modal {
        background: #1e293b;
        color: #f1f5f9;
        border-color: #334155;
      }
      .ct-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .ct-badge {
        font-size: 11.5px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(59, 91, 253, 0.12);
        color: #3b5bfd;
      }
      body.dark-theme .ct-badge {
        background: rgba(79, 107, 255, 0.24);
        color: #93c5fd;
      }
      .ct-close {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 18px;
        cursor: pointer;
        opacity: 0.7;
        padding: 4px 8px;
      }
      .ct-close:hover { opacity: 1; }
      .ct-stage {
        min-height: 110px;
        border-radius: 14px;
        background: #f8fafc;
        border: 1px solid #e5e9f2;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        overflow: hidden;
      }
      body.dark-theme .ct-stage {
        background: #0f172a;
        border-color: #334155;
      }
      .ct-body h3 {
        margin: 0 0 6px;
        font-size: 17px;
        line-height: 1.25;
      }
      .ct-body p {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.5;
        opacity: 0.85;
      }
      .ct-dots {
        display: flex;
        justify-content: center;
        gap: 6px;
      }
      .ct-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #cbd5e1;
        transition: width 0.2s ease, background-color 0.2s ease;
      }
      body.dark-theme .ct-dot { background: #475569; }
      .ct-dot.active {
        width: 22px;
        background: #3b5bfd;
      }
      .ct-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-top: 6px;
        border-top: 1px solid #e5e9f2;
      }
      body.dark-theme .ct-actions { border-color: #334155; }
      .ct-btn {
        padding: 9px 14px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        background: transparent;
        color: inherit;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      body.dark-theme .ct-btn { border-color: #475569; }
      .ct-btn-primary {
        background: #3b5bfd;
        border-color: #3b5bfd;
        color: #ffffff;
      }
      .ct-btn-ghost {
        border: none;
        padding: 6px 4px;
        font-size: 12px;
        font-weight: 600;
        opacity: 0.72;
        text-decoration: underline;
      }
      .ct-btn-ghost:hover { opacity: 1; }

      .ct-mini-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        width: 100%;
      }
      .ct-mini-tile {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 8px 4px;
        text-align: center;
        font-size: 18px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      body.dark-theme .ct-mini-tile {
        background: #1e293b;
        border-color: #334155;
      }
      .ct-mini-tile span { font-size: 10px; font-weight: 700; opacity: 0.8; }
      .ct-mini-bar {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ct-mini-nav {
        width: 100%;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 6px;
      }
      .ct-pill-demo {
        font-size: 12px;
        font-weight: 700;
        padding: 6px 10px;
        border-radius: 10px;
        background: #e2e8f0;
      }
      body.dark-theme .ct-pill-demo { background: #1e293b; }
      .ct-btn-demo {
        height: 34px;
        min-width: 34px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        border: 1px solid #cbd5e1;
      }
      body.dark-theme .ct-btn-demo {
        background: #1e293b;
        border-color: #475569;
      }
      .ct-pulse {
        border-color: #3b5bfd !important;
        box-shadow: 0 0 0 0 rgba(59, 91, 253, 0.55);
        animation: ctPulse 1.5s infinite;
      }
      .ct-mini-toast {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.4);
        font-size: 12.5px;
        font-weight: 700;
      }
      .ct-mini-cta {
        padding: 5px 9px;
        border-radius: 8px;
        background: #10b981;
        color: #052e16;
        font-size: 11.5px;
      }
      .ct-anim-pop { animation: ctPop 0.45s ease both; }
      .ct-anim-slide { animation: ctSlide 0.45s ease both; }
      @keyframes ctPop {
        from { opacity: 0; transform: scale(0.85) translateY(6px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes ctSlide {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes ctPulse {
        0% { box-shadow: 0 0 0 0 rgba(59, 91, 253, 0.55); }
        70% { box-shadow: 0 0 0 10px rgba(59, 91, 253, 0); }
        100% { box-shadow: 0 0 0 0 rgba(59, 91, 253, 0); }
      }
    `;
    document.head.appendChild(st);
  }

  function openTutorial(pageKey = getCurrentPage()) {
    const key = String(pageKey || "index.html").toLowerCase();
    const config = TUTORIALS[key];
    if (!config || !Array.isArray(config.scenes) || !config.scenes.length) return;
    if (document.getElementById("ciavia-tutorial-backdrop")) return;

    injectStyles();
    let idx = 0;

    const backdrop = document.createElement("div");
    backdrop.id = "ciavia-tutorial-backdrop";
    backdrop.className = "ct-backdrop";
    backdrop.innerHTML = `
      <div class="ct-modal" role="dialog" aria-modal="true" aria-label="${config.title}">
        <div class="ct-top">
          <span class="ct-badge" id="ct-badge"></span>
          <button type="button" class="ct-close" id="ct-close" aria-label="Chiudi">✕</button>
        </div>
        <div class="ct-stage" id="ct-stage"></div>
        <div class="ct-body">
          <h3 id="ct-heading"></h3>
          <p id="ct-text"></p>
        </div>
        <div class="ct-dots" id="ct-dots"></div>
        <div class="ct-actions">
          <button type="button" class="ct-btn ct-btn-ghost" id="ct-never">Non mostrare più</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="ct-btn" id="ct-prev">Indietro</button>
            <button type="button" class="ct-btn ct-btn-primary" id="ct-next">Avanti →</button>
          </div>
        </div>
      </div>
    `;

    function close() {
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.remove(), 180);
    }

    function dismissPageForever() {
      const prefs = loadPrefs();
      if (!prefs.dismissedPages.includes(key)) {
        prefs.dismissedPages.push(key);
      }
      savePrefs(prefs);
      close();
    }

    function render() {
      const sc = config.scenes[idx];
      backdrop.querySelector("#ct-badge").textContent = sc.badge || `${idx + 1} di ${config.scenes.length}`;
      backdrop.querySelector("#ct-stage").innerHTML = sc.visual || "";
      backdrop.querySelector("#ct-heading").textContent = `${sc.icon ? sc.icon + " " : ""}${sc.heading || ""}`;
      backdrop.querySelector("#ct-text").textContent = sc.text || "";

      const dotsWrap = backdrop.querySelector("#ct-dots");
      dotsWrap.innerHTML = config.scenes
        .map((_, i) => `<span class="ct-dot ${i === idx ? "active" : ""}"></span>`)
        .join("");

      const prevBtn = backdrop.querySelector("#ct-prev");
      const nextBtn = backdrop.querySelector("#ct-next");
      prevBtn.style.visibility = idx === 0 ? "hidden" : "visible";
      nextBtn.textContent = idx === config.scenes.length - 1 ? "Ho capito ✓" : "Avanti →";
    }

    backdrop.querySelector("#ct-close").addEventListener("click", close);
    backdrop.querySelector("#ct-never").addEventListener("click", dismissPageForever);
    backdrop.querySelector("#ct-prev").addEventListener("click", () => {
      if (idx > 0) { idx--; render(); }
    });
    backdrop.querySelector("#ct-next").addEventListener("click", () => {
      if (idx < config.scenes.length - 1) {
        idx++;
        render();
      } else {
        dismissPageForever();
      }
    });
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    document.body.appendChild(backdrop);
    render();
    requestAnimationFrame(() => backdrop.classList.add("open"));
  }

  function hasBlockingModalOpen() {
    return Boolean(document.querySelector(
      ".install-modal-backdrop.open, .ciavia-sup-backdrop.open, .modal-backdrop.open"
    ));
  }

  function maybeAutoShow() {
    const pageKey = getCurrentPage();
    if (!TUTORIALS[pageKey]) return;
    const prefs = loadPrefs();
    if (!prefs.enabled) return;
    if (prefs.dismissedPages.includes(pageKey)) return;
    setTimeout(() => {
      if (hasBlockingModalOpen()) return;
      openTutorial(pageKey);
    }, 650);
  }

  window.CiavIATutorial = {
    open: openTutorial,
    hasTutorial(pageKey = getCurrentPage()) {
      return Boolean(TUTORIALS[String(pageKey || "").toLowerCase()]);
    },
    register(pageKey, config) {
      if (!pageKey || !config || !Array.isArray(config.scenes)) return;
      TUTORIALS[String(pageKey).toLowerCase()] = config;
    },
    isEnabled() {
      return loadPrefs().enabled;
    },
    setEnabled(val) {
      const prefs = loadPrefs();
      prefs.enabled = Boolean(val);
      if (prefs.enabled) prefs.dismissedPages = [];
      savePrefs(prefs);
    },
    resetAll() {
      savePrefs({ enabled: true, dismissedPages: [] });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", maybeAutoShow);
  } else {
    maybeAutoShow();
  }
})();