/* Il Regno di Lumylla - versione web di prova
 * 00-core.js: utilità comuni, eventi, salvataggio locale, proiezione isometrica.
 * Tutti i moduli condividono il namespace globale `L`. */
(function () {
  'use strict';
  const L = (window.L = window.L || {});

  L.TAU = Math.PI * 2;
  L.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.smooth = (t) => t * t * (3 - 2 * t);
  L.rand = (a, b) => a + Math.random() * (b - a);
  L.hash = (x, y) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  L.seeded = (seed) => {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  L.shuffle = (arr) => {
    const r = arr.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };

  // ---- Proiezione isometrica (2:1). Un tassello = 64 unità di larghezza per lato ----
  L.TW = 64;
  L.TH = 32;
  L.isoX = (x, y) => (x - y) * L.TW;
  L.isoY = (x, y) => (x + y) * L.TH;
  // Direzione sullo schermo (a, b) -> direzione nel mondo
  L.screenToWorldDir = (a, b) => [(a / L.TW + b / L.TH) / 2, (b / L.TH - a / L.TW) / 2];

  // ---- Piccolo bus di eventi ----
  const handlers = {};
  L.on = (ev, fn) => {
    (handlers[ev] = handlers[ev] || []).push(fn);
  };
  L.emit = (ev, data) => {
    (handlers[ev] || []).slice().forEach((fn) => {
      try {
        fn(data);
      } catch (e) {
        console.error('[evento ' + ev + ']', e);
      }
    });
  };

  // ---- Costruttore DOM ----
  L.h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    if (props) {
      for (const k of Object.keys(props)) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'on') for (const ev of Object.keys(v)) el.addEventListener(ev, v[ev]);
        else if (k === 'style') el.style.cssText = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    const add = (kid) => {
      if (kid == null || kid === false) return;
      if (Array.isArray(kid)) kid.forEach(add);
      else el.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    };
    kids.forEach(add);
    return el;
  };
  L.$ = (sel, root) => (root || document).querySelector(sel);
  L.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // ---- Salvataggio locale (con ripiego in memoria se il browser lo blocca) ----
  const mem = {};
  let persistent = true;
  try {
    localStorage.setItem('lumera_probe', '1');
    localStorage.removeItem('lumera_probe');
  } catch (e) {
    persistent = false;
  }
  L.store = {
    persistent,
    get(key) {
      try {
        const raw = persistent ? localStorage.getItem(key) : mem[key];
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      try {
        if (persistent) localStorage.setItem(key, raw);
        else mem[key] = raw;
        return true;
      } catch (e) {
        mem[key] = raw;
        return false;
      }
    },
    del(key) {
      try {
        if (persistent) localStorage.removeItem(key);
      } catch (e) {
        /* niente */
      }
      delete mem[key];
    },
  };

  L.isTouch = () => {
    try {
      return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    } catch (e) {
      return false;
    }
  };
})();

/* 10-data.js: contenuti configurabili. Per aggiungere ingredienti, ricette, parole
 * o profili di difficoltà basta modificare questo file: le meccaniche non cambiano. */
(function () {
  'use strict';
  const L = window.L;

  // Palette: crema, pesca, grigio perla, azzurro polvere (dal file dei consigli) + colori del mare
  L.PAL = {
    cream: '#F6EAD2',
    peach: '#F7D4BC',
    pearl: '#E4E7EB',
    powder: '#AFC8DD',
    ink: '#27394A',
    deep: '#1F4A5E',
    teal: '#3E8E9A',
    coral: '#EE8A68',
    gold: '#F2C14E',
  };

  // ---- Difficoltà: cambia la STRUTTURA delle sfide, non solo la lunghezza delle parole ----
  // I numeri sono PROVVISORI: vanno calibrati con test con bambini e validazione esperta.
  L.LEVELS = ['esploratore', 'avventuriero', 'maestro'];
  L.PROFILES = {
    esploratore: {
      key: 'esploratore',
      name: 'Esploratore',
      desc: 'Ti accompagno io, con tanti aiuti.',
      sylWords: 2, // parole da ricomporre con le sillabe
      sylDistractors: 0, // sillabe in più che non servono
      clueMode: 1, // 1 = figura + audio, 2 = indizio scritto + audio, 3 = solo indizio scritto
      gaps: 2, // parole da completare nel messaggio
      gapOptions: 2, // scelte per ogni parola
      storyCards: 3, // carte della storia da mettere in ordine
      storyExtra: 0, // carte estranee da lasciare fuori
      oddCards: 3, // carte nei giochi "quale parola non c'entra"
      hintLevels: 3, // aiuti graduali disponibili
      offerHints: true, // propone un aiuto dopo qualche tentativo (mai in base al tempo)
      offerAfter: 2,
    },
    avventuriero: {
      key: 'avventuriero',
      name: 'Avventuriero',
      desc: 'Un po’ di aiuti e un po’ da solo.',
      sylWords: 2,
      sylDistractors: 2,
      clueMode: 2,
      gaps: 3,
      gapOptions: 3,
      storyCards: 4,
      storyExtra: 0,
      oddCards: 4,
      hintLevels: 3,
      offerHints: false,
      offerAfter: 3,
    },
    maestro: {
      key: 'maestro',
      name: 'Maestro dell’avventura',
      desc: 'Pochi suggerimenti e sfide più ricche.',
      sylWords: 3,
      sylDistractors: 3,
      clueMode: 3,
      gaps: 4,
      gapOptions: 4,
      storyCards: 5,
      storyExtra: 1,
      oddCards: 4,
      hintLevels: 2,
      offerHints: false,
      offerAfter: 4,
    },
  };

  // Fascia d'età: propone SOLO la configurazione iniziale. Non misura le capacità del bambino.
  L.AGES = {
    a67: { label: '6-7 anni', level: 'esploratore', bigText: true },
    a810: { label: '8-10 anni', level: 'avventuriero', bigText: false },
  };

  // ---- Oggetti e ingredienti ----
  L.ITEMS = {
    alga: {
      name: 'Alga',
      one: 'un’alga',
      many: 'alghe',
      kind: 'ingrediente',
      desc: 'Un’alga verde e morbida che ondeggia nella corrente.',
      func: 'Fa frizzare le miscele.',
      clue: 'È verde, lunga e ondeggia nella corrente.',
    },
    spugna: {
      name: 'Spugna',
      one: 'una spugna',
      many: 'spugne',
      kind: 'ingrediente',
      desc: 'Una spugna gialla, piena di tanti buchini.',
      func: 'Trattiene le bolle nelle miscele.',
      clue: 'È gialla, morbida e piena di buchini.',
    },
    sabbia: {
      name: 'Sabbia',
      one: 'un po’ di sabbia',
      many: 'un po’ di sabbia',
      kind: 'ingrediente',
      desc: 'Sabbia chiara e fine, che luccica sul fondo.',
      func: 'Dà corpo alle miscele.',
      clue: 'È chiara e fine, e la trovi sul fondo del mare.',
    },
    conchiglia: {
      name: 'Conchiglia',
      one: 'una conchiglia',
      many: 'conchiglie',
      kind: 'ingrediente',
      desc: 'Una conchiglia a ventaglio, liscia e rosata.',
      func: 'Rende i profumi più intensi.',
      clue: 'È rosata, a forma di ventaglio.',
    },
    stella: {
      name: 'Stella marina',
      one: 'una stella marina',
      many: 'stelle marine',
      kind: 'ingrediente',
      desc: 'Una stella marina arancione con cinque braccia.',
      func: 'Ha un profumo dolce.',
      clue: 'Ha cinque braccia ed è arancione.',
    },
    perla: {
      name: 'Perla',
      one: 'una perla',
      many: 'perle',
      kind: 'ingrediente',
      desc: 'Una perla bianca e lucente, lasciata da Rio.',
      func: 'Fa un profumo dolcissimo.',
      clue: 'È bianca, rotonda e lucida.',
    },
    frizzante: {
      name: 'Miscela Frizzante',
      one: 'una Miscela Frizzante',
      many: 'Miscele Frizzanti',
      kind: 'miscela',
      desc: 'Una boccetta piena di bollicine che scoppiettano.',
      func: 'Con tante bolle solleva i sassi più pesanti.',
    },
    profumata: {
      name: 'Miscela Profumata',
      one: 'una Miscela Profumata',
      many: 'Miscele Profumate',
      kind: 'miscela',
      desc: 'Una boccetta con un profumo dolce e delicato.',
      func: 'Attira le creature timide.',
    },
    armonia: {
      name: 'Pozione dell’Armonia',
      one: 'una Pozione dell’Armonia',
      many: 'Pozioni dell’Armonia',
      kind: 'miscela',
      desc: 'Una pozione azzurra e dorata che conserva il canto delle correnti.',
      func: 'Risveglia i coralli spenti e rimane nello zaino per altre avventure.',
    },
    corona_corallo: {
      name: 'Coroncina di corallo',
      one: 'una coroncina di corallo',
      many: 'coroncine di corallo',
      kind: 'accessorio',
      desc: 'Un regalo di Nori, fatto con rametti di corallo morbido.',
      func: 'Decora Lypo e ricorda il canto del giardino.',
    },
  };

  // Come si pronuncia/legge una quantità: "2 alghe", "una spugna"
  L.fmtQty = (id, n) => {
    const it = L.ITEMS[id];
    return n === 1 || it.many === it.one ? it.one : n + ' ' + it.many;
  };
  L.fmtList = (reqs) => {
    const parts = Object.keys(reqs).map((id) => L.fmtQty(id, reqs[id]));
    if (parts.length <= 1) return parts.join('');
    return parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1];
  };

  // ---- Parole (database linguistico) ----
  // ATTENZIONE: le divisioni in sillabe sono PROVVISORIE e vanno verificate da persone
  // competenti in lingua italiana prima di qualsiasi uso con i bambini (verified: false).
  L.WORDS = {
    alga: { text: 'alga', syl: ['al', 'ga'], item: 'alga', verified: false },
    spugna: { text: 'spugna', syl: ['spu', 'gna'], item: 'spugna', verified: false },
    sabbia: { text: 'sabbia', syl: ['sab', 'bia'], item: 'sabbia', verified: false },
    conchiglia: { text: 'conchiglia', syl: ['con', 'chi', 'glia'], item: 'conchiglia', verified: false },
    stella: { text: 'stella', syl: ['stel', 'la'], item: 'stella', verified: false },
    perla: { text: 'perla', syl: ['per', 'la'], item: 'perla', verified: false },
  };

  // ---- Passaggi di preparazione delle miscele ----
  L.STEPS = {
    pesta: { name: 'Pesta', text: 'Pesta gli ingredienti', taps: 4 },
    mescola: { name: 'Mescola', text: 'Mescola tenendo premuto', hold: 1800 },
    riposa: { name: 'Riposa', text: 'Lascia riposare', wait: 2200 },
    versa: { name: 'Versa', text: 'Versa nella boccetta', taps: 1 },
  };

  // ---- Ricette: tutto configurabile da qui ----
  L.RECIPES = {
    frizzante: {
      id: 'frizzante',
      name: 'Miscela Frizzante',
      desc: 'Fa tantissime bolle che sollevano le cose pesanti.',
      result: 'frizzante',
      effect: 'Solleva il masso della Strettoia.',
      variants: {
        esploratore: { ingredients: { alga: 2, spugna: 1 }, steps: ['pesta', 'mescola'] },
        avventuriero: { ingredients: { alga: 2, spugna: 1 }, steps: ['pesta', 'mescola', 'riposa'] },
        maestro: { ingredients: { alga: 2, spugna: 1, sabbia: 1 }, steps: ['pesta', 'mescola', 'riposa', 'versa'] },
      },
    },
    profumata: {
      id: 'profumata',
      name: 'Miscela Profumata',
      desc: 'Ha un profumo dolce che attira le creature timide.',
      result: 'profumata',
      effect: 'Fa uscire dal nascondiglio chi ha paura.',
      variants: {
        esploratore: { ingredients: { perla: 1, stella: 1 }, steps: ['mescola', 'riposa'] },
        avventuriero: { ingredients: { perla: 1, stella: 1 }, steps: ['pesta', 'mescola', 'riposa'] },
        maestro: { ingredients: { perla: 1, stella: 1, conchiglia: 1 }, steps: ['pesta', 'mescola', 'riposa', 'versa'] },
      },
    },
    armonia: {
      id: 'armonia',
      name: 'Pozione dell’Armonia',
      desc: 'Conserva una melodia gentile e ridà colore ai coralli spenti.',
      result: 'armonia',
      effect: 'Risveglia il Giardino dei Coralli e rimane disponibile per altre avventure.',
      variants: {
        esploratore: { ingredients: { conchiglia: 1, sabbia: 1 }, steps: ['mescola', 'riposa'] },
        avventuriero: { ingredients: { conchiglia: 1, sabbia: 1, alga: 1 }, steps: ['pesta', 'mescola', 'riposa'] },
        maestro: { ingredients: { conchiglia: 2, sabbia: 1, spugna: 1 }, steps: ['pesta', 'mescola', 'riposa', 'versa'] },
      },
    },
  };

  // ---- Ricompense di aspetto per il polpo (una per ogni Stella di Lumylla) ----
  L.ACCESSORIES = [
    { id: 'scarf', name: 'la sciarpa dorata' },
    { id: 'goggles', name: 'gli occhialini da esploratore' },
    { id: 'badge', name: 'il distintivo a stella' },
  ];

  // ---- Chi parla: nome e tono di voce (voce di sistema, solo dimostrativa) ----
  L.SPEAKERS = {
    narr: { name: 'Narratore', pitch: 1.0 },
    tarta: { name: 'Nonna Tarta', pitch: 0.7 },
    pino: { name: 'Pino', pitch: 0.8 },
    lilla: { name: 'Lilla', pitch: 1.35 },
    rio: { name: 'Rio', pitch: 1.5 },
    fiocco: { name: 'Fiocco', pitch: 1.8 },
    nori: { name: 'Nori', pitch: 1.15 },
  };
  L.say = (who, text) => ({ who, text });

  // ---- Indizi del caso della marmellata (quaderno degli indizi) ----
  L.CLUES = [
    { id: 'clue_lilla', who: 'lilla', icon: '✨', text: 'Vicino al vasetto c’era una piccola scaglia luccicante.' },
    { id: 'clue_pino', who: 'pino', icon: '🪟', text: 'La finestrella è molto stretta: non ci passa chi ha le pinze.' },
    { id: 'clue_rio', who: 'rio', icon: '💨', text: 'Una piccola ombra ha nuotato veloce. Io invece nuoto piano piano.' },
  ];

  // ---- Testi dell'interfaccia (segnaposto per la futura localizzazione) ----
  L.T = {
    title: 'Il Regno di Lumylla',
    subtitle: 'Un’avventura sott’acqua',
    cont: 'Continua',
    newGame: 'Nuova avventura',
    settings: 'Impostazioni',
    back: 'Indietro',
    ok: 'Ok',
    ageQ: 'Quanti anni hai?',
    diffQ: 'Come vuoi giocare?',
    diffNote: 'Puoi cambiare quando vuoi, senza perdere nulla.',
    confirmRestart: 'Vuoi ricominciare da capo? L’avventura di adesso verrà sostituita.',
    yesRestart: 'Sì, ricomincia',
    noBack: 'No, torna indietro',
  };

  // Contenuti linguistici provvisori, mostrati nella pagina "Informazioni"
  L.CONTENT_NOTES = [
    'Divisione in sillabe di: al-ga, spu-gna, sab-bia (e delle altre parole in elenco).',
    'Regole ortografiche spiegate negli aiuti: GLI, doppie (BB, CC).',
    'Frasi del messaggio di Rio, della storia di Fiocco e relative parole.',
    'Pronuncia: le voci sono quelle del dispositivo, non registrazioni di un doppiatore.',
    'Parametri di difficoltà (numero di parole, distrattori, aiuti): da calibrare con test.',
    'Coppie di lettere del capitolo aggiuntivo: b/d, p/q, m/n, a/e, f/v, p/b, t/d. L’attività è di supporto ludico e va validata con specialisti; non sostituisce un intervento professionale.',
  ];
})();

/* 12-story.js: missioni, dialoghi e definizione degli enigmi.
 * Per aggiungere una missione: aggiungi un oggetto a L.QUESTS.
 * Per aggiungere un enigma: aggiungi un oggetto a L.PUZZLES (il tipo deve esistere in 85-puzzles.js). */
(function () {
  'use strict';
  const L = window.L;
  const say = L.say;
  const G = () => L.Game;

  // ---------------------------------------------------------------------------
  // MISSIONI. Ogni passo è un "flag": si completa quando il gioco imposta quel flag.
  // `auto` imposta il flag da solo appena la condizione diventa vera.
  // `target` è l'oggetto del mondo da indicare al giocatore (frecce e indicatori).
  // ---------------------------------------------------------------------------
  L.QUESTS = [
    {
      id: 'main',
      title: 'Dov’è finito Rio?',
      main: true,
      steps: [
        { id: 'talked_tarta', text: 'Parla con Nonna Tarta.', target: () => 'tarta' },
        { id: 'puzzle_recipe', text: 'Aiuta Nonna Tarta a leggere la ricetta.', target: () => 'tarta' },
        {
          id: 'ingredients_ok',
          text: 'Raccogli gli ingredienti nella Foresta delle Alghe.',
          auto: () => G().ingredientsReady('frizzante'),
          target: () => (G().areaId === 'community' ? 'exit_forest' : null),
        },
        { id: 'crafted_frizzante', text: 'Prepara la Miscela Frizzante all’Officina.', target: () => 'officina' },
        { id: 'boulder_cleared', text: 'Usa la miscela sul masso della Strettoia.', target: () => 'boulder' },
        { id: 'talked_rio', text: 'Parla con Rio.', target: () => 'rio_forest' },
        { id: 'main_done', text: 'Torna da Nonna Tarta.', target: () => 'tarta' },
      ],
    },
    {
      id: 'lilla',
      title: 'Il messaggio di Rio',
      steps: [
        { id: 'talked_lilla', text: 'Parla con Lilla.', target: () => 'lilla' },
        { id: 'puzzle_message', text: 'Leggi il messaggio insieme a Lilla.', target: () => 'lilla' },
        {
          id: 'got_perla',
          text: 'Trova la perla sotto lo scoglio a ventaglio.',
          auto: () => G().has('perla', 1),
          target: () => (G().flag('puzzle_message') ? 'perla' : null),
        },
        { id: 'lilla_done', text: 'Mostra la perla a Lilla.', target: () => 'lilla' },
      ],
    },
    {
      id: 'pino',
      title: 'Il piccolo Fiocco',
      steps: [
        { id: 'talked_pino', text: 'Parla con Pino.', target: () => 'pino' },
        { id: 'puzzle_story', text: 'Rimetti in ordine la storia di Fiocco.', target: () => 'pino' },
        {
          id: 'crafted_profumata',
          text: 'Prepara una Miscela Profumata. Lilla conosce la ricetta.',
          target: () => (G().flag('recipe_profumata') ? 'officina' : 'lilla'),
        },
        { id: 'fiocco_found', text: 'Usa il profumo vicino al cespuglio di alghe.', target: () => 'thicket' },
        { id: 'pino_done', text: 'Racconta a Pino com’è andata.', target: () => 'pino' },
      ],
    },
    {
      id: 'rime',
      title: 'Le conchiglie che cantano',
      unlock: () => G().flag('rio_home'),
      steps: [
        { id: 'talked_rime', text: 'Parla con Rio.', target: () => 'rio_home' },
        { id: 'rime_done', text: 'Completa le filastrocche delle conchiglie.', target: () => 'rio_home' },
      ],
    },
    {
      id: 'caso',
      title: 'Chi ha mangiato la marmellata?',
      // Si sblocca quando le tre missioni principali sono finite: Fiocco deve essere tornato a casa.
      unlock: () => G().flag('main_done') && G().flag('lilla_done') && G().flag('pino_done'),
      steps: [
        { id: 'talked_caso', text: 'Parla con Nonna Tarta.', target: () => 'tarta' },
        {
          id: 'clues_done',
          get text() {
            const n = L.CLUES.filter((c) => G().flag(c.id)).length;
            return 'Chiedi un indizio a Lilla, a Pino e a Rio (' + n + ' su 3).';
          },
          auto: () => L.CLUES.every((c) => G().flag(c.id)),
          target: () => (!G().flag('clue_lilla') ? 'lilla' : !G().flag('clue_pino') ? 'pino' : 'rio_home'),
        },
        { id: 'caso_solved', text: 'Dì a Nonna Tarta chi è stato.', target: () => 'tarta' },
      ],
    },
    {
      id: 'nori',
      title: 'Il canto del giardino',
      steps: [
        { id: 'nori_available', text: 'Una nuova corrente attraversa Lumylla.', auto: () => G().flag('finale_seen') },
        { id: 'talked_nori', text: 'Segui il nuovo passaggio a nord di Lumylla e parla con Nori.', target: () => 'nori' },
        { id: 'puzzle_letters', text: 'Ricostruisci il canto cancellato dalla corrente.', target: () => 'nori' },
        {
          id: 'currents_aligned',
          text: 'Accorda le tre conchiglie nel giusto ordine.',
          target: () => {
            const s = G().state;
            const order = s.currentOrder || [];
            return order[s.currentProgress || 0] ? 'current_' + order[s.currentProgress || 0] : 'nori';
          },
        },
        { id: 'recipe_armonia', text: 'Torna da Nori per conoscere la pozione.', target: () => 'nori' },
        { id: 'ingredients_armonia', text: 'Raccogli gli ingredienti della Pozione dell’Armonia.', auto: () => G().ingredientsReady('armonia') },
        { id: 'crafted_armonia', text: 'Prepara la Pozione dell’Armonia all’Officina.', target: () => 'officina' },
        { id: 'reef_restored', text: 'Usa la pozione sul giardino di coralli spento.', target: () => 'reef_dull' },
        { id: 'nori_done', text: 'Torna da Nori.', target: () => 'nori' },
      ],
    },
  ];

  // ---------------------------------------------------------------------------
  // DIALOGHI. Ogni funzione sceglie cosa dire in base allo stato della partita.
  // Restituisce { lines, onEnd, choices }. Le frasi sono brevi e leggibili.
  // ---------------------------------------------------------------------------
  const T = (L.Talk = {});

  T.intro = () => {
    const touch = L.isTouch();
    return {
      lines: [
        say('narr', 'Benvenuto a Lumylla, la comunità sotto il mare! Tu sei Lypo, un giovane polpo esploratore.'),
        say('narr', 'Nonna Tarta ti sta aspettando davanti a casa sua. Sembra preoccupata.'),
        say(
          'narr',
          touch
            ? 'Trascina il dito sulla parte sinistra dello schermo per nuotare. Quando compare il pulsante grande, toccalo per parlare o raccogliere.'
            : 'Usa le frecce o i tasti W A S D per nuotare. Quando compare il pulsante grande, premi Spazio per parlare o raccogliere.'
        ),
      ],
      onEnd: () => G().setFlag('intro_seen'),
    };
  };

  T.tarta = () => {
    const f = G().flag;
    if (f('main_done') && f('lilla_done') && f('pino_done')) {
      if (f('caso_solved')) {
        return { lines: [say('tarta', 'Il mistero è risolto, piccolo detective! Il mio vasetto di marmellata è al sicuro. Quasi.')] };
      }
      if (!f('talked_caso')) {
        return {
          lines: [
            say('tarta', 'Piccolo esploratore, è successa una cosa strana.'),
            say('tarta', 'Stanotte qualcuno è entrato nella mia dispensa e ha mangiato la marmellata di alghe dolci.'),
            say('tarta', 'Non voglio arrabbiarmi. Voglio solo capire chi è stato.'),
            say('tarta', 'Lilla, Pino e Rio forse hanno visto qualcosa. Chiedi un indizio a ognuno di loro, poi torna da me.'),
          ],
          onEnd: () => G().setFlag('talked_caso'),
        };
      }
      if (f('clues_done')) {
        return {
          lines: [say('tarta', 'Hai tutti gli indizi! Rileggiamoli insieme e scopriamo chi è stato.')],
          onEnd: () => L.Puzzles.open('suspects'),
        };
      }
      const names = { clue_lilla: 'Lilla', clue_pino: 'Pino', clue_rio: 'Rio' };
      const todo = Object.keys(names).filter((k) => !f(k)).map((k) => names[k]);
      return { lines: [say('tarta', 'Ti manca ancora un indizio da: ' + todo.join(', ') + '. Chiedi a loro!')] };
    }
    if (f('main_done')) {
      const lines = [say('tarta', 'La comunità è di nuovo tranquilla, grazie a te, piccolo esploratore.')];
      if (!f('lilla_done') || !f('pino_done')) {
        lines.push(say('tarta', 'Lilla e Pino hanno ancora bisogno di una mano, se ti va di aiutarli.'));
      }
      return { lines };
    }
    if (f('rio_home')) {
      return {
        lines: [
          say('tarta', 'Rio! Sei tornato a casa!'),
          say('rio', 'Nonna Tarta, sono qui! Questo piccolo polpo mi ha salvato.'),
          say('tarta', 'Grazie, piccolo esploratore. Ecco la tua Stella di Lumylla!'),
        ],
        onEnd: () => {
          G().setFlag('main_done');
          L.Rewards.star('Hai ritrovato Rio!');
        },
      };
    }
    if (f('boulder_cleared')) {
      return { lines: [say('tarta', 'Hai liberato la Strettoia? Allora vai a cercare Rio, presto!')] };
    }
    if (f('crafted_frizzante') || G().has('frizzante', 1)) {
      return {
        lines: [say('tarta', 'Hai la Miscela Frizzante! Usala sul masso, nella Strettoia, in fondo alla foresta.')],
      };
    }
    if (f('puzzle_recipe')) {
      const reqs = G().variant('frizzante').ingredients;
      if (G().ingredientsReady('frizzante')) {
        return { lines: [say('tarta', 'Hai tutto quello che serve! Prepara la miscela all’Officina.')] };
      }
      return {
        lines: [
          say('tarta', 'Per la Miscela Frizzante ci servono ' + L.fmtList(reqs) + '.'),
          say('tarta', 'Li trovi nella Foresta delle Alghe, oltre il ponte di conchiglie. Poi vai all’Officina.'),
        ],
      };
    }
    if (f('talked_tarta')) {
      return {
        lines: [say('tarta', 'Rimettiamo in ordine le sillabe della ricetta, insieme.')],
        onEnd: () => L.Puzzles.open('recipe'),
      };
    }
    return {
      lines: [
        say('tarta', 'Ciao, piccolo esploratore! Meno male che sei arrivato.'),
        say('tarta', 'Rio, il cavalluccio marino, è andato nella Foresta delle Alghe e non è ancora tornato.'),
        say('tarta', 'Una frana di sassi ha chiuso la Strettoia, il passaggio stretto in fondo alla foresta. Forse è rimasto bloccato dall’altra parte.'),
        say('tarta', 'Un masso così grande non si sposta con le zampe. Ma una Miscela Frizzante fa tantissime bolle e solleva i sassi pesanti!'),
        say('tarta', 'Questa è la ricetta di mia nonna. L’acqua l’ha rovinata: le sillabe dei nomi si sono sparpagliate.'),
      ],
      onEnd: () => {
        G().setFlag('talked_tarta');
        L.Puzzles.open('recipe');
      },
    };
  };

  T.lilla = () => {
    const f = G().flag;
    if (f('talked_caso') && !f('clue_lilla')) {
      return {
        lines: [
          say('lilla', 'La marmellata di Nonna Tarta? Forse ho visto qualcosa vicino alla dispensa!'),
          say('lilla', 'Prima però aiutami a sistemare il mio cestino: ci sono cose mescolate e una non c’entra mai.'),
        ],
        onEnd: () => L.Puzzles.open('odd_lilla'),
      };
    }
    if (f('lilla_done')) {
      return { lines: [say('lilla', 'Che bella perla! Rio è davvero un amico speciale. Grazie di cuore.')] };
    }
    if (f('puzzle_message')) {
      if (G().has('perla', 1)) {
        return {
          lines: [
            say('lilla', 'La perla di Rio! È bellissima, brilla come la luna.'),
            say('lilla', 'Tienila tu: con la perla e una stella marina si prepara un profumo dolcissimo.'),
            say('lilla', 'Ti insegno la ricetta della Miscela Profumata. Attira le creature timide.'),
          ],
          onEnd: () => {
            G().setFlag('lilla_done');
            G().setFlag('recipe_profumata');
            G().learnRecipe('profumata');
            L.Rewards.star('Hai aiutato Lilla!', 'Ricetta nuova: Miscela Profumata.');
          },
        };
      }
      return {
        lines: [
          say('lilla', 'Rio ha lasciato una perla sotto lo scoglio a forma di ventaglio, nella Foresta delle Alghe.'),
          say('lilla', 'Me la porti? Io non sono brava a nuotare tra le alghe.'),
        ],
      };
    }
    if (f('talked_lilla')) {
      return {
        lines: [say('lilla', 'Leggiamo il messaggio insieme?')],
        onEnd: () => L.Puzzles.open('message'),
      };
    }
    return {
      lines: [
        say('lilla', 'Ciao! Oh, che bello vederti. Oggi sono un po’ confusa.'),
        say('lilla', 'Mi è arrivato un messaggio dentro una bottiglia. Credo sia di Rio, ma l’acqua ha cancellato delle lettere.'),
        say('lilla', 'Mi aiuti a leggerlo? Dobbiamo scegliere le lettere giuste per ogni parola.'),
      ],
      onEnd: () => {
        G().setFlag('talked_lilla');
        L.Puzzles.open('message');
      },
    };
  };

  T.pino = () => {
    const f = G().flag;
    if (f('talked_caso') && !f('clue_pino')) {
      return {
        lines: [
          say('pino', 'Vuoi un indizio per la marmellata di Nonna Tarta? Certo, ci ho dato un’occhiata stamattina!'),
          say('pino', 'Sto mettendo in ordine il mio scaffale, ma ci sono cose fuori posto. Mi dai una mano?'),
        ],
        onEnd: () => L.Puzzles.open('odd_pino'),
      };
    }
    if (f('pino_done')) {
      return { lines: [say('pino', 'Fiocco dorme tranquillo, adesso. Grazie, piccolo.')] };
    }
    if (f('fiocco_found')) {
      return {
        lines: [
          say('pino', 'Fiocco! Sei qui!'),
          say('fiocco', 'Pino! Mi sono spaventato tanto. Ma poi ho sentito un buon profumo.'),
          say('pino', 'Grazie, piccolo polpo. Sei un vero amico.'),
        ],
        onEnd: () => {
          G().setFlag('pino_done');
          L.Rewards.star('Hai ritrovato Fiocco!');
        },
      };
    }
    if (f('crafted_profumata') || G().has('profumata', 1)) {
      return {
        lines: [say('pino', 'Hai il profumo? Vai nella foresta, vicino al cespuglio di alghe più fitto.')],
      };
    }
    if (f('puzzle_story')) {
      if (f('recipe_profumata')) {
        return { lines: [say('pino', 'Prepara il profumo all’Officina. Hai la ricetta di Lilla!')] };
      }
      return {
        lines: [say('pino', 'Ci serve un buon profumo, ma io non so farlo. Lilla sì: chiedi a lei.')],
      };
    }
    if (f('talked_pino')) {
      return {
        lines: [say('pino', 'Aiutami a ricordare com’è andata, ti prego.')],
        onEnd: () => L.Puzzles.open('story'),
      };
    }
    return {
      lines: [
        say('pino', 'Uff... Ciao, piccolo. Scusa, oggi sono di cattivo umore.'),
        say('pino', 'Il mio pesciolino Fiocco è sparito ieri, durante la corrente forte. Non ricordo bene cos’è successo.'),
        say('pino', 'Mi aiuti a rimettere in ordine i fatti? Forse capiremo dove cercarlo.'),
      ],
      onEnd: () => {
        G().setFlag('talked_pino');
        L.Puzzles.open('story');
      },
    };
  };

  T.rioForest = () => ({
    lines: [
      say('rio', 'Evviva! Sentivo i sassi cadere e non riuscivo più a uscire.'),
      say('rio', 'Grazie per tutte quelle bolle! Io sono Rio, e tu sei il polpo di cui parlano tutti.'),
      say('rio', 'Ho mandato un messaggio a Lilla dentro una bottiglia. Spero che l’acqua non l’abbia rovinato.'),
      say('rio', 'Adesso torno a casa. Ci vediamo da Nonna Tarta!'),
    ],
    onEnd: () => {
      G().setFlag('talked_rio');
      G().setFlag('rio_home');
    },
  });

  T.rioHome = () => {
    if (G().flag('talked_caso') && !G().flag('clue_rio')) {
      return {
        lines: [
          say('rio', 'Nonna Tarta cerca chi ha mangiato la marmellata? Io qualcosa l’ho visto, di notte!'),
          say('rio', 'Sto sistemando le mie cose, ma sono tutte mescolate. Ce n’è sempre una che non c’entra. Mi aiuti?'),
        ],
        onEnd: () => L.Puzzles.open('odd_rio'),
      };
    }
    if (!G().flag('rime_done')) {
      if (!G().flag('talked_rime')) {
        return {
          lines: [
            say('rio', 'Che bello essere a casa! Sulla spiaggia ho trovato delle conchiglie che cantano filastrocche.'),
            say('rio', 'Ma hanno dimenticato l’ultima parola di ogni rima. Mi aiuti a ritrovarla?'),
          ],
          onEnd: () => {
            G().setFlag('talked_rime');
            L.Puzzles.open('rhymes');
          },
        };
      }
      return {
        lines: [say('rio', 'Le conchiglie aspettano ancora le loro rime. Riproviamo?')],
        onEnd: () => L.Puzzles.open('rhymes'),
      };
    }
    return { lines: [say('rio', 'Le conchiglie cantano di nuovo! Sentile come sono contente.')] };
  };

  const currentNames = { coral: 'corallo', gold: 'oro', teal: 'turchese' };
  const currentOrderText = () => (G().state.currentOrder || []).map((k) => currentNames[k]).join(', poi ');

  T.nori = () => {
    const f = G().flag;
    if (f('nori_done')) {
      return { lines: [say('nori', 'Il giardino canta ancora, Lypo. La tua Pozione dell’Armonia potrà accompagnarti anche nelle prossime avventure.')] };
    }
    if (f('reef_restored')) {
      return {
        lines: [
          say('nori', 'I coralli hanno ritrovato colore e voce! Hai ascoltato parole, suoni e correnti come un vero esploratore.'),
          say('nori', 'Questa coroncina di corallo è per te, Lypo. E la pozione resta nel tuo zaino: non ha finito di essere utile.'),
          say('nori', 'La melodia ha aperto anche il passaggio per la Grotta degli Echi. Lì le parole cambiano a ogni visita.'),
        ],
        onEnd: () => {
          if (!G().has('corona_corallo', 1)) G().add('corona_corallo', 1);
          G().setFlag('nori_done');
          L.UI.toast('corona_corallo', 'Lypo ha ricevuto la Coroncina di corallo!');
        },
      };
    }
    if (f('crafted_armonia') || G().has('armonia', 1)) {
      return { lines: [say('nori', 'La pozione custodisce il canto. Versane una goccia sui coralli grigi accanto a me: la fiala resterà con te.')] };
    }
    if (f('recipe_armonia')) {
      const reqs = G().variant('armonia').ingredients;
      return { lines: [say('nori', G().ingredientsReady('armonia') ? 'Hai tutti gli ingredienti. L’Officina di Lumylla è pronta!' : 'Per la pozione servono ' + L.fmtList(reqs) + '. Cercali nella foresta, poi vai all’Officina.')] };
    }
    if (f('currents_aligned')) {
      return {
        lines: [
          say('nori', 'Le conchiglie cantano insieme! Ora possiamo conservare quella melodia in una Pozione dell’Armonia.'),
          say('nori', 'Ti affido la ricetta. La pozione risveglia ciò che ha perso voce e colore.'),
        ],
        onEnd: () => {
          G().setFlag('recipe_armonia');
          G().learnRecipe('armonia');
        },
      };
    }
    if (f('puzzle_letters')) {
      return { lines: [say('nori', 'Il canto indica l’ordine delle conchiglie: ' + currentOrderText() + '. Cercale nella foresta e ascoltale in quella sequenza.')] };
    }
    if (f('talked_nori')) {
      return { lines: [say('nori', 'La corrente cambia lettere e suoni ogni volta. Ascoltiamo di nuovo il canto.')], onEnd: () => L.Puzzles.open('current_letters') };
    }
    return {
      lines: [
        say('nori', 'Tu devi essere Lypo. Il mio Giardino dei Coralli ha perso tutti i colori.'),
        say('nori', 'Le tre conchiglie che guidano la corrente non cantano più insieme. Il loro messaggio cambia continuamente: alcune lettere si specchiano, altre hanno suoni molto vicini.'),
        say('nori', 'Non è una gara. Esploriamo il messaggio con calma e scopriamo quale lettera completa ogni parola.'),
      ],
      onEnd: () => {
        G().setFlag('talked_nori');
        L.Puzzles.open('current_letters');
      },
    };
  };

  T.finale = () => ({
    lines: [
      say('narr', 'Rio è a casa, Fiocco è tornato da Pino e Lilla ha la sua perla.'),
      say('narr', 'A Lumylla si fa festa. Per oggi l’avventura è finita... ma il mare è grande e ci sono tante cose da scoprire!'),
    ],
  });

  // ---------------------------------------------------------------------------
  // RIME DI CONCHIGLIA: filastrocche originali, da completare con la parola che fa rima.
  // Figure = emoji PROVVISORIE. Rime e parole da verificare con una persona competente.
  // ---------------------------------------------------------------------------
  L.RHYME_ROUNDS = {
    cane: { v1: 'Il bimbo dà al suo cane', v2: 'un pezzettino di', pair: 'cane', end: 'ane', ans: { w: 'pane', e: '🍞' }, others: [{ w: 'latte', e: '🥛' }, { w: 'pesce', e: '🐟' }, { w: 'mela', e: '🍎' }] },
    luna: { v1: 'Sulla sabbia c’è una duna,', v2: 'e di notte spunta la', pair: 'duna', end: 'una', ans: { w: 'luna', e: '🌙' }, others: [{ w: 'sole', e: '☀️' }, { w: 'stella', e: '⭐' }, { w: 'vento', e: '💨' }] },
    mela: { v1: 'Sul tavolo c’è una candela,', v2: 'accanto c’è una', pair: 'candela', end: 'ela', ans: { w: 'mela', e: '🍎' }, others: [{ w: 'pera', e: '🍐' }, { w: 'uva', e: '🍇' }, { w: 'torta', e: '🎂' }] },
    sole: { v1: 'Nel prato nascono le viole,', v2: 'e in alto brilla il', pair: 'viole', end: 'ole', ans: { w: 'sole', e: '☀️' }, others: [{ w: 'luna', e: '🌙' }, { w: 'stella', e: '⭐' }, { w: 'vento', e: '💨' }] },
    cuore: { v1: 'Ti regalo un bel fiore,', v2: 'con tutto il mio', pair: 'fiore', end: 'ore', ans: { w: 'cuore', e: '❤️' }, others: [{ w: 'mano', e: '✋' }, { w: 'libro', e: '📖' }, { w: 'pesce', e: '🐟' }] },
    famiglia: { v1: 'Una piccola conchiglia', v2: 'è la casa di una', pair: 'conchiglia', end: 'iglia', ans: { w: 'famiglia', e: '👪' }, others: [{ w: 'sabbia', e: '🏖️' }, { w: 'polpo', e: '🐙' }, { w: 'pesce', e: '🐟' }] },
    cavallo: { v1: 'Rio sta vicino al corallo,', v2: 'ma non è un grande', pair: 'corallo', end: 'allo', ans: { w: 'cavallo', e: '🐴' }, others: [{ w: 'polpo', e: '🐙' }, { w: 'granchio', e: '🦀' }, { w: 'pesce', e: '🐟' }] },
  };

  // ---------------------------------------------------------------------------
  // GIOCHI "QUALE PAROLA NON C'ENTRA". Le figure sono emoji PROVVISORIE (da sostituire con
  // illustrazioni proprie). Parole e gruppi vanno verificati da persone competenti (verified: false).
  // kind: sem = significato, rhyme = rima, start = suono iniziale.
  // ---------------------------------------------------------------------------
  L.ODD_ROUNDS = {
    mare: { kind: 'sem', cat: 'animali del mare', items: [{ w: 'pesce', e: '🐟' }, { w: 'granchio', e: '🦀' }, { w: 'polpo', e: '🐙' }], odd: { w: 'gatto', e: '🐱' }, why: 'Pesce, granchio e polpo vivono nel mare. Il gatto vive sulla terra.' },
    frutta: { kind: 'sem', cat: 'frutti', items: [{ w: 'mela', e: '🍎' }, { w: 'pera', e: '🍐' }, { w: 'banana', e: '🍌' }], odd: { w: 'pane', e: '🍞' }, why: 'Mela, pera e banana sono frutti. Il pane no.' },
    vestiti: { kind: 'sem', cat: 'cose da indossare', items: [{ w: 'cappello', e: '🎩' }, { w: 'calzino', e: '🧦' }, { w: 'sciarpa', e: '🧣' }], odd: { w: 'palla', e: '⚽' }, why: 'Cappello, calzino e sciarpa si indossano. La palla no.' },
    cielo: { kind: 'sem', cat: 'cose che si vedono nel cielo', items: [{ w: 'sole', e: '☀️' }, { w: 'luna', e: '🌙' }, { w: 'stella', e: '⭐' }], odd: { w: 'albero', e: '🌳' }, why: 'Sole, luna e stella stanno nel cielo. L’albero sta sulla terra.' },
    scuola: { kind: 'sem', cat: 'cose che si usano a scuola', items: [{ w: 'matita', e: '✏️' }, { w: 'quaderno', e: '📓' }, { w: 'penna', e: '🖊️' }], odd: { w: 'ombrello', e: '☂️' }, why: 'Matita, quaderno e penna si usano a scuola. L’ombrello no.' },
    musica: { kind: 'sem', cat: 'strumenti musicali', items: [{ w: 'chitarra', e: '🎸' }, { w: 'tamburo', e: '🥁' }, { w: 'tromba', e: '🎺' }], odd: { w: 'forchetta', e: '🍴' }, why: 'Chitarra, tamburo e tromba si suonano. La forchetta si usa per mangiare.' },
    viaggio: { kind: 'sem', cat: 'mezzi per spostarsi', items: [{ w: 'auto', e: '🚗' }, { w: 'treno', e: '🚆' }, { w: 'bici', e: '🚲' }], odd: { w: 'fiore', e: '🌸' }, why: 'Auto, treno e bici ci portano in giro. Il fiore no.' },
    fattoria: { kind: 'sem', cat: 'animali della fattoria', items: [{ w: 'mucca', e: '🐄' }, { w: 'pecora', e: '🐑' }, { w: 'gallina', e: '🐔' }], odd: { w: 'delfino', e: '🐬' }, why: 'Mucca, pecora e gallina vivono in fattoria. Il delfino vive nel mare.' },
    r_one: { kind: 'rhyme', items: [{ w: 'pallone', e: '⚽' }, { w: 'leone', e: '🦁' }, { w: 'limone', e: '🍋' }], odd: { w: 'mela', e: '🍎' }, why: 'Pallone, leone e limone finiscono tutte con “one”. Mela no.' },
    r_ino: { kind: 'rhyme', items: [{ w: 'bambino', e: '👶' }, { w: 'pulcino', e: '🐥' }, { w: 'delfino', e: '🐬' }], odd: { w: 'gatto', e: '🐱' }, why: 'Bambino, pulcino e delfino finiscono tutte con “ino”. Gatto no.' },
    r_ano: { kind: 'rhyme', items: [{ w: 'mano', e: '✋' }, { w: 'piano', e: '🎹' }, { w: 'vulcano', e: '🌋' }], odd: { w: 'luna', e: '🌙' }, why: 'Mano, piano e vulcano finiscono tutte con “ano”. Luna no.' },
    s_m: { kind: 'start', items: [{ w: 'mela', e: '🍎' }, { w: 'mano', e: '✋' }, { w: 'mare', e: '🌊' }], odd: { w: 'pane', e: '🍞' }, why: 'Mela, mano e mare iniziano con la M. Pane inizia con la P.' },
    s_l: { kind: 'start', items: [{ w: 'luna', e: '🌙' }, { w: 'lupo', e: '🐺' }, { w: 'libro', e: '📖' }], odd: { w: 'sole', e: '☀️' }, why: 'Luna, lupo e libro iniziano con la L. Sole inizia con la S.' },
    s_p: { kind: 'start', items: [{ w: 'pane', e: '🍞' }, { w: 'pesce', e: '🐟' }, { w: 'pera', e: '🍐' }], odd: { w: 'topo', e: '🐭' }, why: 'Pane, pesce e pera iniziano con la P. Topo inizia con la T.' },
  };

  const oddPuzzle = (id, speaker, title, context, byLevel, clueId, after) => ({
    id,
    type: 'odd',
    speaker,
    title,
    context,
    instruction: 'Tocca la carta che non c’entra con le altre. Con l’altoparlante puoi ascoltare ogni parola.',
    byLevel,
    onSolved: () => G().setFlag(clueId),
    after,
  });

  // ---------------------------------------------------------------------------
  // ENIGMI. Ogni enigma ha una motivazione narrativa, una meccanica chiara e una
  // conseguenza nel mondo. I parametri di difficoltà vengono da L.PROFILES.
  // ---------------------------------------------------------------------------
  L.PUZZLES = {
    // 1. SILLABE: rimettere in ordine le sillabe dei nomi degli ingredienti
    recipe: {
      id: 'recipe',
      type: 'syllables',
      speaker: 'tarta',
      title: 'La ricetta rovinata',
      context: 'L’acqua ha sparpagliato le sillabe degli ingredienti. Rimettile in ordine per leggere la ricetta.',
      instruction: 'Tocca le sillabe nell’ordine giusto per formare il nome dell’ingrediente.',
      words: () => Object.keys(G().variant('frizzante').ingredients),
      onSolved: () => {
        G().setFlag('puzzle_recipe');
        G().learnRecipe('frizzante');
      },
      after: () => [
        say('tarta', 'Bravissimo! Adesso la ricetta si legge bene.'),
        say('tarta', 'Ci servono ' + L.fmtList(G().variant('frizzante').ingredients) + '.'),
        say('tarta', 'Li trovi nella Foresta delle Alghe. Poi prepara la miscela all’Officina, vicino alla mia casa.'),
      ],
    },

    // 2. ORTOGRAFIA: completare le parole del messaggio con le lettere giuste
    message: {
      id: 'message',
      type: 'orthography',
      speaker: 'lilla',
      title: 'Il messaggio nella bottiglia',
      context: 'L’acqua ha cancellato alcune lettere. Scegli quelle giuste per leggere il messaggio di Rio.',
      instruction: 'Tocca una parola con il buco e scegli le lettere giuste.',
      // Il testo del messaggio: stringhe normali e parole {g:'nome'} che possono avere un buco.
      lines: [
        ['Cara Lilla,'],
        ['ho nascosto una perla sotto lo ', { g: 'scoglio' }, ' a forma di ventaglio.'],
        ['La trovi vicino alla ', { g: 'sabbia' }, ' bianca, tra le ', { g: 'conchiglie' }, '.'],
        ['Apri bene gli ', { g: 'occhi' }, '!'],
        ['Il tuo amico Rio'],
      ],
      // Le prime N parole (N = profilo.gaps) hanno il buco; le altre sono già scritte.
      // L'elenco segue l'ordine di lettura del messaggio: così si parte sempre dalla
      // prima parola, qualunque sia la difficoltà.
      gapOrder: ['scoglio', 'sabbia', 'conchiglie', 'occhi'],
      gaps: {
        sabbia: {
          pre: 'sa', ans: 'bb', post: 'ia', opts: ['bb', 'b', 'pp', 'tt'],
          say: 'sabbia',
          rule: 'Ascolta: SAB-BIA. La B si sente due volte. Quando una lettera si sente doppia, si scrive due volte.',
        },
        conchiglie: {
          pre: 'conchi', ans: 'gli', post: 'e', opts: ['gli', 'li', 'gi', 'ghi'],
          say: 'conchiglie',
          rule: 'Il suono di CONCHI-GLIE si scrive con tre lettere. Pensa anche a FA-MI-GLIA.',
        },
        scoglio: {
          pre: 'sco', ans: 'gli', post: 'o', opts: ['gli', 'li', 'gi', 'lli'],
          say: 'scoglio',
          rule: 'In SCO-GLIO c’è lo stesso suono di CONCHI-GLIE.',
        },
        occhi: {
          pre: 'o', ans: 'cc', post: 'hi', opts: ['cc', 'c', 'gg', 'ch'],
          say: 'occhi',
          rule: 'In OC-CHI la C si sente due volte, e la H tiene il suono duro.',
        },
      },
      onSolved: () => G().setFlag('puzzle_message'),
      after: () => [
        say('lilla', 'Ora si legge tutto! Rio ha nascosto una perla per me, sotto lo scoglio a ventaglio.'),
        say('lilla', 'Si trova nella Foresta delle Alghe, vicino alla sabbia. Me la porti?'),
      ],
    },

    // 3. NARRAZIONE: mettere in ordine gli eventi per capire dove si è nascosto Fiocco
    story: {
      id: 'story',
      type: 'narrative',
      speaker: 'pino',
      title: 'La storia di Fiocco',
      context: 'Mettendo in ordine quello che è successo, forse capiremo dove cercare Fiocco.',
      instruction: 'Tocca le carte nell’ordine in cui sono successe le cose.',
      cards: [
        { id: 'c1', text: 'Fiocco giocava con una bollicina.', icon: 'bubble' },
        { id: 'c2', text: 'Arrivò una forte corrente.', icon: 'current' },
        { id: 'c3', text: 'La corrente portò Fiocco tra le alghe alte.', icon: 'kelp' },
        { id: 'c4', text: 'Fiocco si nascose, perché aveva paura.', icon: 'hide' },
        { id: 'c5', text: 'Adesso Fiocco aspetta aiuto nella foresta.', icon: 'wait' },
      ],
      extra: [{ id: 'x1', text: 'Pino mangiò un’alga a colazione.', icon: 'alga' }],
      // Quali carte usare per ogni difficoltà (sempre in ordine cronologico)
      byLevel: {
        esploratore: ['c1', 'c2', 'c4'],
        avventuriero: ['c1', 'c2', 'c3', 'c4'],
        maestro: ['c1', 'c2', 'c3', 'c4', 'c5'],
      },
      onSolved: () => G().setFlag('puzzle_story'),
      after: () => [
        say('pino', 'Ora ricordo! Fiocco è scappato tra le alghe alte della foresta, perché aveva paura.'),
        say('pino', 'È molto timido. Forse un buon profumo lo farebbe uscire. Chiedi a Lilla: lei conosce i profumi!'),
      ],
    },

    // 4. LETTERE VICINE: attività aggiuntiva e casuale, sbloccata dopo il finale.
    current_letters: {
      id: 'current_letters',
      type: 'letterPairs',
      speaker: 'nori',
      title: 'Il canto della corrente',
      context: 'La corrente ha scambiato lettere dalla forma simile o dal suono vicino nel canto delle conchiglie.',
      instruction: 'Guarda l’indizio, ascolta la parola e scegli la lettera che la completa.',
      roundCount: { esploratore: 3, avventuriero: 5, maestro: 7 },
      rounds: [
        { id: 'bd', family: 'forma', pre: '', post: 'olla', ans: 'b', opts: ['b', 'd'], word: 'bolla', clue: 'È rotonda, sale nell’acqua e poi scoppia.', iconType: 'story', icon: 'bubble', hint: 'La b ha la pancia davanti; la d ha il tondo dall’altra parte.' },
        { id: 'pq', family: 'forma', pre: '', post: 'erla', ans: 'p', opts: ['p', 'q'], word: 'perla', clue: 'È liscia, rotonda e brilla dentro una conchiglia.', iconType: 'item', icon: 'perla', hint: 'La p scende sotto la riga con il tondo a destra; la q ha il tondo a sinistra.' },
        { id: 'mn', family: 'forma', pre: '', post: 'edusa', ans: 'm', opts: ['m', 'n'], word: 'medusa', clue: 'Ha una campana morbida e lunghi tentacoli.', iconType: 'portrait', icon: 'lilla', hint: 'La m ha due ponticelli; la n ne ha uno.' },
        { id: 'ae', family: 'forma', pre: 'st', post: 'lla', ans: 'e', opts: ['a', 'e'], word: 'stella', clue: 'Ha cinque braccia e vive sul fondale.', iconType: 'item', icon: 'stella', hint: 'Guarda con calma l’apertura: qui serve la e.' },
        { id: 'fv', family: 'suono', pre: '', post: 'oca', ans: 'f', opts: ['f', 'v'], word: 'foca', clue: 'È un animale marino curioso, con grandi pinne.', iconType: 'story', icon: 'wait', hint: 'Appoggia i denti sul labbro e ascolta: fffffoca comincia con un soffio senza voce.' },
        { id: 'pb', family: 'suono', pre: '', post: 'esce', ans: 'p', opts: ['p', 'b'], word: 'pesce', clue: 'Nuota con pinne e coda.', iconType: 'story', icon: 'wait', hint: 'Metti le labbra insieme: in pesce senti un piccolo scoppio senza voce.' },
        { id: 'td', family: 'suono', pre: '', post: 'elfino', ans: 'd', opts: ['t', 'd'], word: 'delfino', clue: 'Nuota veloce, salta e comunica con molti suoni.', iconType: 'story', icon: 'current', hint: 'In delfino la gola vibra all’inizio: d-d-delfino.' },
      ],
      onSolved: () => {
        const s = G().state;
        const firstSolve = !G().flag('puzzle_letters');
        if (!s.currentOrder) s.currentOrder = L.shuffle(['coral', 'gold', 'teal']);
        if (firstSolve) s.currentProgress = 0;
        G().save();
        G().setFlag('puzzle_letters');
      },
      after: () => [
        say('nori', 'Il canto è tornato leggibile. Ogni volta la corrente può scegliere parole diverse.'),
        say('nori', 'Ora segui le conchiglie in questo ordine: ' + currentOrderText() + '.'),
      ],
    },

    // Attività rigiocabile nel mondo che si sblocca dopo il Giardino dei Coralli.
    echo_words: {
      id: 'echo_words',
      type: 'syllables',
      speaker: 'nori',
      title: 'Gli echi della grotta',
      context: 'La Grotta degli Echi restituisce le parole in pezzetti sempre diversi.',
      instruction: 'Ascolta l’eco e ricomponi le sillabe della parola marina.',
      words: () => L.shuffle(Object.keys(L.WORDS)),
      onSolved: () => G().setFlag('echo_words_seen'),
      after: () => [say('nori', 'La grotta ha riconosciuto la parola. Puoi tornare quando vuoi: il prossimo eco sarà diverso.')],
    },

    garden_words: {
      id: 'garden_words',
      type: 'syllables',
      speaker: 'nori',
      title: 'I semi di parola',
      context: 'Il giardino fa sbocciare parole marine sempre diverse tra i coralli.',
      instruction: 'Ricomponi le sillabe per aiutare la parola a fiorire.',
      words: () => L.shuffle(Object.keys(L.WORDS)),
      onSolved: () => G().setFlag('garden_words_seen'),
      after: () => [say('nori', 'La parola è fiorita! La conchiglia sceglierà un altro gioco la prossima volta.')],
    },

    garden_story: {
      id: 'garden_story',
      type: 'narrative',
      speaker: 'nori',
      title: 'Come nasce un giardino',
      context: 'Una corrente racconta la piccola avventura di un seme di corallo.',
      instruction: 'Metti le carte nell’ordine in cui è cresciuto il giardino.',
      cards: [
        { id: 'g1', text: 'La corrente portò un piccolo seme.', icon: 'current' },
        { id: 'g2', text: 'Il seme si fermò vicino alle alghe.', icon: 'kelp' },
        { id: 'g3', text: 'Le bolle gli portarono luce e aria.', icon: 'bubble' },
        { id: 'g4', text: 'Dal seme spuntò un giovane corallo.', icon: 'alga' },
        { id: 'g5', text: 'I pesci trovarono un nuovo rifugio.', icon: 'wait' },
      ],
      extra: [{ id: 'gx', text: 'Una conchiglia decise di fare un sonnellino.', icon: 'hide' }],
      byLevel: {
        esploratore: ['g1', 'g2', 'g4'],
        avventuriero: ['g1', 'g2', 'g3', 'g4'],
        maestro: ['g1', 'g2', 'g3', 'g4', 'g5'],
      },
      onSolved: () => G().setFlag('garden_story_seen'),
      after: () => [say('nori', 'Ogni giardino nasce da tanti piccoli incontri. Prova ancora: il prossimo gioco cambierà.')],
    },

    cave_letters: {
      id: 'cave_letters',
      type: 'letterPairs',
      speaker: 'nori',
      title: 'Le lettere nell’eco',
      context: 'L’eco confonde lettere speculari e suoni molto vicini.',
      instruction: 'Ascolta la parola e scegli la lettera che manca.',
      roundCount: { esploratore: 3, avventuriero: 5, maestro: 7 },
      rounds: [
        { id: 'c_bd', family: 'forma', pre: '', post: 'elfino', ans: 'd', opts: ['b', 'd'], word: 'delfino', clue: 'Salta tra le onde e comunica con molti suoni.', iconType: 'story', icon: 'current', hint: 'La d ha il tondo a sinistra e l’asta sale a destra.' },
        { id: 'c_pq', family: 'forma', pre: '', post: 'inna', ans: 'p', opts: ['p', 'q'], word: 'pinna', clue: 'Aiuta i pesci a nuotare e cambiare direzione.', iconType: 'story', icon: 'wait', hint: 'La p ha il tondo a destra e l’asta scende sotto la riga.' },
        { id: 'c_mn', family: 'forma', pre: '', post: 'ave', ans: 'n', opts: ['m', 'n'], word: 'nave', clue: 'Viaggia sull’acqua e può avere una vela.', iconType: 'story', icon: 'current', hint: 'La n ha un solo ponticello; la m ne ha due.' },
        { id: 'c_ae', family: 'forma', pre: '', post: 'lga', ans: 'a', opts: ['a', 'e'], word: 'alga', clue: 'È verde e ondeggia nella corrente.', iconType: 'item', icon: 'alga', hint: 'Qui serve la a, con il tondo chiuso e la gambetta a destra.' },
        { id: 'c_fv', family: 'suono', pre: '', post: 'ela', ans: 'v', opts: ['f', 'v'], word: 'vela', clue: 'Si gonfia con il vento e spinge una barca.', iconType: 'story', icon: 'current', hint: 'In vela la gola vibra: v-v-vela.' },
        { id: 'c_pb', family: 'suono', pre: '', post: 'arca', ans: 'b', opts: ['p', 'b'], word: 'barca', clue: 'Galleggia sull’acqua e porta persone.', iconType: 'story', icon: 'current', hint: 'In barca senti un piccolo scoppio con la voce: b-b-barca.' },
        { id: 'c_td', family: 'suono', pre: '', post: 'onno', ans: 't', opts: ['t', 'd'], word: 'tonno', clue: 'È un grande pesce che nuota veloce.', iconType: 'story', icon: 'wait', hint: 'Tonno comincia con un colpetto senza vibrazione: t-t-tonno.' },
      ],
      onSolved: () => G().setFlag('cave_letters_seen'),
      after: () => [say('nori', 'Hai separato lettere e suoni nell’eco. La pietra preparerà un’altra sfida.')],
    },

    cave_story: {
      id: 'cave_story',
      type: 'narrative',
      speaker: 'nori',
      title: 'Il viaggio di un eco',
      context: 'La pietra racconta come un piccolo suono attraversa la grotta.',
      instruction: 'Metti in ordine le tappe del viaggio dell’eco.',
      cards: [
        { id: 'e1', text: 'Una goccia cadde sulla pietra.', icon: 'bubble' },
        { id: 'e2', text: 'Nacque un suono piccolo e chiaro.', icon: 'wait' },
        { id: 'e3', text: 'Il suono seguì la corrente nella grotta.', icon: 'current' },
        { id: 'e4', text: 'Passò dietro le alghe e diventò più debole.', icon: 'kelp' },
        { id: 'e5', text: 'Infine tornò indietro come un eco.', icon: 'hide' },
      ],
      extra: [{ id: 'ex', text: 'Un pesciolino cercò la colazione.', icon: 'alga' }],
      byLevel: {
        esploratore: ['e1', 'e2', 'e5'],
        avventuriero: ['e1', 'e2', 'e3', 'e5'],
        maestro: ['e1', 'e2', 'e3', 'e4', 'e5'],
      },
      onSolved: () => G().setFlag('cave_story_seen'),
      after: () => [say('nori', 'L’eco ha ritrovato la strada. Torna alla pietra per una sfida diversa.')],
    },

    // 4. PAROLA CHE NON C'ENTRA: tre giochi, uno per ogni testimone del caso della marmellata
    odd_lilla: oddPuzzle('odd_lilla', 'lilla', 'Il cestino di Lilla',
      'Lilla ha messo nel cestino tante cose mescolate. In ogni gruppo ce n’è una che non c’entra.',
      { esploratore: ['mare', 'frutta'], avventuriero: ['mare', 'frutta', 'vestiti'], maestro: ['r_one', 's_m', 'vestiti'] },
      'clue_lilla',
      () => [say('lilla', 'Grazie! Ora mi ricordo: vicino al vasetto c’era una piccola scaglia luccicante.'), say('lilla', 'L’ho segnata sul tuo quaderno degli indizi.')]),
    odd_pino: oddPuzzle('odd_pino', 'pino', 'Lo scaffale di Pino',
      'Pino sta sistemando lo scaffale. Ci sono delle cose fuori posto.',
      { esploratore: ['cielo', 'scuola'], avventuriero: ['cielo', 'scuola', 'musica'], maestro: ['r_ino', 's_l', 'musica'] },
      'clue_pino',
      () => [say('pino', 'Che bello scaffale in ordine! Allora, la finestrella della dispensa è stretta stretta.'), say('pino', 'Io, con queste pinze, non ci passo. L’ho scritto sul tuo quaderno.')]),
    odd_rio: oddPuzzle('odd_rio', 'rio', 'La collezione di Rio',
      'Rio sta mettendo in ordine la sua collezione. Ogni gruppo ha una cosa che non c’entra.',
      { esploratore: ['viaggio', 'fattoria'], avventuriero: ['viaggio', 'fattoria', 'vestiti'], maestro: ['r_ano', 's_p', 'fattoria'] },
      'clue_rio',
      () => [say('rio', 'Evviva! Ora ricordo: di notte ho visto una piccola ombra nuotare veloce veloce.'), say('rio', 'Io nuoto piano piano, quindi non ero io! L’ho scritto sul quaderno.')]),

    // 5. INDAGINE: con i tre indizi si scopre chi è stato
    suspects: {
      id: 'suspects',
      type: 'suspects',
      speaker: 'tarta',
      title: 'Chi ha mangiato la marmellata?',
      context: 'Leggi gli indizi del tuo quaderno, uno alla volta. Poi scegli chi secondo te ha mangiato la marmellata.',
      instruction: 'Tocca il sospettato che secondo te è stato.',
      suspects: ['pino', 'rio', 'fiocco'],
      culprit: 'fiocco',
      why: 'Sì! Fiocco ha le scaglie, è piccolo e nuota veloce.',
      reasons: {
        pino: 'Pino ha le pinze e non passa dalla finestrella stretta. Rileggi gli indizi!',
        rio: 'Rio nuota piano piano, ma l’ombra era veloce. Rileggi gli indizi!',
      },
      onSolved: () => G().setFlag('caso_solved'),
      after: () => [
        say('tarta', 'Era Fiocco! Piccolo com’è, è passato dalla finestrella.'),
        say('fiocco', 'Scusa, Nonna Tarta! Avevo tanta fame dopo la grande paura e non volevo svegliare nessuno.'),
        say('tarta', 'Mi basta che la prossima volta tu chieda. Faremo un vasetto di marmellata in più per tutti!'),
        say('narr', 'Hai risolto il mistero! Il tuo quaderno degli indizi è completo.'),
      ],
    },

    // 6. RIME DI CONCHIGLIA: completare la filastrocca con la parola che fa rima
    rhymes: {
      id: 'rhymes',
      type: 'rhyme',
      speaker: 'rio',
      title: 'Le conchiglie che cantano',
      context: 'Le conchiglie cantano filastrocche, ma hanno dimenticato l’ultima parola. Trovala: deve finire con lo stesso suono della riga sopra.',
      instruction: 'Tocca la parola che completa la filastrocca. Con l’altoparlante puoi ascoltare ogni parola.',
      byLevel: { esploratore: ['cane', 'luna'], avventuriero: ['cane', 'mela', 'sole'], maestro: ['cuore', 'famiglia', 'cavallo'] },
      onSolved: () => G().setFlag('rime_done'),
      after: () => [
        say('rio', 'Che belle rime! Ora le conchiglie cantano di nuovo.'),
        say('rio', 'Grazie, piccolo esploratore. Con te le parole trovano sempre il loro posto.'),
      ],
    },
  };

  // Versione rigiocabile delle lettere del Giardino: condivide le parole, ma
  // non modifica l'ordine delle conchiglie della missione principale.
  L.PUZZLES.garden_letters = Object.assign({}, L.PUZZLES.current_letters, {
    id: 'garden_letters',
    title: 'Le lettere tra i coralli',
    context: 'Tra i rami dei coralli si nascondono lettere dalla forma o dal suono vicino.',
    onSolved: () => G().setFlag('garden_letters_seen'),
    after: () => [say('nori', 'Le lettere sono tornate al loro posto. La prossima sfida sarà diversa.')],
  });
})();

/* 20-art.js: tutta la grafica è disegnata con codice (asset provvisori ordinati e coerenti).
 * Ogni funzione disegna con l'origine (x, y) sul punto di appoggio a terra dell'oggetto. */
(function () {
  'use strict';
  const L = window.L;
  const TAU = L.TAU;
  const A = (L.Art = {});

  // ---- Utilità di disegno ----
  const ell = (c, x, y, rx, ry, fill, stroke, lw) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1;
      c.stroke();
    }
  };
  const shadow = (c, rx, ry, a) => ell(c, 0, 0, rx, ry, 'rgba(18,58,78,' + (a == null ? 0.2 : a) + ')');
  const lin = (c, x0, y0, x1, y1, stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  };
  const rad = (c, x, y, r0, r1, stops) => {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  };
  A.ell = ell;
  A.shadow = shadow;

  // ===========================================================================
  // POLPO (protagonista)
  // o: { t, face (1/-1), speed (0..1), vx, vy, tilt, lookx, looky, carry, stars, grab, gdx, gdy, scale }
  // ===========================================================================
  A.octopus = (c, x, y, o) => {
    const t = o.t || 0;
    const f = o.face || 1;
    const sp = L.clamp(o.speed || 0, 0, 1);
    const vx = o.vx || 0;
    const vy = o.vy || 0;
    const hover = 16 + Math.sin(t * 2.2) * 2.5;
    const s = o.scale || 1;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 24 - hover * 0.12, 9, 0.22);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const baseY = -hover + 6;

    // tentacoli
    for (let i = 0; i < 8; i++) {
      const k = (i - 3.5) / 3.5;
      const bx = k * 17;
      let px = bx;
      let py = baseY;
      const N = 7;
      for (let j = 1; j <= N; j++) {
        const u = j / N;
        const sway = Math.sin(t * 2.4 + i * 0.9 - u * 3.2) * (2.5 + 5 * u) * (1 + sp * 0.9);
        const nx = bx + k * u * 24 + sway - vx * u * 9 * sp;
        const ny = baseY + u * (hover * 0.9 + 8) + Math.sin(u * 3.1 + i) * 1.5 - vy * u * 4 * sp;
        c.strokeStyle = i % 2 ? '#E5775A' : '#EE8A68';
        c.lineWidth = 9 * (1 - u * 0.82) + 1.5;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(nx, ny);
        c.stroke();
        px = nx;
        py = ny;
      }
    }

    // tentacolo che afferra (animazione di raccolta)
    if (o.grab > 0) {
      const g = L.smooth(Math.min(1, o.grab));
      const gx = (o.gdx == null ? f : o.gdx) * g * 46;
      const gy = (o.gdy || 0) * g * 24;
      c.strokeStyle = '#EE8A68';
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(0, baseY + 2);
      c.quadraticCurveTo(gx * 0.5, baseY - 14, gx, baseY + gy + 10);
      c.stroke();
      ell(c, gx, baseY + gy + 10, 5, 5, '#FFB59A');
    }

    // testa
    const hy = -hover - 26;
    c.save();
    c.translate(0, hy);
    c.rotate(o.tilt || 0);
    c.beginPath();
    c.ellipse(0, 0, 27, 31, 0, 0, TAU);
    c.fillStyle = rad(c, -8, -12, 4, 36, [
      [0, '#FFC2A8'],
      [0.55, '#EE8A68'],
      [1, '#D5654A'],
    ]);
    c.fill();
    ell(c, -10, -18, 7, 4, 'rgba(255,255,255,.35)');
    [[-14, -20], [12, -22], [0, -26], [16, -10]].forEach((p) => ell(c, p[0], p[1], 2.4, 2.4, 'rgba(255,200,180,.7)'));
    // occhi
    const blink = t % 4.3 > 4.18 ? 0.12 : 1;
    const lx = (o.lookx == null ? f : o.lookx) * 2.2;
    const ly = (o.looky || 0) * 1.6;
    [-10, 10].forEach((ex) => {
      ell(c, ex, 5, 8.2, 9.5 * blink, '#FFFFFF', 'rgba(120,60,40,.35)', 1);
      if (blink > 0.5) {
        ell(c, ex + lx, 6 + ly, 4.4, 5, '#2B2A3A');
        ell(c, ex + lx - 1.3, 4 + ly, 1.6, 1.6, '#FFFFFF');
      }
    });
    ell(c, -18, 16, 5, 3.4, 'rgba(255,120,140,.35)');
    ell(c, 18, 16, 5, 3.4, 'rgba(255,120,140,.35)');
    c.strokeStyle = '#8A3F2E';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 15, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    // occhialini (2ª stella)
    if (o.stars >= 2) {
      c.strokeStyle = '#7A5A3A';
      c.lineWidth = 3;
      c.fillStyle = 'rgba(190,232,242,.45)';
      [-10, 10].forEach((ex) => {
        c.beginPath();
        c.arc(ex, -22, 9, 0, TAU);
        c.fill();
        c.stroke();
      });
      c.beginPath();
      c.moveTo(-26, -20);
      c.lineTo(-19, -22);
      c.moveTo(19, -22);
      c.lineTo(26, -20);
      c.stroke();
    }
    // Ricompensa del capitolo aggiuntivo: non cambia gli accessori originali.
    if (o.crown) {
      c.strokeStyle = '#F08AA8';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-16, -25);
      c.quadraticCurveTo(-12, -38, -7, -30);
      c.quadraticCurveTo(0, -46, 7, -30);
      c.quadraticCurveTo(12, -38, 16, -25);
      c.stroke();
      ell(c, -12, -35, 3, 3, '#FFD1E0');
      ell(c, 0, -42, 3.5, 3.5, '#F2C14E');
      ell(c, 12, -35, 3, 3, '#FFD1E0');
    }
    c.restore();

    // sciarpa (1ª stella)
    if (o.stars >= 1) {
      c.strokeStyle = '#F2C14E';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, hy + 14, 22, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();
      c.fillStyle = '#E0AA32';
      c.beginPath();
      c.moveTo(f * 12, hy + 32);
      c.lineTo(f * 24, hy + 30 + Math.sin(t * 3) * 2);
      c.lineTo(f * 18, hy + 46);
      c.closePath();
      c.fill();
    }

    // borsa da esploratore
    c.strokeStyle = '#8C5A36';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(f * 16, hy + 25);
    c.lineTo(-f * 18, hy + 38);
    c.stroke();
    c.save();
    c.translate(-f * 20, hy + 40);
    c.fillStyle = '#B9774B';
    c.beginPath();
    c.roundRect(-9, -7, 18, 15, 4);
    c.fill();
    c.fillStyle = '#9C5F39';
    c.beginPath();
    c.roundRect(-9, -7, 18, 7, 3);
    c.fill();
    if (o.stars >= 3) A.starShape(c, 0, 3, 5, 2.4, '#F2C14E');
    c.restore();

    // sasso trasportato
    if (o.carry) {
      c.strokeStyle = '#EE8A68';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-12, hy - 12);
      c.quadraticCurveTo(-24, hy - 30, -10, hy - 44);
      c.moveTo(12, hy - 12);
      c.quadraticCurveTo(24, hy - 30, 10, hy - 44);
      c.stroke();
      A.stone(c, 0, hy - 56, 1, true);
    }
    c.restore();
  };

  A.starShape = (c, x, y, R, r, fill) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r : R;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };

  // sasso liscio (da trasportare)
  A.stone = (c, x, y, s, floating) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (!floating) shadow(c, 18, 7, 0.2);
    c.translate(0, floating ? 0 : -12);
    c.beginPath();
    c.ellipse(0, 0, 17, 14, 0, 0, TAU);
    c.fillStyle = rad(c, -5, -6, 2, 22, [
      [0, '#D9DEE3'],
      [1, '#8E9CAA'],
    ]);
    c.fill();
    ell(c, -6, -6, 5, 3, 'rgba(255,255,255,.5)');
    c.restore();
  };

  // ===========================================================================
  // PERSONAGGI (animali marini)
  // ===========================================================================
  const npcCommon = (o) => ({ t: o.t || 0, f: o.face || 1, talk: o.talking ? 1 : 0 });

  // Nonna Tarta: tartaruga anziana con gli occhialini
  A.turtle = (c, x, y, o) => {
    const { t, f, talk } = npcCommon(o);
    const hover = 14 + Math.sin(t * 1.6) * 2.5;
    c.save();
    c.translate(x, y);
    shadow(c, 42, 13, 0.2);
    c.translate(0, -hover);
    c.scale(f, 1);
    c.lineCap = 'round';
    // pinne posteriori
    c.save();
    c.translate(-26, -8);
    c.rotate(0.5 + Math.sin(t * 2) * 0.1);
    ell(c, 0, 0, 16, 7, '#9DBF7E');
    c.restore();
    // coda
    c.fillStyle = '#9DBF7E';
    c.beginPath();
    c.moveTo(-42, -16);
    c.lineTo(-56, -10);
    c.lineTo(-42, -8);
    c.fill();
    // guscio
    c.beginPath();
    c.ellipse(0, -26, 45, 31, 0, Math.PI, TAU);
    c.bezierCurveTo(45, -4, -45, -4, -45, -26);
    c.fillStyle = lin(c, -40, -56, 40, 0, [
      [0, '#A8CB86'],
      [0.6, '#76A25F'],
      [1, '#587F4E'],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(60,100,60,.55)';
    c.lineWidth = 2;
    [[-20, -34, 0, -50], [20, -34, 0, -50], [-20, -34, -30, -20], [20, -34, 30, -20], [-20, -34, 0, -18], [20, -34, 0, -18]].forEach((p) => {
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(p[2], p[3]);
      c.stroke();
    });
    ell(c, 0, -10, 46, 6, '#F2D7A8');
    // pinna anteriore
    c.save();
    c.translate(18, -6);
    c.rotate(0.35 + Math.sin(t * 2.2) * 0.18);
    ell(c, 0, 0, 18, 7, '#A9C98B');
    c.restore();
    // testa
    ell(c, 44, -22, 15, 13, '#B6D18F');
    ell(c, 56, -19, 7, 6, '#B6D18F');
    ell(c, 47, -26, 3, 3.4, '#2B2A3A');
    c.strokeStyle = '#7A5A3A';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(47, -26, 6.5, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(55, -17, 4 + talk * 1.5, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    c.restore();
  };

  // Pino: granchio burbero ma buono
  A.crab = (c, x, y, o) => {
    const { t, talk } = npcCommon(o);
    c.save();
    c.translate(x, y);
    shadow(c, 40, 12, 0.2);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const by = -26 + Math.sin(t * 2) * 1.2;
    // zampe
    c.strokeStyle = '#C9503A';
    c.lineWidth = 4;
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 3; i++) {
        const ox = s * (14 + i * 9);
        c.beginPath();
        c.moveTo(ox, by + 6);
        c.lineTo(s * (24 + i * 11), by + 16 + Math.sin(t * 3 + i) * 1.5);
        c.lineTo(s * (28 + i * 12), -2);
        c.stroke();
      }
    });
    // chele
    [-1, 1].forEach((s) => {
      const open = 0.25 + Math.sin(t * 2.6 + (s > 0 ? 1 : 0)) * 0.12 + talk * 0.25;
      c.strokeStyle = '#D9604A';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(s * 30, by);
      c.lineTo(s * 46, by - 14 + Math.sin(t * 2 + s) * 2);
      c.stroke();
      c.save();
      c.translate(s * 50, by - 22 + Math.sin(t * 2 + s) * 2);
      c.rotate(s * -0.4);
      [-1, 1].forEach((p) => {
        c.save();
        c.rotate(p * open);
        ell(c, 0, -10, 6.5, 12, '#E4684F');
        c.restore();
      });
      c.restore();
    });
    // corpo
    c.beginPath();
    c.ellipse(0, by, 34, 22, 0, 0, TAU);
    c.fillStyle = rad(c, -10, by - 10, 3, 40, [
      [0, '#F28C72'],
      [0.6, '#E4684F'],
      [1, '#C9503A'],
    ]);
    c.fill();
    [[-14, -6], [10, -10], [18, 2], [-4, 6]].forEach((p) => ell(c, p[0], by + p[1], 2.6, 2.6, 'rgba(255,200,170,.6)'));
    // occhi su steli
    [-1, 1].forEach((s) => {
      c.strokeStyle = '#E4684F';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(s * 10, by - 16);
      c.lineTo(s * 12, by - 31);
      c.stroke();
      ell(c, s * 12, by - 34, 6.5, 6.5, '#FFFFFF');
      ell(c, s * 12 + 1, by - 33, 3, 3, '#2B2A3A');
    });
    // sopracciglia imbronciate e bocca
    c.strokeStyle = '#7A2E22';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-18, by - 44);
    c.lineTo(-6, by - 40);
    c.moveTo(18, by - 44);
    c.lineTo(6, by - 40);
    c.stroke();
    c.beginPath();
    c.arc(0, by + 12, 6, 1.15 * Math.PI, 1.85 * Math.PI);
    c.stroke();
    c.restore();
  };

  // Lilla: medusa luminosa e sognante
  A.jelly = (c, x, y, o) => {
    const { t } = npcCommon(o);
    const hover = 52 + Math.sin(t * 1.3) * 6;
    const pulse = 1 + Math.sin(t * 2) * 0.06;
    c.save();
    c.translate(x, y);
    shadow(c, 26 - Math.sin(t * 1.3) * 2, 9, 0.16);
    c.translate(0, -hover);
    c.lineCap = 'round';
    ell(c, 0, -14, 64, 64, null);
    c.fillStyle = rad(c, 0, -14, 4, 70, [
      [0, 'rgba(250,200,240,.55)'],
      [1, 'rgba(250,200,240,0)'],
    ]);
    c.beginPath();
    c.arc(0, -14, 70, 0, TAU);
    c.fill();
    // tentacoli
    for (let i = 0; i < 6; i++) {
      const bx = -22 + i * 8.8;
      c.strokeStyle = 'rgba(214,170,240,.75)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(bx, 4);
      for (let j = 1; j <= 8; j++) c.lineTo(bx + Math.sin(t * 2.2 + i + j * 0.7) * (2 + j * 0.8), 4 + j * 6);
      c.stroke();
    }
    // braccia orali
    for (let i = 0; i < 3; i++) {
      const bx = -10 + i * 10;
      c.strokeStyle = 'rgba(245,175,225,.85)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(bx, 2);
      for (let j = 1; j <= 6; j++) c.lineTo(bx + Math.sin(t * 1.8 + i * 2 + j * 0.9) * (3 + j), 2 + j * 6);
      c.stroke();
    }
    // campana
    c.save();
    c.scale(pulse, 1 / pulse);
    c.beginPath();
    c.moveTo(-34, 4);
    c.bezierCurveTo(-36, -46, 36, -46, 34, 4);
    for (let i = 0; i < 6; i++) {
      const sx = 34 - i * (68 / 6);
      c.quadraticCurveTo(sx - 5.7, 11, sx - 11.3, 4);
    }
    c.closePath();
    c.fillStyle = lin(c, 0, -40, 0, 8, [
      [0, 'rgba(250,205,232,.96)'],
      [1, 'rgba(200,170,245,.9)'],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 2;
    c.stroke();
    ell(c, -12, -26, 9, 4, 'rgba(255,255,255,.45)');
    [[-14, -12], [8, -18], [16, -8], [-2, -6]].forEach((p) => ell(c, p[0], p[1], 2.4, 2.4, 'rgba(255,255,255,.55)'));
    // faccia
    ell(c, -9, -6, 2.8, 3.4, '#4A3560');
    ell(c, 9, -6, 2.8, 3.4, '#4A3560');
    c.strokeStyle = '#4A3560';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, -2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    ell(c, -16, -1, 4, 2.6, 'rgba(255,120,160,.4)');
    ell(c, 16, -1, 4, 2.6, 'rgba(255,120,160,.4)');
    c.restore();
    c.restore();
  };

  // Rio: cavalluccio marino
  A.seahorse = (c, x, y, o) => {
    const { t, f, talk } = npcCommon(o);
    const hover = 8 + Math.sin(t * 1.7) * 3;
    c.save();
    c.translate(x, y);
    shadow(c, 20, 7, 0.18);
    c.translate(0, -hover);
    c.scale(f, 1);
    c.lineCap = 'round';
    const pts = [[10, -88], [5, -76], [0, -62], [5, -48], [8, -34], [2, -20], [-8, -13], [-13, -4], [-7, 3]];
    const sw = (i) => Math.sin(t * 2 + i * 0.6) * (i * 0.5);
    // pinna dorsale
    c.save();
    c.translate(-8, -56 + sw(3));
    c.rotate(Math.sin(t * 6) * 0.12);
    c.fillStyle = 'rgba(255,214,120,.85)';
    c.beginPath();
    c.moveTo(0, -12);
    c.quadraticCurveTo(-22, 0, 0, 14);
    c.closePath();
    c.fill();
    c.restore();
    // corpo
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k <= 4; k++) {
        const u = k / 5;
        const px = L.lerp(pts[i][0], pts[i + 1][0], u) + sw(i + u);
        const py = L.lerp(pts[i][1], pts[i + 1][1], u);
        const r = 12 - (i + u) * 1.25;
        ell(c, px, py, Math.max(3, r), Math.max(3, r), i < 5 ? '#F2B84B' : '#E9A23B');
      }
    }
    // pancia a righe
    c.strokeStyle = 'rgba(255,240,200,.8)';
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(8 + sw(i + 2), -66 + i * 9, 6 - i * 0.4, -0.4, 1.1);
      c.stroke();
    }
    // testa e muso
    c.save();
    c.translate(12, -88);
    c.rotate(0.08);
    ell(c, 0, 0, 12, 11, '#F2B84B');
    ell(c, 13, 3, 11, 4, '#F2B84B');
    ell(c, 4, -3, 3.6, 3.8, '#FFFFFF');
    ell(c, 5, -3, 1.8, 2, '#2B2A3A');
    c.strokeStyle = '#8A4A22';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(11, 6, 3 + talk, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    [-8, -3, 2].forEach((k) => ell(c, k, -11, 2.4, 3.2, '#E08A32'));
    c.restore();
    c.restore();
  };

  // Fiocco: pesciolino timido
  A.fish = (c, x, y, o) => {
    const { t, f } = npcCommon(o);
    const hover = 30 + Math.sin(t * 2.4) * 4;
    c.save();
    c.translate(x, y);
    shadow(c, 14, 5, 0.15);
    c.translate(0, -hover);
    c.scale(f, 1);
    const wag = Math.sin(t * 9) * 4;
    c.fillStyle = '#F2893C';
    c.beginPath();
    c.moveTo(-12, 0);
    c.lineTo(-26, -9 + wag);
    c.lineTo(-26, 9 + wag);
    c.closePath();
    c.fill();
    ell(c, 0, 0, 17, 11, '#F6A04D');
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.fillRect(-4, -10, 4, 20);
    ell(c, 8, -3, 3.4, 3.6, '#FFFFFF');
    ell(c, 9, -3, 1.8, 2, '#2B2A3A');
    ell(c, -2, -12, 7, 3.4, '#F2893C');
    c.strokeStyle = '#8A4A22';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(12, 3, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    c.restore();
  };

  // ===========================================================================
  // SCENOGRAFIA
  // ===========================================================================

  // Casa a forma di conchiglia
  A.house = (c, x, y, o) => {
    const s = o.s || 1;
    const pal =
      o.tint === 'powder'
        ? ['#E3EEF6', '#B6CEE0', '#86A6C0']
        : o.tint === 'pearl'
        ? ['#F4F2EC', '#D9DCE1', '#AEB7C2']
        : ['#FDE8D6', '#F4C3A4', '#DB9C7E'];
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 104, 34, 0.2);
    c.beginPath();
    c.moveTo(-90, 0);
    c.bezierCurveTo(-98, -72, -62, -152, 0, -158);
    c.bezierCurveTo(62, -152, 98, -72, 90, 0);
    c.bezierCurveTo(60, 18, -60, 18, -90, 0);
    c.closePath();
    c.fillStyle = lin(c, -90, 0, 90, 0, [
      [0, pal[2]],
      [0.35, pal[0]],
      [0.7, pal[1]],
      [1, pal[2]],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(120,80,60,.22)';
    c.lineWidth = 3;
    for (let k = -4; k <= 4; k++) {
      c.beginPath();
      c.moveTo(k * 3, -150);
      c.quadraticCurveTo(k * 16, -80, k * 20, 8);
      c.stroke();
    }
    // spirale in cima
    c.strokeStyle = pal[2];
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, -160, 10, 0, 1.6 * Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(0, -160, 4, 0.5, 2 * Math.PI);
    c.stroke();
    // porta
    c.beginPath();
    c.moveTo(-20, 6);
    c.lineTo(-20, -40);
    c.quadraticCurveTo(0, -68, 20, -40);
    c.lineTo(20, 6);
    c.closePath();
    c.fillStyle = '#2E5C6E';
    c.fill();
    c.strokeStyle = pal[2];
    c.lineWidth = 4;
    c.stroke();
    ell(c, 0, 0, 20, 5, 'rgba(255,230,190,.35)');
    // finestrella
    ell(c, -56, -72, 11, 11, '#FFF4D6', pal[2], 4);
    ell(c, 56, -72, 11, 11, '#FFF4D6', pal[2], 4);
    if (o.flag) {
      c.fillStyle = '#EE8A68';
      c.beginPath();
      c.moveTo(0, -172);
      c.lineTo(24, -178);
      c.lineTo(0, -184);
      c.fill();
    }
    c.restore();
  };

  // Corallo ramificato (forma generata una volta sola da un seme)
  const genCoral = (seed) => {
    const r = L.seeded(seed);
    const out = [];
    const grow = (x0, y0, ang, len, w, depth) => {
      const x1 = x0 + Math.cos(ang) * len;
      const y1 = y0 + Math.sin(ang) * len;
      out.push({ x0, y0, x1, y1, w });
      if (depth <= 0) return;
      const n = 2 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) grow(x1, y1, ang + (r() - 0.5) * 1.3, len * (0.68 + r() * 0.12), w * 0.72, depth - 1);
    };
    const n = 3;
    for (let i = 0; i < n; i++) grow((i - 1) * 8, 0, -Math.PI / 2 + (i - 1) * 0.35 + (r() - 0.5) * 0.2, 26 + r() * 12, 8, 3);
    return out;
  };
  const CORAL_COL = { pink: '#F08A8F', orange: '#F4A261', purple: '#B58BC9', teal: '#6BC5B0' };
  A.coral = (c, x, y, o) => {
    if (!o._b) o._b = genCoral(o.seed || 1);
    const s = o.s || 1;
    const col = CORAL_COL[o.hue] || CORAL_COL.pink;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 26, 9, 0.18);
    c.lineCap = 'round';
    c.strokeStyle = col;
    const sway = Math.sin((o.t || 0) * 1.1 + (o.seed || 0)) * 1.2;
    o._b.forEach((b) => {
      c.lineWidth = b.w;
      c.beginPath();
      c.moveTo(b.x0, b.y0);
      c.lineTo(b.x1 + sway * (-b.y1 / 60), b.y1);
      c.stroke();
      if (b.w < 3) ell(c, b.x1 + sway * (-b.y1 / 60), b.y1, 2.6, 2.6, 'rgba(255,255,255,.55)');
    });
    c.restore();
  };

  // Alghe alte che ondeggiano
  A.kelp = (c, x, y, o) => {
    const s = o.s || 1;
    const n = o.n || 3;
    const t = o.t || 0;
    if (!o._kelp || o._kelp.length !== n) {
      const rand = L.seeded(o.seed || 7);
      o._kelp = Array.from({ length: n }, (_, i) => ({
        height: 0.8 + rand() * 0.45,
        phase: rand() * 6,
        width: 7 + rand() * 4,
        green: i % 2 ? '#3F9E6A' : '#4FB07A',
      }));
    }
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 20 + n * 4, 8, 0.15);
    for (let i = 0; i < n; i++) {
      const blade = o._kelp[i];
      const bx = (i - (n - 1) / 2) * 14;
      const h = (o.h || 120) * blade.height;
      const ph = blade.phase;
      const w = blade.width;
      c.beginPath();
      const N = 8;
      for (let j = 0; j <= N; j++) {
        const u = j / N;
        const sw = Math.sin(t * 1.2 + ph + u * 2.8) * (3 + 11 * u) * (o.sway == null ? 1 : o.sway);
        const px = bx + sw;
        const py = -u * h;
        const ww = w * (1 - u * 0.75);
        if (j === 0) c.moveTo(px - ww, py);
        else c.lineTo(px - ww, py);
      }
      for (let j = N; j >= 0; j--) {
        const u = j / N;
        const sw = Math.sin(t * 1.2 + ph + u * 2.8) * (3 + 11 * u) * (o.sway == null ? 1 : o.sway);
        c.lineTo(bx + sw + w * (1 - u * 0.75), -u * h);
      }
      c.closePath();
      c.fillStyle = lin(c, 0, 0, 0, -h, [
        [0, '#2F7F57'],
        [1, blade.green],
      ]);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(bx + Math.sin(t * 1.2 + ph) * 3 * (o.sway == null ? 1 : o.sway), 0);
      for (let j = 1; j <= N; j++) {
        const u = j / N;
        const sw = Math.sin(t * 1.2 + ph + u * 2.8) * (3 + 11 * u) * (o.sway == null ? 1 : o.sway);
        c.lineTo(bx + sw, -u * h);
      }
      c.stroke();
    }
    c.restore();
  };

  // Roccia irregolare
  A.rock = (c, x, y, o) => {
    const s = o.s || 1;
    if (!o._p) {
      const r = L.seeded(o.seed || 3);
      o._p = [];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const k = 0.78 + r() * 0.32;
        o._p.push([Math.cos(a) * 34 * k, Math.sin(a) * 22 * k - 18]);
      }
    }
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 38, 12, 0.2);
    c.beginPath();
    o._p.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    c.fillStyle = o.light ? (o.warm ? '#A9947D' : '#8FA2B3') : lin(c, -20, -44, 24, 6, [
      [0, o.warm ? '#C9B59E' : '#B7C4D0'],
      [1, o.warm ? '#8F7A66' : '#6F8294'],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(40,60,80,.25)';
    c.lineWidth = 2;
    c.stroke();
    ell(c, -8, -28, 10, 5, 'rgba(255,255,255,.28)');
    if (o.moss) {
      ell(c, 10, -34, 13, 5, '#7CB77B');
      ell(c, -14, -34, 8, 3.6, '#8CC48A');
    }
    c.restore();
  };

  // Anemone di mare
  A.anemone = (c, x, y, o) => {
    const t = o.t || 0;
    const col = o.hue === 'teal' ? ['#6BC5B0', '#C8F3E6'] : ['#F08AA8', '#FFD1E0'];
    c.save();
    c.translate(x, y);
    shadow(c, 22, 8, 0.18);
    ell(c, 0, -5, 15, 9, '#B58B7A');
    c.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const bx = (i - 5) * 3.2;
      const lean = (i - 5) * 3;
      const sw = Math.sin(t * 1.8 + i) * 4;
      c.strokeStyle = col[0];
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(bx, -8);
      c.quadraticCurveTo(bx + lean * 0.6 + sw * 0.5, -22, bx + lean + sw, -34 - Math.abs(i - 5) * -1.4);
      c.stroke();
      ell(c, bx + lean + sw, -34 + Math.abs(i - 5) * 1.4, 2.6, 2.6, col[1]);
    }
    c.restore();
  };

  // Sfiato di bolle: un piccolo cumulo di sassi che emette bollicine
  A.vent = (c, x, y, o) => {
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 26, 9, 0.18);
    c.beginPath();
    c.ellipse(0, -8, 20, 12, 0, 0, TAU);
    c.fillStyle = o.light ? '#8FA2B3' : lin(c, -20, -20, 20, 0, [
      [0, '#B7C4D0'],
      [1, '#7A8DA0'],
    ]);
    c.fill();
    ell(c, 0, -14, 8, 3.4, '#3D566A');
    const bubbleCount = o.light ? 3 : 6;
    for (let i = 0; i < bubbleCount; i++) {
      const p = (t * 0.35 + i / bubbleCount) % 1;
      const bx = Math.sin(p * 9 + i * 2) * 8 * p;
      const by = -16 - p * 90;
      const rr = 2.2 + (1 - p) * 2 + (i % 3);
      c.globalAlpha = Math.min(1, (1 - p) * 1.6);
      ell(c, bx, by, rr, rr, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.85)', 1.3);
    }
    c.globalAlpha = 1;
    c.restore();
  };

  // Officina: tavolo di pietra con un grande calderone a forma di conchiglia
  A.workshop = (c, x, y, o) => {
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 84, 26, 0.2);
    // sostegni
    [-50, 50].forEach((sx) => {
      c.fillStyle = lin(c, sx - 14, -40, sx + 14, 0, [
        [0, '#C7B7A3'],
        [1, '#8E7D69'],
      ]);
      c.beginPath();
      c.roundRect(sx - 14, -44, 28, 46, 6);
      c.fill();
    });
    // piano
    c.fillStyle = lin(c, 0, -62, 0, -38, [
      [0, '#E8DCC8'],
      [1, '#B9A78F'],
    ]);
    c.beginPath();
    c.roundRect(-84, -62, 168, 22, 8);
    c.fill();
    // erbe appese
    c.strokeStyle = '#5E7A4E';
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const hx = -70 + i * 18;
      c.beginPath();
      c.moveTo(hx, -110);
      c.lineTo(hx + Math.sin(t * 1.3 + i) * 2, -84 - (i % 2) * 8);
      c.stroke();
      ell(c, hx + Math.sin(t * 1.3 + i) * 2, -80 - (i % 2) * 8, 4, 8, i % 2 ? '#7FB06E' : '#A0C77C');
    }
    c.strokeStyle = '#8E7D69';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-76, -110);
    c.lineTo(76, -110);
    c.stroke();
    // calderone-conchiglia
    c.save();
    c.translate(0, -62);
    c.beginPath();
    c.moveTo(-34, 0);
    c.bezierCurveTo(-42, -34, -18, -54, 6, -50);
    c.bezierCurveTo(34, -46, 42, -20, 34, 0);
    c.closePath();
    c.fillStyle = lin(c, -34, -50, 34, 0, [
      [0, '#FBE3D0'],
      [1, '#E3A98A'],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(150,90,70,.35)';
    c.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      c.beginPath();
      c.moveTo(k * 6, -48);
      c.quadraticCurveTo(k * 11, -22, k * 12, -2);
      c.stroke();
    }
    ell(c, 0, -46, 22, 6, '#7FD6C9', '#B8EDE4', 2);
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.6 + i / 3) % 1;
      c.globalAlpha = 1 - p;
      ell(c, -8 + i * 8, -50 - p * 26, 3 + p * 2, 3 + p * 2, 'rgba(255,255,255,.4)', 'rgba(255,255,255,.9)', 1.2);
    }
    c.globalAlpha = 1;
    c.restore();
    // boccette
    [[58, '#E9A0C8'], [70, '#9ED8C8']].forEach((b, i) => {
      c.fillStyle = 'rgba(230,246,250,.9)';
      c.beginPath();
      c.roundRect(b[0] - 7, -86 + i * 4, 14, 24 - i * 4, 5);
      c.fill();
      c.fillStyle = b[1];
      c.beginPath();
      c.roundRect(b[0] - 6, -78 + i * 4, 12, 15 - i * 4, 4);
      c.fill();
    });
    c.restore();
  };

  // Cartello di legno di mare
  A.sign = (c, x, y, o) => {
    c.save();
    c.translate(x, y);
    shadow(c, 22, 8, 0.18);
    c.fillStyle = '#9C7B5A';
    c.beginPath();
    c.roundRect(-4, -78, 8, 80, 3);
    c.fill();
    c.fillStyle = '#C9A67C';
    c.beginPath();
    c.roundRect(-52, -100, 104, 34, 8);
    c.fill();
    c.strokeStyle = '#8A6A48';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#4A3322';
    c.font = '700 14px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(o.text || 'Foresta', -4, -78);
    c.fillStyle = '#4A3322';
    c.beginPath();
    c.moveTo(36, -90);
    c.lineTo(46, -83);
    c.lineTo(36, -76);
    c.closePath();
    c.fill();
    c.restore();
  };

  // Arco di conchiglie che segna il passaggio tra le aree
  A.arch = (c, x, y, o) => {
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 70, 20, 0.12);
    [-52, 52].forEach((sx) => {
      c.fillStyle = lin(c, sx - 12, -90, sx + 12, 0, [
        [0, '#FBE3D0'],
        [1, '#D99C7E'],
      ]);
      c.beginPath();
      c.roundRect(sx - 12, -96, 24, 98, 10);
      c.fill();
      for (let i = 0; i < 4; i++) ell(c, sx, -80 + i * 22, 8, 5, 'rgba(255,255,255,.35)');
    });
    c.strokeStyle = '#E8B596';
    c.lineWidth = 16;
    c.beginPath();
    c.arc(0, -96, 52, Math.PI, TAU);
    c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ell(c, Math.cos(a) * 52, -96 + Math.sin(a) * 52, 6, 6, i % 2 ? '#F4A4B0' : '#FFFFFF');
    }
    c.strokeStyle = '#5FAF7F';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-52 + i * 4, -90);
      c.lineTo(-52 + i * 4 + Math.sin(t * 1.4 + i) * 2, -64 + i * 3);
      c.stroke();
    }
    c.restore();
  };

  // Cancello di alghe intrecciate. open: 0 (chiuso) .. 1 (aperto)
  A.gate = (c, x, y, o) => {
    const t = o.t || 0;
    const open = o.open || 0;
    const w = o.w || 4.2; // in tasselli: lunghezza lungo l'asse y del mondo
    c.save();
    c.translate(x, y);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5;
      const sx = u * w * L.TW * 0.98;
      const sy = u * w * L.TH * 0.98 * -1;
      const h = (130 - open * 118) * (0.85 + ((i * 37) % 10) / 40);
      if (h < 6) continue;
      c.save();
      c.translate(sx, sy + 12);
      c.fillStyle = lin(c, 0, 0, 0, -h, [
        [0, '#2F7F57'],
        [1, '#58B882'],
      ]);
      c.beginPath();
      const sw = Math.sin(t * 1.4 + i) * 4 * (1 - open);
      c.moveTo(-8, 0);
      c.quadraticCurveTo(-8 + sw, -h * 0.5, sw, -h);
      c.quadraticCurveTo(8 + sw, -h * 0.5, 8, 0);
      c.closePath();
      c.fill();
      c.restore();
    }
    // nodo centrale
    if (open < 0.9) {
      c.globalAlpha = 1 - open;
      ell(c, 0, -52, 9, 9, '#E9B05F', '#B5823A', 2);
      c.globalAlpha = 1;
    }
    c.restore();
  };

  // Pedana di pietra con cavità rotonda
  A.plate = (c, x, y, o) => {
    const p = o.pressed ? 1 : 0;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.55);
    ell(c, 0, 4, 40, 34, 'rgba(18,58,78,.18)');
    ell(c, 0, 0, 38, 32, '#B8C3CD', '#7F8E9C', 3);
    ell(c, 0, p * 2, 27, 22, p ? '#8FC9BE' : '#8E9CAA', '#6B7B89', 3);
    if (p) ell(c, 0, 0, 14, 11, 'rgba(255,255,255,.4)');
    c.restore();
    if (!p) {
      c.save();
      c.translate(x, y);
      c.strokeStyle = 'rgba(255,255,255,.55)';
      c.setLineDash([5, 6]);
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 0, 44, 25, 0, 0, TAU);
      c.stroke();
      c.restore();
    }
  };

  // Scoglio a forma di ventaglio (la "conchiglia gigante")
  A.fanRock = (c, x, y, o) => {
    c.save();
    c.translate(x, y);
    shadow(c, 46, 14, 0.2);
    c.beginPath();
    c.moveTo(0, -4);
    c.arc(0, -4, 56, Math.PI * 1.08, Math.PI * 1.92);
    c.closePath();
    c.fillStyle = lin(c, -50, -60, 50, 0, [
      [0, '#E3D2C6'],
      [1, '#A88F88'],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(110,80,80,.35)';
    c.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 1.08 + (i / 7) * Math.PI * 0.84;
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(Math.cos(a) * 56, -4 + Math.sin(a) * 56);
      c.stroke();
    }
    ell(c, 0, -2, 14, 6, '#8E7A74');
    c.restore();
  };

  // Conchiglia musicale del Giardino dei Coralli.
  const CURRENT_COLORS = { coral: '#EE8A68', gold: '#F2C14E', teal: '#56B8AE' };
  // Schiarisce o scurisce un colore "#RRGGBB" mescolandolo con un altro colore.
  const shellTone = (hex, to, t) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return 'rgb(' + ch.map((v, i) => Math.round(v + (to[i] - v) * t)).join(',') + ')';
  };
  // Stessa forma della conchiglia degli oggetti, ma tutta del colore indicato.
  const tintedShell = (c, col) => {
    c.save();
    c.translate(0, -20);
    c.scale(1.25, 1.25);
    c.beginPath();
    c.moveTo(0, 15);
    c.arc(0, 15, 27, Math.PI * 1.15, Math.PI * 1.85);
    c.closePath();
    c.fillStyle = lin(c, -20, -12, 20, 14, [
      [0, shellTone(col, [255, 255, 255], 0.5)],
      [1, col],
    ]);
    c.fill();
    c.strokeStyle = shellTone(col, [40, 40, 60], 0.35);
    c.lineWidth = 1.8;
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 1.15 + (i / 5) * Math.PI * 0.7;
      c.beginPath();
      c.moveTo(0, 15);
      c.lineTo(Math.cos(a) * 27, 15 + Math.sin(a) * 27);
      c.stroke();
    }
    c.fillStyle = col;
    c.fillRect(-6, 14, 12, 4);
    c.restore();
  };
  A.currentShell = (c, x, y, o) => {
    const col = CURRENT_COLORS[o.color] || CURRENT_COLORS.teal;
    const pulse = 1 + Math.sin((o.t || 0) * 3) * 0.06;
    c.save();
    c.translate(x, y);
    shadow(c, 28, 9, 0.18);
    c.scale(pulse, pulse);
    ell(c, 0, -22, o.active ? 30 : 24, o.active ? 20 : 15, o.active ? col + '55' : 'rgba(255,255,255,.18)');
    if (o.plain) {
      // Conchiglia dei giochi del giardino: resta rosa, con il pallino.
      A.item(c, 'conchiglia', 0, -20, 1.25);
      ell(c, 0, -22, 6, 6, col, '#FFFFFF', 1.5);
    } else {
      // Conchiglie della melodia: tutta la conchiglia ha il colore da seguire.
      tintedShell(c, col);
    }
    if (o.active) {
      A.starShape(c, -21, -46, 4, 1.8, '#FFFFFF');
      A.starShape(c, 22, -39, 3.5, 1.5, '#FFFFFF');
    }
    c.restore();
  };

  // Giardino spento / risvegliato dalla Pozione dell’Armonia.
  A.harmonyReef = (c, x, y, o) => {
    if (!o._corals) {
      o._corals = [
        { dx: -34, dy: 0, hue: 'pink', s: 1.25, seed: 201 },
        { dx: 5, dy: 3, hue: 'orange', s: 1.5, seed: 207 },
        { dx: 38, dy: 0, hue: 'teal', s: 1.15, seed: 213 },
      ];
    }
    c.save();
    if (!o.restored) {
      c.filter = 'grayscale(1)';
      c.globalAlpha = 0.58;
    }
    o._corals.forEach((part) => {
      part.t = o.t;
      A.coral(c, x + part.dx, y + part.dy, part);
    });
    c.restore();
    if (o.restored) {
      c.save();
      c.translate(x, y - 70);
      for (let i = 0; i < 4; i++) {
        const a = (o.t || 0) * 0.8 + i * 1.7;
        A.starShape(c, Math.cos(a) * 44, Math.sin(a * 1.3) * 24, 4, 1.7, '#FFFFFF');
      }
      c.restore();
    }
  };

  A.echoStone = (c, x, y, o) => {
    if (!o._rock) o._rock = { s: 1.25, seed: 303, moss: true, light: true };
    A.rock(c, x, y, o._rock);
    c.save();
    c.translate(x, y - 55);
    c.strokeStyle = '#8ED9DF';
    c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = 0.35 + i * 0.2;
      c.beginPath();
      c.arc(0, 0, 16 + i * 12 + Math.sin((o.t || 0) * 2) * 2, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.restore();
  };

  // Cespuglio di alghe fitte con due occhi che sbirciano
  A.thicket = (c, x, y, o) => {
    const t = o.t || 0;
    if (!o._kelpArt) o._kelpArt = { n: 5, h: 70, seed: 21, s: 1.1, sway: 0.5 };
    o._kelpArt.t = t;
    A.kelp(c, x, y, o._kelpArt);
    c.save();
    c.translate(x, y - 40);
    const open = (t % 5.5 > 5.2 ? 0.2 : 1) * (o.shy ? 1 : 0.0);
    if (open > 0) {
      ell(c, -7, 0, 4, 5 * open, '#FFFFFF');
      ell(c, 7, 0, 4, 5 * open, '#FFFFFF');
      ell(c, -6, 1, 2, 2.4 * open, '#2B2A3A');
      ell(c, 8, 1, 2, 2.4 * open, '#2B2A3A');
    }
    c.restore();
  };

  // Masso della frana. lift: 0..1 (si solleva con le bolle e svanisce)
  A.boulder = (c, x, y, o) => {
    const lift = o.lift || 0;
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    if (lift < 1) {
      shadow(c, 70 * (1 - lift * 0.5), 20, 0.22 * (1 - lift));
      c.save();
      c.globalAlpha = 1 - L.smooth(Math.max(0, (lift - 0.6) / 0.4));
      c.translate(Math.sin(t * 30) * lift * 2, -lift * 170);
      c.beginPath();
      c.moveTo(-64, 0);
      c.bezierCurveTo(-76, -60, -34, -112, 8, -108);
      c.bezierCurveTo(56, -104, 78, -50, 62, 0);
      c.closePath();
      c.fillStyle = lin(c, -50, -110, 50, 4, [
        [0, '#C9B59E'],
        [1, '#85705C'],
      ]);
      c.fill();
      c.strokeStyle = 'rgba(60,40,30,.35)';
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.moveTo(-10, -100);
      c.lineTo(2, -70);
      c.lineTo(-14, -48);
      c.lineTo(0, -20);
      c.stroke();
      ell(c, -26, -76, 16, 7, 'rgba(255,255,255,.22)');
      c.restore();
      [[-80, -4, 12], [76, -2, 10], [-92, 6, 8]].forEach((p) => A.rock(c, p[0], p[1], { s: p[2] / 22, seed: p[0] + 9, warm: true }));
    }
    // bolle che sollevano il masso
    if (lift > 0 && lift < 1) {
      for (let i = 0; i < 14; i++) {
        const p = (t * 1.1 + i / 14) % 1;
        const bx = Math.sin(i * 12.3) * 62;
        c.globalAlpha = (1 - p) * 0.9;
        ell(c, bx, -p * 150, 4 + (i % 4) * 2, 4 + (i % 4) * 2, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.95)', 1.5);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  };

  // Piccolo mucchio di sassolini (decorazione)
  A.pebbles = (c, x, y, o) => {
    c.save();
    c.translate(x, y);
    [[-12, 0, 8], [2, 3, 10], [14, -1, 7]].forEach((p) => ell(c, p[0], p[1], p[2], p[2] * 0.6, '#C4CDD6', '#9AA7B4', 1.4));
    c.restore();
  };

  // ===========================================================================
  // ICONE: ingredienti, miscele, stella
  // ===========================================================================
  A.item = (c, id, x, y, s) => {
    s = s || 1;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    switch (id) {
      case 'alga':
        [[-9, '#3F9E6A'], [0, '#58B882'], [9, '#2F8A5C']].forEach((b, i) => {
          c.strokeStyle = b[1];
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(b[0], 16);
          c.bezierCurveTo(b[0] - 9, 4, b[0] + 9, -6, b[0] + (i - 1) * 4, -17);
          c.stroke();
        });
        break;
      case 'spugna':
        c.beginPath();
        c.roundRect(-16, -12, 32, 26, 11);
        c.fillStyle = lin(c, -16, -12, 16, 14, [
          [0, '#FFE27A'],
          [1, '#E8B93E'],
        ]);
        c.fill();
        [[-7, -3, 3.2], [6, -5, 2.6], [1, 5, 3.4], [-8, 7, 2.2], [9, 6, 2.6]].forEach((p) => ell(c, p[0], p[1], p[2], p[2], '#C99A2A'));
        break;
      case 'sabbia':
        c.beginPath();
        c.moveTo(-18, 14);
        c.quadraticCurveTo(-4, -16, 0, -14);
        c.quadraticCurveTo(6, -14, 18, 14);
        c.closePath();
        c.fillStyle = lin(c, 0, -14, 0, 14, [
          [0, '#F5E3BC'],
          [1, '#E2C48C'],
        ]);
        c.fill();
        [[-4, -2], [5, 5], [-9, 8], [8, -1]].forEach((p) => ell(c, p[0], p[1], 1.6, 1.6, '#FFFDF2'));
        break;
      case 'conchiglia':
        c.beginPath();
        c.moveTo(0, 15);
        c.arc(0, 15, 27, Math.PI * 1.15, Math.PI * 1.85);
        c.closePath();
        c.fillStyle = lin(c, -20, -12, 20, 14, [
          [0, '#FFD3DC'],
          [1, '#F0929F'],
        ]);
        c.fill();
        c.strokeStyle = 'rgba(160,70,90,.5)';
        c.lineWidth = 1.8;
        for (let i = 0; i < 6; i++) {
          const a = Math.PI * 1.15 + (i / 5) * Math.PI * 0.7;
          c.beginPath();
          c.moveTo(0, 15);
          c.lineTo(Math.cos(a) * 27, 15 + Math.sin(a) * 27);
          c.stroke();
        }
        c.fillStyle = '#F0929F';
        c.fillRect(-6, 14, 12, 4);
        break;
      case 'stella':
        A.starShape(c, 0, 1, 19, 8.5, '#F4A03C');
        c.strokeStyle = '#D97E1E';
        c.lineWidth = 1.5;
        c.stroke();
        [0, 1, 2, 3, 4].forEach((i) => {
          const a = -Math.PI / 2 + (i * TAU) / 5;
          ell(c, Math.cos(a) * 10, 1 + Math.sin(a) * 10, 1.6, 1.6, '#FFE0A8');
        });
        break;
      case 'perla':
        ell(c, 0, 0, 17, 17, rad(c, 0, 0, 0, 22, [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]));
        c.beginPath();
        c.arc(0, 1, 12, 0, TAU);
        c.fillStyle = rad(c, -4, -4, 1, 14, [
          [0, '#FFFFFF'],
          [0.6, '#F0EAF6'],
          [1, '#C9BFDC'],
        ]);
        c.fill();
        ell(c, -4, -4, 3.4, 2.2, 'rgba(255,255,255,.95)');
        break;
      case 'frizzante':
      case 'profumata':
      case 'armonia': {
        const liquid = id === 'frizzante' ? ['#9EE6DB', '#58C2B4'] : id === 'profumata' ? ['#FFC3DD', '#E88DB8'] : ['#B9E4F2', '#6AAFC8'];
        c.beginPath();
        c.moveTo(-5, -17);
        c.lineTo(5, -17);
        c.lineTo(5, -8);
        c.bezierCurveTo(20, -2, 18, 16, 0, 16);
        c.bezierCurveTo(-18, 16, -20, -2, -5, -8);
        c.closePath();
        c.fillStyle = 'rgba(235,248,252,.9)';
        c.fill();
        c.strokeStyle = '#9AB6C6';
        c.lineWidth = 2;
        c.stroke();
        c.beginPath();
        c.moveTo(-15, 3);
        c.bezierCurveTo(-14, 14, -6, 14.5, 0, 14.5);
        c.bezierCurveTo(8, 14.5, 14, 13, 15, 3);
        c.closePath();
        c.fillStyle = lin(c, 0, 0, 0, 15, [
          [0, liquid[0]],
          [1, liquid[1]],
        ]);
        c.fill();
        ell(c, 0, -19, 6, 3, '#C9A67C');
        if (id === 'frizzante') {
          [[-6, 6, 2.6], [4, 9, 2], [3, 1, 2.2]].forEach((p) => ell(c, p[0], p[1], p[2], p[2], 'rgba(255,255,255,.7)'));
        } else if (id === 'profumata') {
          A.starShape(c, 2, 7, 4.2, 1.8, 'rgba(255,255,255,.85)');
        } else {
          c.strokeStyle = '#F2C14E';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 7, 7, 0.15 * Math.PI, 0.85 * Math.PI);
          c.stroke();
          ell(c, -6, 3, 1.8, 1.8, '#FFFFFF');
          ell(c, 6, 3, 1.8, 1.8, '#FFFFFF');
        }
        break;
      }
      case 'corona_corallo':
        c.strokeStyle = '#F08AA8';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-17, 10);
        c.quadraticCurveTo(-14, -8, -8, 1);
        c.quadraticCurveTo(0, -18, 8, 1);
        c.quadraticCurveTo(14, -8, 17, 10);
        c.stroke();
        ell(c, -13, -5, 3, 3, '#FFD1E0');
        ell(c, 0, -14, 3.5, 3.5, '#F2C14E');
        ell(c, 13, -5, 3, 3, '#FFD1E0');
        break;
      case 'stone':
        A.stone(c, 0, 0, 1.1, true);
        break;
      case 'star':
        A.starShape(c, 0, 1, 24, 11, '#F2C14E');
        c.strokeStyle = '#D99A1E';
        c.lineWidth = 2;
        c.stroke();
        ell(c, -6, -6, 4, 2.4, 'rgba(255,255,255,.7)');
        break;
      default:
        ell(c, 0, 0, 10, 10, '#ccc');
    }
    c.restore();
  };

  // Icone delle carte della storia
  A.storyIcon = (c, name, x, y, s) => {
    s = s || 1;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineCap = 'round';
    switch (name) {
      case 'bubble':
        ell(c, -6, 4, 9, 9, 'rgba(255,255,255,.5)', '#5E93B0', 2);
        ell(c, 10, -8, 5, 5, 'rgba(255,255,255,.5)', '#5E93B0', 2);
        A.fishMini(c, -16, 12);
        break;
      case 'current':
        c.strokeStyle = '#5E93B0';
        c.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(-22, -10 + i * 10);
          c.bezierCurveTo(-10, -18 + i * 10, 4, -2 + i * 10, 22, -10 + i * 10);
          c.stroke();
        }
        break;
      case 'kelp':
        A.kelp(c, 8, 18, { t: 0, n: 2, h: 40, seed: 5, sway: 0 });
        A.fishMini(c, -8, -6);
        break;
      case 'hide':
        A.kelp(c, 0, 18, { t: 0, n: 3, h: 38, seed: 9, sway: 0 });
        ell(c, -6, -2, 3.4, 4, '#FFFFFF');
        ell(c, 6, -2, 3.4, 4, '#FFFFFF');
        ell(c, -5, -1, 1.6, 2, '#2B2A3A');
        ell(c, 7, -1, 1.6, 2, '#2B2A3A');
        break;
      case 'wait':
        A.fishMini(c, 0, 6);
        c.fillStyle = '#5E93B0';
        c.font = '700 20px system-ui, sans-serif';
        c.textAlign = 'center';
        c.fillText('?', 4, -10);
        break;
      case 'alga':
        A.item(c, 'alga', 0, 0, 0.9);
        break;
      default:
        break;
    }
    c.restore();
  };
  A.fishMini = (c, x, y) => {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#F2893C';
    c.beginPath();
    c.moveTo(-8, 0);
    c.lineTo(-16, -6);
    c.lineTo(-16, 6);
    c.closePath();
    c.fill();
    ell(c, 0, 0, 11, 7, '#F6A04D');
    ell(c, 5, -2, 2, 2.2, '#2B2A3A');
    c.restore();
  };

  // ===========================================================================
  // Icone come immagini (per l'interfaccia HTML). Le immagini sono create una sola volta.
  // ===========================================================================
  const cache = {};
  const make = (key, w, h, fn) => {
    if (cache[key]) return cache[key];
    const cv = document.createElement('canvas');
    const k = 2;
    cv.width = w * k;
    cv.height = h * k;
    const c = cv.getContext('2d');
    c.scale(k, k);
    fn(c);
    cache[key] = cv.toDataURL('image/png');
    return cache[key];
  };
  L.Icons = {
    item: (id, size) => make('item:' + id + ':' + (size || 56), size || 56, size || 56, (c) => A.item(c, id, (size || 56) / 2, (size || 56) / 2, (size || 56) / 44)),
    story: (name) => make('story:' + name, 72, 60, (c) => A.storyIcon(c, name, 36, 30, 1)),
    portrait: (who) =>
      make('portrait:' + who, 84, 84, (c) => {
        c.fillStyle = 'rgba(175,200,221,.35)';
        c.beginPath();
        c.arc(42, 42, 42, 0, TAU);
        c.fill();
        const o = { t: 0.3, face: 1 };
        if (who === 'tarta') {
          // Nonna Tarta è larga (coda e muso inclusi): la rimpicciolisco
          // e la centro nel cerchio, così non viene tagliata ai lati.
          c.save();
          c.translate(42, 42);
          c.scale(0.62, 0.62);
          A.turtle(c, -3.5, 42, Object.assign(o, { face: 1 }), 0);
          c.restore();
        } else if (who === 'pino') A.crab(c, 42, 80, o);
        else if (who === 'lilla') A.jelly(c, 42, 98, o);
        else if (who === 'rio') {
          // il cavalluccio è alto e stretto: ingrandisco e centro la testa, con il corpo tagliato dal cerchio
          c.save();
          c.beginPath();
          c.arc(42, 42, 42, 0, TAU);
          c.clip();
          c.translate(34, 44);
          c.scale(1.5, 1.5);
          A.seahorse(c, -12, 97.4, o);
          c.restore();
        }
        else if (who === 'fiocco') A.fish(c, 46, 72, o);
        else if (who === 'nori') A.fish(c, 46, 72, Object.assign(o, { face: -1 }));
        else A.item(c, 'star', 42, 42, 1.3);
      }),
  };
})();

/* 30-audio.js: musica generativa morbida (accordatura A4 = 432 Hz), effetti e voce di sistema.
 * Nessun file audio: tutto viene sintetizzato. Il suono parte solo dopo un tocco dell'utente. */
(function () {
  'use strict';
  const L = window.L;
  const A = (L.Audio = {});
  let ctx = null;
  let master, musicG, sfxG;
  let mode = null; // 'calm' | 'explore' | null
  let nextTime = 0;
  let step = 0;
  let timer = null;
  const A4 = 432;
  const VOICE_RATE = 0.82; // ritmo calmo; mantiene sincronizzata la parola evidenziata
  const hz = (semi) => A4 * Math.pow(2, semi / 12); // semitoni da A4
  // Accordi luminosi e morbidi: Cmaj7, Fmaj7, Am7, G6.
  const CHORDS = [
    [-21, -14, -10],
    [-28, -21, -17],
    [-24, -17, -14],
    [-26, -19, -17],
  ];
  // Tema in Do maggiore: semplice, cantabile e con piccoli respiri.
  const MELODY = [
    3, null, 7, 10, 12, null, 10, 15,
    12, null, 7, 15, 10, null, 7, 5,
    3, 5, 7, null, 12, 10, 8, null,
    7, null, 12, 10, 5, 7, 10, null,
  ];
  A.supported = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  const S = () => (L.Game && L.Game.settings) || { music: 0.6, musicMuted: false, voice: 1, sfx: 0.8, speed: 1, autoRead: true };

  A.init = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      musicG = ctx.createGain();
      sfxG = ctx.createGain();
      musicG.connect(master);
      sfxG.connect(master);
      A.applySettings();
      if (mode) A.music(mode, true);
    } catch (e) {
      ctx = null;
    }
  };

  A.applySettings = () => {
    if (!ctx) return;
    musicG.gain.value = S().musicMuted ? 0 : 0.28 * S().music;
    sfxG.gain.value = 0.9 * S().sfx;
  };

  const tone = (freq, t0, dur, vol, type, dest, attack, detune) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    o.detune.value = detune || 0;
    const at = attack || 0.02;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest || sfxG);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  };

  // ---- Musica: tema allegro e rilassante con un timbro caldo e soffice ----
  const bpmOf = () => (mode === 'explore' ? 70 : 64);
  const softLead = (note, time, beat) => {
    const freq = hz(note - 12);
    tone(freq, time, beat * 1.35, 0.04, 'sine', musicG, 0.16);
  };
  const schedule = () => {
    if (!ctx || !mode) return;
    if (S().musicMuted) {
      // Non creare oscillatori silenziosi quando la musica e disattivata.
      nextTime = ctx.currentTime + 0.15;
      return;
    }
    const beat = 60 / bpmOf();
    while (nextTime < ctx.currentTime + 0.6) {
      const bar = Math.floor(step / 4) % 4;
      const inBar = step % 4;
      if (inBar === 0) {
        CHORDS[bar].forEach((n, i) => tone(hz(n), nextTime + i * 0.08, beat * 4.2, 0.062 - i * 0.006, 'sine', musicG, 0.8));
      }
      const note = MELODY[step % MELODY.length];
      if (note != null && (mode === 'explore' || inBar !== 3)) softLead(note, nextTime, beat);
      if (mode === 'explore' && inBar === 0) tone(hz(CHORDS[bar][0]), nextTime, beat * 3.2, 0.028, 'sine', musicG, 0.3);
      nextTime += beat;
      step++;
    }
  };
  A.music = (m, force) => {
    if (m === mode && !force) return;
    mode = m;
    if (!ctx) return;
    clearInterval(timer);
    if (!m) return;
    nextTime = ctx.currentTime + 0.1;
    step = 0;
    schedule();
    timer = setInterval(schedule, 400);
  };

  // ---- Effetti sonori ----
  const SFX = {
    click: (t) => tone(hz(7), t, 0.12, 0.25, 'sine'),
    collect: (t) => {
      tone(hz(7), t, 0.18, 0.3, 'triangle');
      tone(hz(12), t + 0.08, 0.25, 0.3, 'triangle');
    },
    success: (t) => [0, 4, 7, 12].forEach((n, i) => tone(hz(n), t + i * 0.1, 0.4, 0.28, 'triangle')),
    soft: (t) => {
      tone(hz(-2), t, 0.25, 0.18, 'sine');
      tone(hz(-5), t + 0.12, 0.3, 0.14, 'sine');
    },
    pop: (t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(300, t);
      o.frequency.exponentialRampToValueAtTime(900, t + 0.08);
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g);
      g.connect(sfxG);
      o.start(t);
      o.stop(t + 0.15);
    },
    whoosh: (t) => {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(400, t);
      f.frequency.linearRampToValueAtTime(1800, t + 0.4);
      const g = ctx.createGain();
      g.gain.value = 0.25;
      s.connect(f);
      f.connect(g);
      g.connect(sfxG);
      s.start(t);
    },
    star: (t) => [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(hz(n + 12), t + i * 0.12, 0.6, 0.22, 'sine')),
  };
  A.sfx = (name) => {
    if (!ctx || !SFX[name]) return;
    try {
      SFX[name](ctx.currentTime + 0.01);
    } catch (e) {
      /* niente */
    }
  };

  // ---- Voce (sintesi del dispositivo, solo dimostrativa) ----
  let voices = [];
  const loadVoices = () => {
    if (!A.supported) return;
    voices = speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang));
  };
  if (A.supported) {
    loadVoices();
    try {
      speechSynthesis.addEventListener('voiceschanged', loadVoices);
    } catch (e) {
      /* niente */
    }
  }
  A.hasVoice = () => A.supported;
  A.stopVoice = () => {
    if (A.supported) {
      try {
        speechSynthesis.cancel();
      } catch (e) {
        /* niente */
      }
    }
  };
  // speak(testo, chi, {onend}) ritorna true se ha avviato la voce
  A.speak = (text, who, opts) => {
    opts = opts || {};
    if (!A.supported || S().voice <= 0) {
      if (opts.onend) setTimeout(opts.onend, 0);
      return false;
    }
    A.stopVoice();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    if (voices[0]) u.voice = voices[0];
    u.rate = L.clamp((S().speed || 1) * (opts.rate || 1) * VOICE_RATE, 0.45, 1.65);
    u.pitch = (L.SPEAKERS[who] || L.SPEAKERS.narr).pitch;
    u.volume = S().voice;
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      if (opts.onend) opts.onend();
    };
    u.onend = end;
    u.onerror = end;
    if (opts.onboundary) {
      u.onboundary = (e) => opts.onboundary({
        charIndex: e.charIndex || 0,
        charLength: e.charLength || 0,
        name: e.name || '',
      });
    }
    try {
      speechSynthesis.speak(u);
    } catch (e) {
      end();
      return false;
    }
    return true;
  };
})();

/* 40-game.js: stato della partita, inventario, flag, salvataggio, impostazioni, missioni e ricompense. */
(function () {
  'use strict';
  const L = window.L;
  const SAVE_KEY = 'lumera_save_v1';
  const SET_KEY = 'lumera_settings_v1';

  const DEFAULT_SETTINGS = {
    music: 0.6,
    musicMuted: false,
    voice: 1,
    sfx: 0.8,
    speed: 1,
    subtitles: true,
    autoRead: true,
    highlight: true,
    font: 'lexend',
    size: 'large',
    guide: true,
  };

  const G = (L.Game = {
    settings: Object.assign({}, DEFAULT_SETTINGS, L.store.get(SET_KEY) || {}),
    state: null,
    areaId: 'community',
  });

  // ---- Impostazioni ----
  G.saveSettings = () => L.store.set(SET_KEY, G.settings);
  G.applySettings = () => {
    const s = G.settings;
    document.body.dataset.font = s.font;
    document.body.dataset.size = s.size;
    document.body.classList.toggle('nosubs', !s.subtitles);
    if (L.Audio) L.Audio.applySettings();
  };
  G.setSetting = (k, v) => {
    G.settings[k] = v;
    G.saveSettings();
    G.applySettings();
  };

  // ---- Nuova partita / salvataggio ----
  const blank = (age, diff) => ({
    v: 1,
    age,
    diff,
    area: 'community',
    x: 4.6,
    y: 5.6,
    flags: {},
    inv: {},
    picked: {},
    recipes: {},
    stars: 0,
    accessories: [],
    carry: false,
    stone: { x: 5, y: 12.5 },
    tracked: 'main',
  });
  G.hasSave = () => !!L.store.get(SAVE_KEY);
  G.newGame = (age, diff) => {
    G.state = blank(age, diff);
    G.areaId = 'community';
    if (L.AGES[age] && L.AGES[age].bigText) G.setSetting('size', 'large');
    G.save();
  };
  G.load = () => {
    const s = L.store.get(SAVE_KEY);
    if (!s || !s.flags) return false;
    G.state = Object.assign(blank(s.age, s.diff), s);
    G.areaId = G.state.area;
    return true;
  };
  G.save = () => {
    if (!G.state) return;
    if (L.World && L.World.player && L.World.ready) {
      G.state.area = G.areaId;
      G.state.x = +L.World.player.x.toFixed(2);
      G.state.y = +L.World.player.y.toFixed(2);
    }
    L.store.set(SAVE_KEY, G.state);
  };
  G.clearSave = () => L.store.del(SAVE_KEY);

  // ---- Difficoltà (modificabile in ogni momento senza perdere i progressi) ----
  G.level = () => (G.state && G.state.diff) || 'esploratore';
  G.profile = () => L.PROFILES[G.level()];
  G.setLevel = (lv) => {
    G.state.diff = lv;
    G.save();
    L.emit('level', lv);
    L.Quests.refresh();
  };
  G.variant = (rid) => L.RECIPES[rid].variants[G.level()];

  // ---- Flag e inventario ----
  G.flag = (n) => !!(G.state && G.state.flags[n]);
  G.setFlag = (n, v) => {
    if (v === undefined) v = true;
    if (G.state.flags[n] === v) return;
    G.state.flags[n] = v;
    L.emit('flag', n);
    L.Quests.refresh();
    G.save();
  };
  G.count = (id) => (G.state.inv[id] || 0);
  G.has = (id, n) => G.count(id) >= (n || 1);
  G.add = (id, n) => {
    G.state.inv[id] = G.count(id) + (n || 1);
    L.emit('inv', id);
    L.Quests.refresh();
    G.save();
  };
  G.remove = (id, n) => {
    G.state.inv[id] = Math.max(0, G.count(id) - (n || 1));
    L.emit('inv', id);
    G.save();
  };
  G.ingredientsReady = (rid) => {
    const reqs = G.variant(rid).ingredients;
    return Object.keys(reqs).every((id) => G.has(id, reqs[id]));
  };
  G.learnRecipe = (id) => {
    if (G.state.recipes[id]) return;
    G.state.recipes[id] = true;
    L.emit('recipe', id);
    G.save();
  };
  G.changeArea = (id, x, y) => {
    L.UI.fade(() => {
      G.areaId = id;
      L.World.enter(id, x, y);
      G.save();
    });
  };

  // ===========================================================================
  // MISSIONI
  // ===========================================================================
  const Q = (L.Quests = {});
  Q.get = (id) => L.QUESTS.find((q) => q.id === id);
  Q.stepIndex = (q) => {
    const i = q.steps.findIndex((s) => !G.flag(s.id));
    return i < 0 ? q.steps.length : i;
  };
  Q.done = (q) => Q.stepIndex(q) >= q.steps.length;
  Q.currentStep = (q) => q.steps[Q.stepIndex(q)] || null;
  Q.started = (q) => q.main || (q.unlock ? q.unlock() : G.flag(q.steps[0].id));
  // Missione seguita: quella scelta dal giocatore, altrimenti la principale
  Q.tracked = () => {
    let q = Q.get(G.state.tracked || 'main');
    if (!q || Q.done(q) || !Q.started(q)) q = L.QUESTS.find((x) => Q.started(x) && !Q.done(x));
    return q || null;
  };
  Q.track = (id) => {
    G.state.tracked = id;
    G.save();
    L.emit('quest');
  };
  Q.objective = () => {
    const q = Q.tracked();
    if (!q) return null;
    const s = Q.currentStep(q);
    if (!s) return null;
    return { quest: q, step: s, target: s.target ? s.target() : null };
  };
  let refreshing = false;
  Q.refresh = () => {
    if (!G.state || refreshing) return;
    refreshing = true;
    let again = true;
    let guard = 0;
    while (again && guard++ < 10) {
      again = false;
      L.QUESTS.forEach((q) =>
        q.steps.forEach((s) => {
          if (s.auto && !G.state.flags[s.id] && s.auto()) {
            G.state.flags[s.id] = true;
            again = true;
            L.emit('flag', s.id);
          }
        })
      );
    }
    refreshing = false;
    L.emit('quest');
  };

  // ===========================================================================
  // RICOMPENSE: Stelle di Lumylla (nessun punteggio, nessun tempo, nessun errore contato)
  // ===========================================================================
  L.Rewards = {
    star(title, extra) {
      const st = G.state;
      st.stars++;
      const acc = L.ACCESSORIES[st.stars - 1];
      if (acc) st.accessories.push(acc.id);
      G.save();
      L.emit('star', st.stars);
      L.Audio.sfx('star');
      L.UI.starCard({ title, extra, stars: st.stars, accessory: acc, final: st.stars >= 3 });
    },
  };
})();

/* 50-world.js: aree, oggetti del mondo, collisioni, interazioni, enigma ambientale e uso delle miscele. */
(function () {
  'use strict';
  const L = window.L;
  const Art = L.Art;
  const G = () => L.Game;
  const W = (L.World = { ready: false, objs: [], cam: { x: 0, y: 0, zoom: 1 }, marker: null, cur: null, near: null });

  const say = L.say;
  const note = (text, who) => L.UI.dialogue([say(who || 'narr', text)]);
  const PR = 0.22; // raggio del polpo per le collisioni
  let blockerSource = null;
  let blockerCount = -1;
  let blockerCache = [];

  // ---------------------------------------------------------------------------
  // AREE: rettangoli di terreno (in tasselli), colori, uscite
  // ---------------------------------------------------------------------------
  const AREAS = {
    community: {
      id: 'community',
      name: 'Lumylla',
      music: 'explore',
      sand: ['#EFD9B8', '#E8CFAA'],
      grounds: [
        { r: [0, 0, 20, 14] },
        { r: [20, 6, 23, 8], bridge: true },
        { r: [10, -3, 13, 1], bridge: true },
      ],
      exits: [
        { test: (p) => p.x >= 22.4, to: 'forest', x: 1.6, y: 7, label: 'la Foresta delle Alghe' },
        { test: (p) => p.y <= -2.4 && G().flag('finale_seen'), to: 'garden', x: 10, y: 15.8, label: 'il Giardino dei Coralli' },
      ],
      exitMarker: { x: 22.2, y: 7 },
      exitMarkers: { forest: { x: 22.2, y: 7 }, garden: { x: 12, y: -2.2 } },
    },
    forest: {
      id: 'forest',
      name: 'Foresta delle Alghe',
      music: 'explore',
      sand: ['#CFDDC0', '#C3D3B4'],
      grounds: [
        { r: [0, 6, 3, 8], bridge: true },
        { r: [3, 1, 10, 15] },
        { r: [10, 6, 13, 10] },
        { r: [13, 0, 20, 16] },
        { r: [20, 7, 22, 9] },
        { r: [22, 5, 25, 11] },
      ],
      exits: [{ test: (p) => p.x <= 0.6, to: 'community', x: 21.5, y: 7, label: 'Lumylla' }],
      exitMarker: { x: 0.8, y: 7 },
      exitMarkers: { community: { x: 0.8, y: 7 }, garden: { x: 0.8, y: 7 }, cave: { x: 0.8, y: 7 } },
    },
    garden: {
      id: 'garden',
      name: 'Giardino dei Coralli',
      music: 'explore',
      sand: ['#E4D8C8', '#D9CCBE'],
      grounds: [
        { r: [9, 14, 11, 17], bridge: true },
        { r: [2, 2, 18, 14] },
        { r: [18, 7, 21, 9], bridge: true },
      ],
      exits: [
        { test: (p) => p.y >= 16.4, to: 'community', x: 12, y: -1.5, label: 'Lumylla' },
        { test: (p) => p.x >= 20.4 && G().flag('nori_done'), to: 'cave', x: 1.5, y: 7, label: 'la Grotta degli Echi' },
      ],
      exitMarker: { x: 10, y: 16.2 },
      exitMarkers: { community: { x: 10, y: 16.2 }, cave: { x: 20.2, y: 8 }, forest: { x: 10, y: 16.2 } },
    },
    cave: {
      id: 'cave',
      name: 'Grotta degli Echi',
      music: 'calm',
      sand: ['#AFC4CE', '#A4B8C2'],
      grounds: [
        { r: [0, 6, 3, 8], bridge: true },
        // Piccolo slargo sovrapposto al ponte: evita che il polpo si incastri
        // sul bordo mentre passa dalla passerella alla grotta.
        { r: [2, 5, 5, 9] },
        { r: [3, 2, 18, 14] },
      ],
      exits: [{ test: (p) => p.x <= 0.6, to: 'garden', x: 19.5, y: 8, label: 'il Giardino dei Coralli' }],
      exitMarker: { x: 0.8, y: 7 },
      exitMarkers: { garden: { x: 0.8, y: 7 }, community: { x: 0.8, y: 7 }, forest: { x: 0.8, y: 7 } },
    },
  };
  W.AREAS = AREAS;
  const AREA_OF = {
    tarta: 'community', lilla: 'community', pino: 'community', officina: 'community', exit_forest: 'community',
    boulder: 'forest', rio_forest: 'forest', perla: 'forest', thicket: 'forest',
    nori: 'garden', current_coral: 'garden', current_gold: 'garden', current_teal: 'garden', reef_dull: 'garden',
    echo_stone: 'cave',
  };

  const inRect = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
  W.onGround = (x, y) => AREAS[W.cur].grounds.some((g) => inRect(g.r, x, y));
  const canStand = (x, y) => W.onGround(x - 0.2, y - 0.2) && W.onGround(x + 0.2, y - 0.2) && W.onGround(x - 0.2, y + 0.2) && W.onGround(x + 0.2, y + 0.2);

  // ---------------------------------------------------------------------------
  // COSTRUZIONE DEGLI OGGETTI
  // ---------------------------------------------------------------------------
  const sparkle = (c, t, seed) => {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.8 + i / 3 + seed) % 1;
      c.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      Art.starShape(c, Math.sin(seed * 9 + i * 2.1) * 16, -10 - p * 28, 3.4, 1.4, '#FFFFFF');
    }
    c.globalAlpha = 1;
  };

  const add = (o) => {
    o.sort = o.sort == null ? o.x + o.y : o.sort;
    W.objs.push(o);
    return o;
  };
  const deco = (kind, x, y, extra) => {
    const o = Object.assign({ id: kind + x + '_' + y, kind, x, y, r: 0 }, extra);
    o.draw = (c, sx, sy, t) => {
      // Riusa lo stesso oggetto: evita decine di copie e raccolte di memoria
      // al secondo nelle aree ricche di coralli e alghe.
      o.t = t;
      Art[kind](c, sx, sy, o);
    };
    return add(o);
  };

  const npc = (id, kind, x, y, label, talkFn, range) =>
    add({
      id, kind, x, y, r: 0.55, face: 1, talking: 0, bubble: null,
      draw(c, sx, sy, t) { Art[kind](c, sx, sy, { t, face: this.face, talking: this.talking }); },
      act: { label, range: range || 2.4, fn: () => L.UI.talk(talkFn(), this_(id)) },
    });
  const this_ = (id) => W.find(id);

  const pickup = (id, item, x, y) => {
    if (G().state.picked[id]) return;
    add({
      id, kind: 'pickup', item, x, y, r: 0,
      draw(c, sx, sy, t) {
        const bob = Math.sin(t * 2.4 + x * 3) * 3;
        Art.ell(c, sx, sy, 20, 8, 'rgba(255,255,255,.28)');
        Art.shadow(c, 11, 4, 0.2);
        c.save();
        c.translate(sx, sy - 20 + bob);
        Art.item(c, item, 0, 0, 0.95);
        c.restore();
        c.save();
        c.translate(sx, sy - 18);
        sparkle(c, t, x * 0.37 + y * 0.11);
        c.restore();
      },
      act: {
        label: 'Raccogli', range: 1.5,
        fn: () => W.collect(W.find(id)),
      },
    });
  };

  const build = (id) => {
    W.objs = [];
    const s = G().state;
    const f = (n) => G().flag(n);
    if (id === 'community') {
      // Piazza (decorazione sul terreno)
      add({ id: 'plaza', kind: 'floor', x: 9.5, y: 7, r: 0, sort: -10, draw: () => {} });
      // Case
      add({ id: 'home', kind: 'house', x: 3, y: 3, r: 1.5, draw: (c, sx, sy) => Art.house(c, sx, sy, { tint: 'powder', s: 0.95, flag: true }) });
      add({ id: 'tarta_house', kind: 'house', x: 9, y: 2, r: 2.0, draw: (c, sx, sy) => Art.house(c, sx, sy, { tint: 'peach', s: 1.25 }) });
      add({ id: 'pino_house', kind: 'house', x: 17.2, y: 11.5, r: 1.4, draw: (c, sx, sy) => Art.house(c, sx, sy, { tint: 'pearl', s: 0.9 }) });
      add({ id: 'house4', kind: 'house', x: 18.2, y: 2.6, r: 1.2, draw: (c, sx, sy) => Art.house(c, sx, sy, { tint: 'powder', s: 0.75 }) });
      // Officina
      add({
        id: 'officina', kind: 'workshop', x: 15, y: 3.6, r: 1.6,
        draw(c, sx, sy, t) { Art.workshop(c, sx, sy, { t }); },
        act: { label: 'Prepara', range: 2.8, fn: () => L.Workshop.open() },
      });
      // Personaggi
      npc('tarta', 'turtle', 9.6, 4.7, 'Parla', () => L.Talk.tarta(), 2.8);
      npc('lilla', 'jelly', 4.2, 10.6, 'Parla', () => L.Talk.lilla(), 2.4);
      npc('pino', 'crab', 14.5, 10, 'Parla', () => L.Talk.pino(), 2.6);
      if (f('rio_home')) {
        npc('rio_home', 'seahorse', 11.8, 5.8, 'Parla', () => L.Talk.rioHome(), 2.2);
      }
      if (f('fiocco_found')) {
        npc('fiocco_home', 'fish', 13.2, 11.0, 'Parla', () => ({ lines: [say('fiocco', 'Sono al sicuro, adesso. Grazie!')] }), 2.2);
      }
      // Cartello e arco verso la foresta
      add({
        id: 'sign', kind: 'sign', x: 18.3, y: 7.9, r: 0.4,
        draw: (c, sx, sy) => Art.sign(c, sx, sy, { text: 'Foresta' }),
        act: { label: 'Leggi', range: 1.9, fn: () => note('Il cartello dice: “Foresta delle Alghe”. La freccia indica il ponte di conchiglie.') },
      });
      add({ id: 'exit_forest', kind: 'arch', x: 21.2, y: 7, r: 0, draw: (c, sx, sy, t) => Art.arch(c, sx, sy, { t }) });
      // Passaggio aggiuntivo: si apre solo dopo il finale originale.
      add({
        id: 'sign_garden', kind: 'sign', x: 13.2, y: 0.8, r: 0.35,
        draw: (c, sx, sy) => Art.sign(c, sx, sy, { text: 'Giardino' }),
        act: { label: 'Leggi', range: 1.8, fn: () => note(f('finale_seen') ? 'Il sentiero verso il Giardino dei Coralli è aperto.' : 'Il cartello è coperto da una luce quieta. Forse si aprirà dopo aver aiutato tutti gli amici di Lumylla.') },
      });
      add({
        id: 'exit_garden', kind: 'arch', x: 12, y: -2.2, r: 0,
        draw(c, sx, sy, t) {
          c.save();
          c.globalAlpha = 0.2 + Math.sin(t * 3) * 0.06;
          Art.ell(c, sx, sy - 82, 82, 118, f('finale_seen') ? '#FFF0A8' : '#DCE8EC');
          c.restore();
          c.save();
          c.translate(sx, sy);
          c.scale(1.15, 1.15);
          Art.arch(c, 0, 0, { t });
          c.restore();
        },
        act: { label: 'Osserva', range: 2.4, enabled: () => !G().flag('finale_seen'), fn: () => note('Una corrente luminosa protegge il passaggio. Prima aiuta tutti gli amici di Lumylla.') },
      });
      add({
        id: 'garden_beacon', kind: 'label', x: 12, y: -2.2, r: 0,
        draw(c, sx, sy, t) {
          const unlocked = f('finale_seen');
          const text = unlocked ? 'NUOVO MONDO' : 'MONDO BLOCCATO';
          const by = sy - 178 + Math.sin(t * 3) * 4;
          c.save();
          c.font = '800 15px system-ui, sans-serif';
          c.textAlign = 'center';
          const w = unlocked ? 132 : 158;
          c.fillStyle = unlocked ? '#FFE9A8' : '#E4E7EB';
          c.strokeStyle = '#27394A';
          c.lineWidth = 3;
          c.beginPath();
          c.roundRect(sx - w / 2, by - 25, w, 34, 14);
          c.fill();
          c.stroke();
          c.fillStyle = '#27394A';
          c.fillText(text, sx, by - 2);
          c.restore();
        },
      });
      // Decorazioni
      [[1.2, 1.4, 'pink', 1.1], [19, 1.0, 'orange', 1], [1.4, 12.6, 'purple', 1.2], [18.8, 12.8, 'teal', 1.1], [2.5, 10.7, 'pink', 1.5], [5.6, 10.1, 'orange', 1.3], [16.7, 0.8, 'teal', 1], [7, 13, 'pink', 1]].forEach((p, i) =>
        deco('coral', p[0], p[1], { hue: p[2], s: p[3], seed: 11 + i * 7, r: 0.4 }));
      [[1, 5.0, 3], [0.9, 9.0, 2], [19.2, 9.6, 3], [12.5, 13.2, 2], [6, 0.8, 3], [16, 1, 2]].forEach((p, i) => deco('kelp', p[0], p[1], { n: p[2], seed: 31 + i, h: 110, r: 0.35 }));
      [[7, 12.3, 'teal'], [12.2, 12.6, 'pink'], [15.1, 1.2, 'pink'], [1.6, 7.6, 'teal'], [16.8, 8.8, 'pink']].forEach((p) => deco('anemone', p[0], p[1], { hue: p[2], r: 0.3 }));
      [[12.6, 8.6], [6.6, 4.2], [17, 5.2]].forEach((p) => deco('vent', p[0], p[1], { r: 0.4 }));
      [[2, 5.5, 5, 0], [18.8, 13.3, 8, 1], [0.8, 0.8, 12, 0]].forEach((p, i) => deco('rock', p[0], p[1], { s: 0.9, seed: p[2] + i, moss: true, r: 0.6 }));
      [[8, 9.5], [11, 7.5], [6, 6.8], [13.6, 5.9], [10.5, 11]].forEach((p) => deco('pebbles', p[0], p[1], {}));
    } else if (id === 'forest') {
      // ---- Foresta ----
      add({ id: 'exit_home', kind: 'marker', x: 0.9, y: 7, r: 0, draw: () => {} });
      // Cancello di alghe + pedana + sasso (enigma ambientale)
      const gate = add({
        id: 'gate', kind: 'gate', x: 11, y: 8, r: 0, rect: [10.7, 6, 11.4, 10], open: f('gate_open') ? 1 : 0,
        blockActive: () => !G().flag('gate_open'),
        draw(c, sx, sy, t) { Art.gate(c, sx, sy, { t, open: this.open, w: 4 }); },
        act: {
          label: 'Osserva', range: 2.4,
          enabled: () => !G().flag('gate_open'),
          fn: () => note('Un cancello di alghe intrecciate chiude il passaggio. Accanto, nel prato, c’è una pedana di pietra con una cavità rotonda.'),
        },
      });
      gate.sort = 11 + 8;
      add({
        id: 'plate', kind: 'plate', x: 6, y: 3, r: 0, sort: 6 + 3 - 5,
        draw(c, sx, sy) { Art.plate(c, sx, sy, { pressed: G().flag('gate_open') }); },
        act: {
          label: 'Osserva', range: 1.7, enabled: () => !G().flag('gate_open'),
          fn: () => note('Una pedana di pietra. Sembra fatta per accogliere qualcosa di rotondo e pesante.'),
        },
      });
      if (!s.carry && !f('gate_open')) {
        add({
          id: 'stone', kind: 'stone', x: s.stone.x, y: s.stone.y, r: 0,
          draw(c, sx, sy) { Art.stone(c, sx, sy, 1, false); },
          act: {
            label: 'Prendi', range: 1.7, enabled: () => !G().flag('gate_open'),
            fn: () => W.grabStone(),
          },
        });
        if (G().flag('gate_open') && !W.find('stone')) { /* il sasso resta sulla pedana */ }
      }
      // Ingredienti
      [
        ['a1', 'alga', 4.5, 5], ['a2', 'alga', 8.2, 4.2], ['a3', 'alga', 7.5, 9.5], ['a4', 'alga', 15, 6], ['a5', 'alga', 17.5, 11],
        ['p1', 'spugna', 4.2, 9.6], ['p2', 'spugna', 8.5, 13], ['p3', 'spugna', 17.2, 2.6], ['p4', 'spugna', 18, 14],
        ['s1', 'sabbia', 6.5, 6.5], ['s2', 'sabbia', 9, 2.5], ['s3', 'sabbia', 14.5, 9],
        ['c1', 'conchiglia', 4, 2.5], ['c2', 'conchiglia', 8.8, 8], ['c3', 'conchiglia', 17, 8], ['c4', 'conchiglia', 13.8, 15],
        ['t1', 'stella', 6.4, 14.3], ['t2', 'stella', 3.4, 14.4], ['t3', 'stella', 18.5, 5],
      ].forEach((p) => pickup(p[0], p[1], p[2], p[3]));
      // Scoglio a ventaglio e perla nascosta
      add({
        id: 'fanrock', kind: 'fanRock', x: 15, y: 12.4, r: 0.9,
        draw: (c, sx, sy) => Art.fanRock(c, sx, sy, {}),
        act: {
          label: 'Osserva', range: 2.4,
          enabled: () => !(G().flag('puzzle_message') && !G().state.picked.perla),
          fn: () => (G().flag('puzzle_message')
            ? note('Hai già guardato bene qui sotto.')
            : note('Un grande scoglio a forma di ventaglio. Chissà se nasconde qualcosa...')),
        },
      });
      if (f('puzzle_message') && !s.picked.perla) pickup('perla', 'perla', 15.4, 13.6);
      // Cespuglio dove si nasconde Fiocco
      if (!f('fiocco_found')) {
        add({
          id: 'thicket', kind: 'thicket', x: 15, y: 3, r: 0.8,
          draw(c, sx, sy, t) {
            this.t = t;
            this.shy = G().flag('puzzle_story');
            Art.thicket(c, sx, sy, this);
          },
          act: {
            label: 'Usa', range: 2.4,
            fn: () => W.useThicket(),
          },
        });
      }
      // Masso nella Strettoia + Rio
      if (!f('boulder_cleared')) {
        add({
          id: 'boulder', kind: 'boulder', x: 21, y: 8, r: 1.35, lift: 0, lifting: false,
          blockActive: () => !G().flag('boulder_cleared'),
          draw(c, sx, sy, t) { Art.boulder(c, sx, sy, { t, lift: this.lift }); },
          act: { label: 'Usa', range: 3.0, fn: () => W.useBoulder() },
        });
      }
      if (!f('rio_home')) {
        const rio = npc('rio_forest', 'seahorse', 23.6, 8, 'Parla', () => L.Talk.rioForest(), 2.6);
        rio.bubble = () => (G().flag('boulder_cleared') ? null : 'Aiuto!');
        rio.act.enabled = () => G().flag('boulder_cleared');
      }
      // Decorazioni
      [[3.4, 4.4, 3], [3.3, 11.3, 2], [9.3, 5.2, 2], [9.4, 12.6, 3], [7.6, 14.9, 2], [3.6, 1.6, 3], [13.4, 0.9, 3], [19.2, 1.2, 2], [13.5, 11.8, 2], [19.4, 15, 3], [16.5, 14.8, 2], [22.6, 5.6, 3], [24.2, 10.4, 2], [11.8, 6.4, 2], [11.8, 9.7, 3]].forEach((p, i) =>
        deco('kelp', p[0], p[1], { n: p[2], seed: 51 + i * 3, h: 100 + (i % 3) * 25, r: 0.35 }));
      [[7.8, 11, 0], [16.8, 5, 4], [18.7, 9.9, 6], [14.2, 7.6, 9], [5.2, 8.2, 2], [24.3, 6.2, 5]].forEach((p, i) =>
        deco('rock', p[0], p[1], { s: 1, seed: p[2] + 11, moss: i % 2 === 0, r: 0.65 }));
      [[7, 1.8, 'pink'], [12.5, 14.5, 'orange'], [18.6, 3.8, 'purple'], [5.2, 15, 'teal'], [22.6, 10.3, 'pink']].forEach((p, i) =>
        deco('coral', p[0], p[1], { hue: p[2], s: 1, seed: 71 + i * 5, r: 0.4 }));
      [[16.2, 10.4, 'teal'], [8.4, 6.6, 'pink'], [14.8, 14.6, 'teal']].forEach((p) => deco('anemone', p[0], p[1], { hue: p[2], r: 0.3 }));
      [[6.2, 12.4], [16, 15.2]].forEach((p) => deco('vent', p[0], p[1], { r: 0.4 }));
    } else if (id === 'garden') {
      // ---- Giardino dei Coralli: primo mondo aggiuntivo ----
      add({ id: 'exit_home', kind: 'marker', x: 10, y: 16, r: 0, draw: () => {} });
      npc('nori', 'fish', 10, 5, 'Parla', () => L.Talk.nori(), 2.5);

      add({
        id: 'garden_games', kind: 'currentShell', x: 7.7, y: 7.8, r: 0,
        draw(c, sx, sy, t) { Art.currentShell(c, sx, sy, { t, color: 'gold', active: true, plain: true }); },
        act: {
          label: 'Gioca', range: 2.2,
          fn: () => L.Puzzles.openRandom(['garden_letters', 'garden_words', 'garden_story'], 'garden'),
        },
      });

      [
        ['coral', 4.2, 5.2],
        ['gold', 15.2, 5.1],
        ['teal', 6.4, 11.7],
      ].forEach((q) => {
        const color = q[0];
        add({
          id: 'current_' + color, kind: 'currentShell', x: q[1], y: q[2], r: 0.35,
          draw(c, sx, sy, t) {
            const order = G().state.currentOrder || [];
            const active = G().flag('currents_aligned') || order.slice(0, G().state.currentProgress || 0).includes(color);
            Art.currentShell(c, sx, sy, { t, color, active });
          },
          act: { label: 'Ascolta', range: 1.9, enabled: () => !G().flag('currents_aligned'), fn: () => W.tuneCurrent(color) },
        });
      });

      add({
        id: 'reef_dull', kind: 'harmonyReef', x: 11.6, y: 11, r: 1.0,
        draw(c, sx, sy, t) {
          this.t = t;
          this.restored = G().flag('reef_restored');
          Art.harmonyReef(c, sx, sy, this);
        },
        act: { label: 'Usa', range: 2.6, enabled: () => !G().flag('reef_restored'), fn: () => W.useHarmonyReef() },
      });

      add({
        id: 'exit_cave', kind: 'arch', x: 20, y: 8, r: 0,
        draw: (c, sx, sy, t) => Art.arch(c, sx, sy, { t }),
        act: { label: 'Osserva', range: 2.4, enabled: () => !G().flag('nori_done'), fn: () => note('L’arco conduce a una grotta, ma gli echi sono ancora addormentati. Prima risveglia il giardino.') },
      });
      add({
        id: 'sign_cave', kind: 'sign', x: 17.4, y: 8.8, r: 0.35,
        draw: (c, sx, sy) => Art.sign(c, sx, sy, { text: 'Grotta' }),
        act: { label: 'Leggi', range: 1.8, fn: () => note(f('nori_done') ? 'La Grotta degli Echi è aperta.' : 'La Grotta degli Echi si aprirà quando il giardino tornerà a cantare.') },
      });

      [
        ['g_c1', 'conchiglia', 3.8, 9.5], ['g_c2', 'conchiglia', 14.8, 12.4],
        ['g_s1', 'sabbia', 8.5, 7.8], ['g_a1', 'alga', 16.2, 10.4], ['g_p1', 'spugna', 4.8, 12.5],
      ].forEach((p) => pickup(p[0], p[1], p[2], p[3]));
      [[3, 3.1, 'pink'], [6.8, 3, 'teal'], [13.2, 3, 'orange'], [17, 4, 'purple'], [3.2, 13, 'orange'], [15.8, 13, 'pink']].forEach((p, i) =>
        deco('coral', p[0], p[1], { hue: p[2], s: 1.35, seed: 401 + i * 7, r: 0.45 }));
      [[2.7, 7, 'pink'], [17, 11, 'teal'], [9, 3.3, 'teal']].forEach((p) => deco('anemone', p[0], p[1], { hue: p[2], r: 0.3 }));
      [[4, 7.7], [15.5, 7.5]].forEach((p) => deco('vent', p[0], p[1], { r: 0.4 }));
    } else if (id === 'cave') {
      // ---- Grotta degli Echi: secondo mondo, sbloccato dal gioco di Nori ----
      add({ id: 'exit_garden', kind: 'marker', x: 0.9, y: 7, r: 0, draw: () => {} });
      add({
        id: 'echo_stone', kind: 'echoStone', x: 10.5, y: 7.5, r: 0.9,
        draw(c, sx, sy, t) { this.t = t; Art.echoStone(c, sx, sy, this); },
        act: {
          label: 'Gioca', range: 2.5,
          fn: () => L.Puzzles.openRandom(['echo_words', 'cave_letters', 'cave_story'], 'cave'),
        },
      });
      add({
        id: 'echo_sign', kind: 'sign', x: 5, y: 5, r: 0.35,
        draw: (c, sx, sy) => Art.sign(c, sx, sy, { text: 'Echi' }),
        act: { label: 'Leggi', range: 1.8, fn: () => note('La pietra sceglie ogni volta una sfida diversa: sillabe, lettere vicine oppure una storia da ricostruire. Non c’è tempo e puoi chiedere aiuto.') },
      });
      [[4, 3.5, 501], [16.5, 3.7, 503], [5, 12.5, 507], [16, 12, 509]].forEach((p) =>
        deco('rock', p[0], p[1], { s: 1.15, seed: p[2], moss: true, light: true, r: 0.5 }));
      // Nella grotta tutti gli sfiati sono contemporaneamente visibili: la
      // variante leggera dimezza le bolle e non blocca il passaggio.
      [[7, 4.2], [14, 10.5], [7, 11.5], [15.5, 5]].forEach((p) => deco('vent', p[0], p[1], { light: true, r: 0 }));
      [[9, 3, 'purple'], [12.5, 12.5, 'teal']].forEach((p, i) =>
        deco('coral', p[0], p[1], { hue: p[2], s: 0.9, seed: 520 + i, r: 0 }));
    }
    // stone drawn on plate / carried handled in render of objects
    if (id === 'forest' && G().flag('gate_open') && !s.carry) {
      const pl = W.find('plate');
      if (pl && !W.find('stone')) {
        add({ id: 'stone_set', kind: 'stone', x: 6, y: 3, r: 0, sort: 6 + 3 - 4, draw: (c, sx, sy) => Art.stone(c, sx, sy - 6, 0.8, false) });
      }
    }
  };

  W.find = (id) => W.objs.find((o) => o.id === id) || null;

  // ---------------------------------------------------------------------------
  // INGRESSO IN UN'AREA
  // ---------------------------------------------------------------------------
  W.enter = (id, x, y) => {
    W.cur = id;
    G().areaId = id;
    build(id);
    const p = W.player;
    p.x = x;
    p.y = y;
    p.vx = p.vy = 0;
    p.busy = false;
    W.near = null;
    // limiti della camera in coordinate schermo
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    AREAS[id].grounds.forEach((g) => {
      const r = g.r;
      [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]].forEach((q) => {
        minX = Math.min(minX, L.isoX(q[0], q[1]));
        maxX = Math.max(maxX, L.isoX(q[0], q[1]));
        minY = Math.min(minY, L.isoY(q[0], q[1]));
        maxY = Math.max(maxY, L.isoY(q[0], q[1]));
      });
    });
    W.bounds = { minX, maxX, minY: minY - 60, maxY: maxY + 40 };
    W.snapCamera = true;
    W.ready = true;
    L.Audio.music(AREAS[id].music);
    L.emit('area', id);
  };

  W.init = () => {
    W.player = { x: 4.6, y: 5.6, vx: 0, vy: 0, face: 1, speed: 0, t: 0, grabT: 0, busy: false, tilt: 0 };
  };

  // ---------------------------------------------------------------------------
  // AZIONI
  // ---------------------------------------------------------------------------
  W.collect = (o) => {
    const p = W.player;
    if (p.busy || !o) return;
    p.busy = true;
    p.grabT = 0.0001;
    const sdx = L.isoX(o.x, o.y) - L.isoX(p.x, p.y);
    p.face = sdx >= 0 ? 1 : -1;
    L.Audio.sfx('whoosh');
    setTimeout(() => {
      const item = o.item;
      G().state.picked[o.id] = true;
      W.objs = W.objs.filter((q) => q !== o);
      G().add(item, 1);
      L.Audio.sfx('collect');
      L.UI.toast(item, 'Hai raccolto: ' + L.ITEMS[item].name);
    }, 260);
    setTimeout(() => {
      p.busy = false;
    }, 520);
  };

  W.grabStone = () => {
    const p = W.player;
    const o = W.find('stone');
    if (!o) return;
    G().state.carry = true;
    W.objs = W.objs.filter((q) => q !== o);
    L.Audio.sfx('pop');
    G().save();
    L.UI.toast('stone', 'Stai portando un sasso. Appoggialo dove vuoi.');
  };
  W.dropStone = () => {
    const p = W.player;
    const s = G().state;
    const pl = W.find('plate');
    let x = p.x + 0.4 * p.face;
    let y = p.y + 0.4 * p.face;
    if (!W.onGround(x, y)) { x = p.x; y = p.y; }
    s.carry = false;
    const near = pl && Math.hypot(p.x - pl.x, p.y - pl.y) < 2.0;
    if (near && !G().flag('gate_open')) {
      s.stone = { x: 6, y: 3 };
      add({ id: 'stone_set', kind: 'stone', x: 6, y: 3, r: 0, sort: 5, draw: (c, sx, sy) => Art.stone(c, sx, sy - 6, 0.8, false) });
      L.Audio.sfx('success');
      G().setFlag('gate_open');
      L.UI.toast('stone', 'Clic! La pedana si è abbassata e il cancello si apre.');
    } else {
      s.stone = { x: +x.toFixed(2), y: +y.toFixed(2) };
      add({
        id: 'stone', kind: 'stone', x, y, r: 0,
        draw(c, sx, sy) { Art.stone(c, sx, sy, 1, false); },
        act: { label: 'Prendi', range: 1.7, enabled: () => !G().flag('gate_open'), fn: () => W.grabStone() },
      });
      L.Audio.sfx('pop');
    }
    G().save();
  };

  W.useBoulder = () => {
    const o = W.find('boulder');
    if (!o || o.lifting) return;
    if (!G().has('frizzante', 1)) {
      return note('Un masso enorme chiude la Strettoia. Con le zampe non si muove: serve qualcosa che faccia tantissime bolle.');
    }
    G().remove('frizzante', 1);
    o.lifting = true;
    W.player.busy = true;
    L.Audio.sfx('whoosh');
  };
  W.useThicket = () => {
    const o = W.find('thicket');
    if (!o) return;
    if (!G().has('profumata', 1)) {
      return note(G().flag('puzzle_story')
        ? 'Tra le alghe fitte sembra che qualcuno ti stia guardando. Forse è timido: un buon profumo potrebbe aiutare.'
        : 'Un cespuglio di alghe molto fitto. Si muove piano nella corrente.');
    }
    G().remove('profumata', 1);
    L.Audio.sfx('success');
    L.UI.dialogue(
      [
        say('narr', 'Il dolce profumo si spande tra le alghe. Due piccoli occhi spuntano dal cespuglio.'),
        say('fiocco', 'Che buon profumo... Posso uscire?'),
        say('narr', 'Fiocco esce dal nascondiglio. Ora riportalo da Pino!'),
      ],
      {
        onEnd: () => {
          G().setFlag('fiocco_found');
          W.objs = W.objs.filter((q) => q !== o);
        },
      }
    );
  };

  // Enigma ambientale aggiuntivo: accordare le conchiglie nell’ordine scoperto.
  W.tuneCurrent = (color) => {
    if (!G().flag('puzzle_letters')) {
      return note('La conchiglia emette un suono confuso. Nori sembra sapere come ascoltarla.');
    }
    const s = G().state;
    const order = s.currentOrder || [];
    const progress = s.currentProgress || 0;
    const names = { coral: 'corallo', gold: 'oro', teal: 'turchese' };
    if (color !== order[progress]) {
      s.currentProgress = 0;
      G().save();
      L.Audio.sfx('soft');
      L.UI.toast('conchiglia', 'La melodia ricomincia: cerca prima la conchiglia color ' + names[order[0]] + '.');
      return;
    }
    s.currentProgress = progress + 1;
    G().save();
    L.Audio.sfx('collect');
    if (s.currentProgress >= order.length) {
      G().setFlag('currents_aligned');
      L.UI.dialogue([
        say('narr', 'Le tre conchiglie rispondono una all’altra. Una melodia attraversa tutto il giardino.'),
        say('nori', 'Hai seguito la corrente! Torna da me: conosco un modo per custodire questo canto.'),
      ]);
    } else {
      L.UI.toast('conchiglia', 'La conchiglia color ' + names[color] + ' canta. Ora cerca quella color ' + names[order[s.currentProgress]] + '.');
    }
  };

  W.useHarmonyReef = () => {
    if (!G().flag('recipe_armonia')) {
      return note('I coralli sono grigi e silenziosi. Prima bisogna capire che cosa ha interrotto il loro canto.');
    }
    if (!G().has('armonia', 1)) {
      return note('Il giardino aspetta una melodia. Prepara la Pozione dell’Armonia all’Officina di Lumylla.');
    }
    L.Audio.sfx('success');
    L.UI.dialogue(
      [
        say('narr', 'Lypo versa una sola goccia. La pozione resta quasi piena nella sua borsa.'),
        say('narr', 'Il canto corre tra i rami: rosa, arancio e turchese tornano ad accendersi.'),
        say('nori', 'Il mio giardino è sveglio! Vieni da me, Lypo.'),
      ],
      { onEnd: () => G().setFlag('reef_restored') }
    );
  };

  // ---------------------------------------------------------------------------
  // AGGIORNAMENTO
  // ---------------------------------------------------------------------------
  const blockers = () => {
    if (blockerSource !== W.objs || blockerCount !== W.objs.length) {
      blockerSource = W.objs;
      blockerCount = W.objs.length;
      blockerCache = W.objs.filter((o) => o.rect || o.r > 0);
    }
    return blockerCache;
  };
  const push = (x, y, bl) => {
    for (let k = 0; k < 2; k++) {
      for (const b of bl) {
        if (b.blockActive && !b.blockActive()) continue;
        if (b.rect) {
          const r = b.rect;
          const cx = L.clamp(x, r[0], r[2]);
          const cy = L.clamp(y, r[1], r[3]);
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d < PR) {
            if (d > 1e-4) {
              x += (dx / d) * (PR - d);
              y += (dy / d) * (PR - d);
            } else {
              x = r[0] - PR;
            }
          }
        } else {
          const dx = x - b.x;
          const dy = y - b.y;
          const d = Math.hypot(dx, dy);
          const m = b.r + PR;
          if (d < m) {
            const nx = d > 1e-4 ? dx / d : 1;
            const ny = d > 1e-4 ? dy / d : 0;
            x = b.x + nx * m;
            y = b.y + ny * m;
          }
        }
      }
    }
    return [x, y];
  };

  W.update = (dt, input) => {
    if (!W.ready) return;
    W.t = (W.t || 0) + dt;
    const p = W.player;
    p.t += dt;
    const locked = p.busy || L.UI.modalOpen();
    // movimento
    let a = 0, b = 0;
    if (!locked && input) {
      a = input.a;
      b = input.b;
    }
    const mag = Math.min(1, Math.hypot(a, b));
    const SPEED = 240; // pixel di schermo al secondo
    const wd = L.screenToWorldDir(a * SPEED, b * SPEED);
    const tx = wd[0];
    const ty = wd[1];
    // Accelerazione e frenata morbide, indipendenti dal numero di fotogrammi.
    const response = locked ? 14 : mag > 0.05 ? 9.5 : 8;
    const k = 1 - Math.exp(-dt * response);
    p.vx += (tx - p.vx) * k;
    p.vy += (ty - p.vy) * k;
    if (mag > 0.05) {
      const sdx = L.isoX(p.vx, p.vy);
      if (Math.abs(sdx) > 8) p.face = sdx > 0 ? 1 : -1;
    }
    const bl = blockers();
    let nx = p.x + p.vx * dt;
    let ny = p.y;
    if (canStand(nx, ny)) p.x = nx;
    else p.vx *= Math.exp(-dt * 20);
    ny = p.y + p.vy * dt;
    if (canStand(p.x, ny)) p.y = ny;
    else p.vy *= Math.exp(-dt * 20);
    const pp = push(p.x, p.y, bl);
    if (canStand(pp[0], pp[1])) {
      const cx = pp[0] - p.x;
      const cy = pp[1] - p.y;
      const cd = Math.hypot(cx, cy);
      if (cd > 1e-5) {
        const ux = cx / cd;
        const uy = cy / cd;
        const into = p.vx * ux + p.vy * uy;
        // Elimina solo la velocita diretta contro l'ostacolo: il polpo
        // continua a scivolare naturalmente lungo il bordo.
        if (into < 0) {
          p.vx -= into * ux;
          p.vy -= into * uy;
        }
      }
      p.x = pp[0];
      p.y = pp[1];
    }
    p.speed = Math.min(1, Math.hypot(L.isoX(p.vx, p.vy), L.isoY(p.vx, p.vy)) / SPEED);
    const targetTilt = L.clamp(L.isoX(p.vx, p.vy) / SPEED, -1, 1) * 0.12;
    p.tilt += (targetTilt - p.tilt) * (1 - Math.exp(-dt * 9));
    if (p.grabT > 0) {
      p.grabT += dt / 0.5;
      if (p.grabT >= 1) p.grabT = 0;
    }

    // oggetti animati
    W.objs.forEach((o) => {
      if (o.kind === 'gate') {
        const target = G().flag('gate_open') ? 1 : 0;
        const prev = o.open;
        o.open += (target - o.open) * Math.min(1, dt * 1.6);
        if (Math.abs(target - o.open) < 0.01) o.open = target;
        if (prev < 0.5 && o.open >= 0.5 && target === 1) L.Audio.sfx('whoosh');
      }
      if (o.kind === 'boulder' && o.lifting) {
        const before = o.lift;
        o.lift += dt / 2.6;
        if (Math.floor(before * 9) !== Math.floor(o.lift * 9)) L.Audio.sfx('pop');
        if (o.lift >= 1) {
          o.lift = 1;
          o.lifting = false;
          L.Audio.sfx('success');
          p.busy = false;
          W.objs = W.objs.filter((q) => q !== o);
          G().setFlag('boulder_cleared');
          L.UI.dialogue([say('narr', 'Il masso si è sollevato e svanito tra le bolle! La Strettoia è libera.'), say('narr', 'Dall’altra parte c’è qualcuno che ti sta aspettando.')]);
        }
      }
      if (o.act && o.face !== undefined && o.kind !== 'stone') {
        // i personaggi si girano verso di te
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < 6) {
          const sdx = L.isoX(p.x, p.y) - L.isoX(o.x, o.y);
          if (Math.abs(sdx) > 10) o.face = sdx > 0 ? 1 : -1;
        }
      }
    });

    // uscite
    const area = AREAS[W.cur];
    if (!locked) {
      for (const ex of area.exits) {
        if (ex.test(p)) {
          if (G().state.carry) {
            p.x = ex.test({ x: p.x + 1 }) ? p.x - 0.5 : p.x + 0.5;
            L.UI.toast('stone', 'Prima appoggia il sasso, poi puoi andare.');
          } else {
            p.busy = true;
            G().changeArea(ex.to, ex.x, ex.y);
          }
        }
      }
    }

    // oggetto interagibile più vicino
    W.near = null;
    if (!locked) {
      if (G().state.carry) {
        W.near = { label: 'Appoggia', fn: () => W.dropStone(), obj: null };
      } else {
        let best = 1e9;
        W.objs.forEach((o) => {
          if (!o.act) return;
          if (o.act.enabled && !o.act.enabled()) return;
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          const score = d - (o.kind === 'pickup' ? 0.4 : 0);
          if (d <= o.act.range && score < best) {
            best = score;
            W.near = { label: o.act.label, fn: o.act.fn, obj: o };
          }
        });
      }
    }

    // indicatore dell'obiettivo
    W.marker = null;
    const ob = G().settings.guide ? L.Quests.objective() : null;
    if (ob && ob.target) {
      const ta = AREA_OF[ob.target];
      if (ta === W.cur) {
        const t = W.find(ob.target) || (ob.target === 'exit_forest' ? W.find('exit_forest') : null);
        if (t) W.marker = { x: t.x, y: t.y, kind: 'here' };
      } else if (ta) {
        const routes = AREAS[W.cur].exitMarkers || {};
        const em = routes[ta] || AREAS[W.cur].exitMarker;
        W.marker = { x: em.x, y: em.y, kind: 'exit' };
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Azione principale (pulsante grande / Spazio)
  // ---------------------------------------------------------------------------
  W.act = () => {
    if (!W.ready || W.player.busy || L.UI.modalOpen()) return;
    L.Audio.init();
    if (W.near && W.near.fn) {
      L.Audio.sfx('click');
      W.near.fn();
    }
  };
})();

/* 60-render.js: disegno della scena isometrica (terreno, oggetti ordinati in profondità, indicatori). */
(function () {
  'use strict';
  const L = window.L;
  const Art = L.Art;
  const R = (L.Render = { w: 800, h: 600, dpr: 1 });
  let cv, c;
  const groundCache = {};
  const groundCacheOrder = [];
  let backgroundCanvas = null;
  let backgroundContext = null;
  let backgroundTime = -1;
  let vignetteGradient = null;
  let sortedSource = null;
  let sortedLength = -1;
  let sortedObjects = [];
  const playerToken = { isPlayer: true };
  const parts = [];
  const particleCount = 8;
  for (let i = 0; i < particleCount; i++) parts.push({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 4.5, s: 0.015 + Math.random() * 0.04, ph: Math.random() * 6, z: 0.3 + Math.random() * 0.7 });
  const titleArt = {
    kelpLeft: { n: 4, seed: 4 },
    kelpRight: { n: 4, seed: 8 },
    coralLeft: { hue: 'pink', seed: 5 },
    coralRight: { hue: 'orange', seed: 17 },
  };

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => {
    const A = hex(a);
    const B = typeof b === 'string' ? hex(b) : b;
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };

  R.init = (canvas) => {
    cv = canvas;
    c = cv.getContext('2d');
    R.resize();
    window.addEventListener('resize', R.resize);
  };
  R.resize = () => {
    if (!cv) return;
    const r = cv.parentElement.getBoundingClientRect();
    // Modalita leggera: una risoluzione interna 1x evita che i display Retina
    // moltiplichino per quattro il lavoro della GPU.
    R.dpr = 1;
    R.w = Math.max(100, Math.round(r.width));
    R.h = Math.max(100, Math.round(r.height));
    cv.width = Math.round(R.w * R.dpr);
    cv.height = Math.round(R.h * R.dpr);
    cv.style.width = R.w + 'px';
    cv.style.height = R.h + 'px';
    backgroundCanvas = null;
    backgroundContext = null;
    backgroundTime = -1;
    vignetteGradient = null;
  };
  R.size = () => ({ w: R.w, h: R.h });

  // ---------------------------------------------------------------------------
  // Terreno: costruito una sola volta per area su una tela nascosta
  // ---------------------------------------------------------------------------
  const P = (x, y) => [L.isoX(x, y), L.isoY(x, y)];
  const buildGround = (areaId) => {
    const area = L.World.AREAS[areaId];
    const tiles = {};
    const bridge = {};
    area.grounds.forEach((g) => {
      for (let i = g.r[0]; i < g.r[2]; i++) for (let j = g.r[1]; j < g.r[3]; j++) {
        tiles[i + ',' + j] = true;
        if (g.bridge) bridge[i + ',' + j] = true;
      }
    });
    const has = (i, j) => !!tiles[i + ',' + j];
    const b = L.World.bounds;
    const ox = b.minX - 120;
    const oy = b.minY - 100;
    const W = Math.ceil(b.maxX - b.minX + 240);
    const H = Math.ceil(b.maxY - b.minY + 330);
    const cvs = document.createElement('canvas');
    cvs.width = W;
    cvs.height = H;
    const g = cvs.getContext('2d');
    g.translate(-ox, -oy);
    const list = Object.keys(tiles).map((k) => k.split(',').map(Number)).sort((a, b2) => a[0] + a[1] - (b2[0] + b2[1]));
    const D = 46;
    const forest = areaId === 'forest';
    // pareti laterali con dissolvenza nel mare
    list.forEach(([i, j]) => {
      const bri = bridge[i + ',' + j];
      const faces = [];
      if (!has(i + 1, j)) faces.push([P(i + 1, j), P(i + 1, j + 1), 0.62]);
      if (!has(i, j + 1)) faces.push([P(i, j + 1), P(i + 1, j + 1), 0.78]);
      faces.forEach((f) => {
        const base = bri ? '#B89468' : area.sand[0];
        const grd = g.createLinearGradient(0, f[0][1], 0, f[0][1] + D + 32);
        grd.addColorStop(0, mix(base, [60, 70, 90], 1 - f[2]));
        grd.addColorStop(0.55, mix(base, [60, 100, 130], 0.55 + (1 - f[2]) * 0.3).replace('rgb', 'rgba').replace(')', ',0.7)'));
        grd.addColorStop(1, 'rgba(95,168,188,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(f[0][0], f[0][1]);
        g.lineTo(f[1][0], f[1][1]);
        g.lineTo(f[1][0], f[1][1] + D + 32);
        g.lineTo(f[0][0], f[0][1] + D + 32);
        g.closePath();
        g.fill();
      });
    });
    // superfici
    const pathTiles = (i, j) =>
      areaId === 'community' && ((j >= 6 && j < 8 && i >= 11) || (i >= 9 && i < 10 && j >= 3 && j < 7));
    list.forEach(([i, j]) => {
      const bri = bridge[i + ',' + j];
      const h = L.hash(i, j);
      let col = mix(area.sand[(i + j) & 1], h > 0.5 ? [255, 250, 235] : [190, 170, 140], 0.07 + h * 0.06);
      if (pathTiles(i, j)) col = mix('#F6EAD2', [255, 255, 255], 0.35);
      if (bri) col = mix('#D5B487', [255, 240, 210], h * 0.12);
      const a = P(i, j), r = P(i + 1, j), bt = P(i + 1, j + 1), l = P(i, j + 1);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(r[0], r[1]);
      g.lineTo(bt[0], bt[1]);
      g.lineTo(l[0], l[1]);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      if (bri) {
        // assi di legno e bordi
        g.strokeStyle = 'rgba(110,74,40,.4)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo((a[0] + l[0]) / 2, (a[1] + l[1]) / 2);
        g.lineTo((r[0] + bt[0]) / 2, (r[1] + bt[1]) / 2);
        g.stroke();
      } else {
        g.strokeStyle = 'rgba(255,255,255,.10)';
        g.lineWidth = 1;
        g.stroke();
      }
      if (!bri) {
        const n = 3 + Math.floor(h * 4);
        for (let k = 0; k < n; k++) {
          const u = L.hash(i * 7 + k, j * 13);
          const v = L.hash(i * 11, j * 5 + k);
          const wx = i + u, wy = j + v;
          const q = P(wx, wy);
          if (forest && k % 3 === 0) {
            g.strokeStyle = 'rgba(70,140,100,.55)';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(q[0], q[1]);
            g.lineTo(q[0] - 2, q[1] - 7);
            g.moveTo(q[0] + 3, q[1]);
            g.lineTo(q[0] + 5, q[1] - 6);
            g.stroke();
          } else {
            g.fillStyle = k % 2 ? 'rgba(255,255,255,.35)' : 'rgba(150,120,90,.22)';
            g.beginPath();
            g.ellipse(q[0], q[1], 2.2, 1.2, 0, 0, L.TAU);
            g.fill();
          }
        }
      }
    });
    // piazza della comunità
    if (areaId === 'community') {
      const pc = P(9.5, 7);
      [[3.4, '#F2DFC0'], [2.9, '#F8ECD6'], [2.0, '#EFD7B3']].forEach((q) => {
        g.beginPath();
        g.ellipse(pc[0], pc[1], 90.5 * q[0], 45.25 * q[0], 0, 0, L.TAU);
        g.fillStyle = q[1];
        g.fill();
      });
      g.strokeStyle = 'rgba(190,150,110,.45)';
      g.lineWidth = 3;
      for (let k = 0; k < 12; k++) {
        const th = (k / 12) * L.TAU;
        g.beginPath();
        g.moveTo(pc[0] + Math.cos(th) * 90.5 * 2.0, pc[1] + Math.sin(th) * 45.25 * 2.0);
        g.lineTo(pc[0] + Math.cos(th) * 90.5 * 2.9, pc[1] + Math.sin(th) * 45.25 * 2.9);
        g.stroke();
      }
      Art.starShape(g, pc[0], pc[1], 26, 12, 'rgba(238,138,104,.55)');
    }
    groundCache[areaId] = { cvs, ox, oy };
    groundCacheOrder.push(areaId);
    while (groundCacheOrder.length > 1) {
      const old = groundCacheOrder.shift();
      if (old === areaId || !groundCache[old]) continue;
      // Azzerare la tela permette al browser di liberare subito la memoria grafica.
      groundCache[old].cvs.width = 0;
      groundCache[old].cvs.height = 0;
      delete groundCache[old];
    }
  };
  R.invalidate = () => {
    Object.keys(groundCache).forEach((k) => {
      groundCache[k].cvs.width = 0;
      groundCache[k].cvs.height = 0;
      delete groundCache[k];
    });
    groundCacheOrder.length = 0;
  };

  // ---------------------------------------------------------------------------
  // Fotogramma
  // ---------------------------------------------------------------------------
  const drawBackground = (t, cam) => {
    // Il fondale cambia molto lentamente: ridisegnare gradienti grandi 60 volte
    // al secondo era uno dei costi maggiori. Viene aggiornato 4 volte al secondo
    // e negli altri fotogrammi si riusa la tela pronta.
    if (!backgroundCanvas) {
      backgroundCanvas = document.createElement('canvas');
      backgroundCanvas.width = Math.ceil(R.w);
      backgroundCanvas.height = Math.ceil(R.h);
      backgroundContext = backgroundCanvas.getContext('2d');
    }
    if (backgroundTime < 0 || t - backgroundTime >= 0.25) {
      backgroundTime = t;
      const g = backgroundContext;
      const sky = g.createLinearGradient(0, 0, 0, R.h);
      sky.addColorStop(0, '#CFE9F1');
      sky.addColorStop(0.55, '#8CC4D3');
      sky.addColorStop(1, '#5FA3B8');
      g.fillStyle = sky;
      g.fillRect(0, 0, R.w, R.h);
      const rayCount = 2;
      for (let i = 0; i < rayCount; i++) {
        const x0 = ((i * 0.4 + 0.05) * R.w + Math.sin(t * 0.15 + i) * 40 - cam.x * 0.04) % (R.w + 200) - 100;
        const a = 0.06 + Math.sin(t * 0.4 + i * 1.7) * 0.025;
        const gr = g.createLinearGradient(x0, 0, x0 + 160, R.h);
        gr.addColorStop(0, 'rgba(255,255,255,' + a * 2 + ')');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x0, 0);
        g.lineTo(x0 + 90, 0);
        g.lineTo(x0 + 260, R.h);
        g.lineTo(x0 + 80, R.h);
        g.closePath();
        g.fill();
      }
    }
    c.drawImage(backgroundCanvas, 0, 0, R.w, R.h);
  };
  const drawParticles = (t, cam, dt) => {
    parts.forEach((p) => {
      p.y -= p.s * dt * (0.6 + p.z);
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      const x = ((p.x * R.w + Math.sin(t * 0.8 + p.ph) * 14 - cam.x * 0.06 * p.z) % R.w + R.w) % R.w;
      const y = p.y * R.h;
      c.beginPath();
      c.arc(x, y, p.r * p.z, 0, L.TAU);
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.fill();
    });
  };

  const updateCamera = (dt) => {
    const W = L.World;
    const p = W.player;
    const cam = W.cam;
    cam.zoom = L.clamp(R.h / 700, 0.55, 1.35);
    const tx = L.isoX(p.x, p.y);
    const ty = L.isoY(p.x, p.y) - 30;
    if (W.snapCamera) {
      cam.x = tx;
      cam.y = ty;
      W.snapCamera = false;
    } else {
      const k = 1 - Math.exp(-dt * 5);
      cam.x += (tx - cam.x) * k;
      cam.y += (ty - cam.y) * k;
    }
    const b = W.bounds;
    const hw = R.w / 2 / cam.zoom;
    const hh = R.h / 2 / cam.zoom;
    const mx = 80;
    const cl = (v, lo, hi, half) => (hi - lo < 2 * half ? (lo + hi) / 2 : L.clamp(v, lo + half, hi - half));
    cam.x = cl(cam.x, b.minX - mx, b.maxX + mx, hw);
    cam.y = cl(cam.y, b.minY, b.maxY, hh);
  };

  const arrowShape = (x, y, s, col) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(-16, -6);
    c.lineTo(-6, -6);
    c.lineTo(-6, -22);
    c.lineTo(6, -22);
    c.lineTo(6, -6);
    c.lineTo(16, -6);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = '#27394A';
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  };

  const depthObjects = (W) => {
    if (sortedSource !== W.objs || sortedLength !== W.objs.length) {
      sortedSource = W.objs;
      sortedLength = W.objs.length;
      sortedObjects = W.objs.slice().sort((a, b) => a.sort - b.sort);
    }
    return sortedObjects;
  };

  R.frame = (dt, t) => {
    if (!c) return;
    const W = L.World;
    c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    if (!W.ready) {
      drawBackground(t, { x: 0 });
      drawParticles(t, { x: 0 }, dt);
      return;
    }
    updateCamera(dt);
    const cam = W.cam;
    drawBackground(t, cam);
    drawParticles(t, cam, dt);

    c.save();
    c.translate(R.w / 2, R.h / 2);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-cam.x, -cam.y);

    // terreno
    if (!groundCache[W.cur]) buildGround(W.cur);
    const gc = groundCache[W.cur];
    c.drawImage(gc.cvs, gc.ox, gc.oy);

    // anello sull'oggetto vicino
    const near = W.near && W.near.obj;
    if (near) {
      const sx = L.isoX(near.x, near.y);
      const sy = L.isoY(near.x, near.y);
      const pul = 1 + Math.sin(t * 5) * 0.06;
      c.beginPath();
      c.ellipse(sx, sy, 50 * pul, 25 * pul, 0, 0, L.TAU);
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.fill();
    }

    // oggetti e polpo ordinati in profondità
    const p = W.player;
    const base = depthObjects(W);
    const playerSort = p.x + p.y;
    let lo = 0, hi = base.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (base[mid].sort <= playerSort) lo = mid + 1;
      else hi = mid;
    }
    const list = base.slice();
    list.splice(lo, 0, playerToken);
    const left = cam.x - R.w / 2 / cam.zoom - 260;
    const right = cam.x + R.w / 2 / cam.zoom + 260;
    const top = cam.y - R.h / 2 / cam.zoom - 260;
    const bot = cam.y + R.h / 2 / cam.zoom + 260;
    const gate = L.Game.state;
    list.forEach((o) => {
      if (o.isPlayer) {
        const sx = L.isoX(p.x, p.y);
        const sy = L.isoY(p.x, p.y);
        Art.octopus(c, sx, sy, {
          t: p.t,
          face: p.face,
          speed: p.speed,
          vx: L.isoX(p.vx, p.vy) / 240,
          vy: L.isoY(p.vx, p.vy) / 240,
          tilt: p.tilt,
          stars: gate.stars,
          crown: !!(gate.inv && gate.inv.corona_corallo),
          carry: gate.carry,
          grab: p.grabT > 0 ? Math.sin(Math.PI * p.grabT) : 0,
          gdx: p.face,
          lookx: p.face,
          looky: 0,
        });
        return;
      }
      if (!o.draw) return;
      const sx = L.isoX(o.x, o.y);
      const sy = L.isoY(o.x, o.y);
      if (sx < left || sx > right || sy < top || sy > bot + 120) return;
      o.draw(c, sx, sy, t);
      if (o.bubble) {
        const txt = o.bubble();
        if (txt) {
          const by = sy - 150 + Math.sin(t * 4) * 3;
          c.font = '800 20px system-ui, sans-serif';
          const wd = c.measureText(txt).width + 26;
          c.fillStyle = '#FFFFFF';
          c.strokeStyle = '#27394A';
          c.lineWidth = 3;
          c.beginPath();
          c.roundRect(sx - wd / 2, by - 30, wd, 36, 14);
          c.fill();
          c.stroke();
          c.beginPath();
          c.moveTo(sx - 8, by + 5);
          c.lineTo(sx, by + 16);
          c.lineTo(sx + 8, by + 5);
          c.fillStyle = '#FFFFFF';
          c.fill();
          c.fillStyle = '#27394A';
          c.textAlign = 'center';
          c.fillText(txt, sx, by - 5);
        }
      }
    });

    // indicatore dell'obiettivo (sopra il bersaglio)
    const m = W.marker;
    let edge = null;
    if (m) {
      const mx = L.isoX(m.x, m.y);
      const my = L.isoY(m.x, m.y);
      const scx = (mx - cam.x) * cam.zoom + R.w / 2;
      const scy = (my - 90 - cam.y) * cam.zoom + R.h / 2;
      const inset = 64;
      if (scx < inset || scx > R.w - inset || scy < inset + 40 || scy > R.h - inset) edge = { scx, scy };
      else {
        arrowShape(mx, my - 150 + Math.sin(t * 4) * 8, 1.15, '#F2C14E');
      }
    }
    c.restore();

    // freccia sul bordo dello schermo quando l'obiettivo è fuori vista
    if (edge) {
      const cx = R.w / 2;
      const cy = R.h / 2;
      const dx = edge.scx - cx;
      const dy = edge.scy - cy;
      const k = Math.min((R.w / 2 - 70) / Math.abs(dx || 1e-3), (R.h / 2 - 90) / Math.abs(dy || 1e-3));
      const ax = cx + dx * k;
      const ay = cy + dy * k;
      c.save();
      c.translate(ax, ay);
      c.rotate(Math.atan2(dy, dx) - Math.PI / 2 + Math.PI);
      c.rotate(Math.PI);
      arrowShape(0, 0, 0.9 + Math.sin(t * 4) * 0.06, '#F2C14E');
      c.restore();
    }

    // vignettatura morbida
    if (!vignetteGradient) {
      vignetteGradient = c.createRadialGradient(R.w / 2, R.h / 2, Math.min(R.w, R.h) * 0.45, R.w / 2, R.h / 2, Math.max(R.w, R.h) * 0.75);
      vignetteGradient.addColorStop(0, 'rgba(31,74,94,0)');
      vignetteGradient.addColorStop(1, 'rgba(31,74,94,.25)');
    }
    c.fillStyle = vignetteGradient;
    c.fillRect(0, 0, R.w, R.h);
  };

  // schermata titolo: scena animata senza partita
  R.title = (dt, t) => {
    if (!c) return;
    c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    drawBackground(t, { x: t * 20 });
    drawParticles(t, { x: t * 20 }, dt);
    const u = Math.min(R.w, R.h * 1.4) / 900;
    const gy = R.h * 0.86;
    // fondale con sabbia e alghe
    c.fillStyle = 'rgba(246,234,210,.95)';
    c.beginPath();
    c.moveTo(0, gy);
    c.bezierCurveTo(R.w * 0.3, gy - 34 * u, R.w * 0.7, gy + 20 * u, R.w, gy - 18 * u);
    c.lineTo(R.w, R.h);
    c.lineTo(0, R.h);
    c.closePath();
    c.fill();
    titleArt.kelpLeft.t = t; titleArt.kelpLeft.h = 260 * u; titleArt.kelpLeft.s = 1.2 * u;
    titleArt.kelpRight.t = t; titleArt.kelpRight.h = 240 * u; titleArt.kelpRight.s = 1.2 * u;
    titleArt.coralLeft.t = t; titleArt.coralLeft.s = 2 * u;
    titleArt.coralRight.t = t; titleArt.coralRight.s = 2.2 * u;
    Art.kelp(c, R.w * 0.08, gy + 10 * u, titleArt.kelpLeft);
    Art.kelp(c, R.w * 0.93, gy + 6 * u, titleArt.kelpRight);
    Art.coral(c, R.w * 0.18, gy + 14 * u, titleArt.coralLeft);
    Art.coral(c, R.w * 0.84, gy + 18 * u, titleArt.coralRight);
    Art.house(c, R.w * 0.8, gy - 6 * u, { tint: 'peach', s: 1.2 * u });
    Art.house(c, R.w * 0.2, gy - 2 * u, { tint: 'powder', s: 1.0 * u, flag: true });
    Art.octopus(c, R.w * 0.5, gy - 10 * u + Math.sin(t) * 6, { t, face: 1, speed: 0.15, stars: 3, scale: 2.0 * u });
  };
})();

/* 70-input.js: tastiera e joystick virtuale (compare dove tocchi, nella metà sinistra dello schermo). */
(function () {
  'use strict';
  const L = window.L;
  const I = (L.Input = { a: 0, b: 0 });
  const keys = {};
  let joy = null; // {id, x0, y0}
  let joyEl, knobEl;

  const recompute = () => {
    let a = 0, b = 0;
    if (keys.ArrowLeft || keys.a) a -= 1;
    if (keys.ArrowRight || keys.d) a += 1;
    if (keys.ArrowUp || keys.w) b -= 1;
    if (keys.ArrowDown || keys.s) b += 1;
    if (a && b) { a *= 0.7071; b *= 0.7071; }
    if (joy) { a = joy.a; b = joy.b; }
    I.a = a;
    I.b = b;
  };

  I.init = (stage) => {
    joyEl = L.h('div', { class: 'joy', 'aria-hidden': 'true' });
    knobEl = L.h('div', { class: 'knob' });
    joyEl.appendChild(knobEl);
    stage.appendChild(joyEl);

    window.addEventListener('keydown', (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(k)) {
        keys[k] = true;
        recompute();
        if (k.startsWith('Arrow')) e.preventDefault();
        L.Audio.init();
      } else if (k === ' ' || k === 'e' || k === 'Enter') {
        if (!(e.target && e.target.tagName === 'BUTTON')) {
          e.preventDefault();
          if (!e.repeat) L.emit('act');
        }
      } else if (k === 'Escape') {
        L.emit('escape');
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k in keys) {
        keys[k] = false;
        recompute();
      }
    });
    window.addEventListener('blur', () => {
      Object.keys(keys).forEach((k) => (keys[k] = false));
      joy = null;
      joyEl.style.display = 'none';
      recompute();
    });

    stage.addEventListener('pointerdown', (e) => {
      if (L.UI.modalOpen() || joy) return;
      if (e.target.closest('button, .hud, .screen')) return;
      const r = stage.getBoundingClientRect();
      if (e.clientX - r.left > r.width * 0.6) return;
      L.Audio.init();
      joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, a: 0, b: 0 };
      joyEl.style.display = 'block';
      joyEl.style.left = e.clientX - r.left + 'px';
      joyEl.style.top = e.clientY - r.top + 'px';
      knobEl.style.transform = 'translate(0,0)';
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* niente */ }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!joy || e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.x0;
      let dy = e.clientY - joy.y0;
      const R = 58;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
      knobEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      const m = Math.min(1, d / R);
      joy.a = d > 8 ? (dx / (d || 1)) * m : 0;
      joy.b = d > 8 ? (dy / (d || 1)) * m : 0;
      recompute();
    });
    const end = (e) => {
      if (!joy || e.pointerId !== joy.id) return;
      joy = null;
      joyEl.style.display = 'none';
      recompute();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  };
  I.reset = () => {
    joy = null;
    Object.keys(keys).forEach((k) => (keys[k] = false));
    if (joyEl) joyEl.style.display = 'none';
    recompute();
  };
})();

/* 80-ui.js: interfaccia (menu, HUD, dialoghi con voce, diario, zaino, impostazioni, ricompense). */
(function () {
  'use strict';
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const UI = (L.UI = {});

  // ---- Icone SVG semplici ----
  const ICONS = {
    pause: '<path d="M8 5v14M16 5v14" />',
    music: '<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
    musicOff: '<path d="M9 13V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/><path d="M3 3l18 18"/>',
    bag: '<path d="M6 9h12l1 11H5L6 9z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
    book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1V5z"/><path d="M12 6v13"/>',
    speaker: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9c1.5 1.5 1.5 4.500 0 6M18.500 6.500c3 3 3 8 0 11"/>',
    star: '<path d="M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7L12 3z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4V5z"/>',
    hand: '<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5M11 11V4.500a1.500 1.500 0 0 1 3 0V11M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 6-6 6-3 0-4-2-6-5l-1-2a1.500 1.500 0 0 1 2.500-1.500L8 14"/>',
    down: '<path d="M12 4v14M6 12l6 6 6-6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/>',
    sparkle: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
    replay: '<path d="M4 12a8 8 0 1 0 3-6.200M4 4v5h5"/>',
    lightbulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.700.700 1 1.500 1 2.500h6c0-1 .300-1.800 1-2.500A6 6 0 0 0 12 3z"/>',
    text: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  };
  const ico = (n, cls) =>
    h('span', { class: 'ico ' + (cls || ''), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>' });
  UI.ico = ico;
  const ACT_ICON = { Parla: 'chat', Raccogli: 'hand', Prendi: 'hand', Appoggia: 'down', Usa: 'sparkle', Gioca: 'sparkle', Osserva: 'eye', Prepara: 'flask', Leggi: 'book' };

  // ---- Pila di finestre (modali) ----
  const stack = [];
  let screens, hud, app, musicB, gameBackB;
  let fading = 0;
  UI.modalOpen = () => stack.length > 0 || fading > 0;
  UI.isOpen = (n) => stack.some((m) => m.name === n);
  UI.openModal = (name, el, opts) => {
    opts = opts || {};
    UI.closeModal(name);
    el.classList.add('overlay');
    if (opts.pass) el.classList.add('pass');
    stack.push({ name, el, onClose: opts.onClose, closable: opts.closable !== false });
    screens.appendChild(el);
    L.Input.reset();
    return el;
  };
  UI.closeModal = (name) => {
    const i = stack.findIndex((m) => m.name === name);
    if (i < 0) return;
    const m = stack.splice(i, 1)[0];
    m.el.remove();
    if (m.onClose) m.onClose();
  };
  UI.closeAll = () => {
    while (stack.length) UI.closeModal(stack[stack.length - 1].name);
  };
  const focusFirst = (el) => {
    const b = el.querySelector('button.primary, button');
    if (b) b.focus({ preventScroll: true });
  };

  UI.fade = (cb) => {
    fading++;
    const f = L.$('#fade');
    f.classList.add('on');
    setTimeout(() => {
      try { cb(); } catch (e) { console.error(e); }
      setTimeout(() => {
        f.classList.remove('on');
        fading--;
      }, 120);
    }, 330);
  };

  // ---- Avvisi brevi ----
  let toastT = 0;
  UI.toast = (item, text) => {
    const el = L.$('#toast');
    el.innerHTML = '';
    el.appendChild(h('img', { src: L.Icons.item(item, 48), alt: '' }));
    el.appendChild(h('span', { text }));
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('on'), 2800);
  };

  // ===========================================================================
  // DIALOGO
  // ===========================================================================
  UI.readAloud = (el, txt) => {
    const words = [];
    const re = /\S+/g;
    let match;
    while ((match = re.exec(txt))) words.push({ s: match.index, e: re.lastIndex });

    const groups = [];
    let current = [];
    const closesPhrase = (word) => /[.!?;:,…](?:["'»”’\)\]]*)$/.test(word);
    words.forEach((word) => {
      current.push(word);
      if (current.length === 3 || closesPhrase(txt.slice(word.s, word.e))) {
        groups.push(current);
        current = [];
      }
    });
    if (current.length) groups.push(current);

    el.innerHTML = '';
    const off = 0;
    let cursor = 0;
    const spokenGroups = groups.map((group) => {
      const first = group[0];
      const lastW = group[group.length - 1];
      if (first.s > cursor) el.appendChild(document.createTextNode(txt.slice(cursor, first.s)));
      const span = h('span', {
        class: 'rw',
        'data-t': txt.slice(first.s - off, lastW.e - off),
        text: txt.slice(first.s - off, lastW.e - off),
      });
      el.appendChild(span);
      cursor = lastW.e;
      return { start: first.s, end: lastW.e, el: span };
    });
    if (cursor < txt.length) el.appendChild(document.createTextNode(txt.slice(cursor)));

    let active = null;
    let pending = null;
    let timer = 0;
    let activeSince = 0;
    const clear = () => {
      clearTimeout(timer);
      timer = 0;
      pending = null;
      if (active) active.classList.remove('on');
      active = null;
      activeSince = 0;
    };
    const activate = (span) => {
      if (!span || span === active) return;
      if (active) active.classList.remove('on');
      active = span;
      activeSince = performance.now();
      if (G().settings.highlight !== false) active.classList.add('on');
    };
    const mark = (boundary) => {
      if (!spokenGroups.length || G().settings.highlight === false) return;
      const at = boundary.charIndex || 0;
      const next = spokenGroups.find((group) => (at >= group.start && at < group.end) || group.start >= at);
      if (!next || next.el === active || next.el === pending) return;
      const wait = active ? Math.max(0, 480 - (performance.now() - activeSince)) : 0;
      if (!wait) {
        clearTimeout(timer);
        timer = 0;
        pending = null;
        activate(next.el);
        return;
      }
      pending = next.el;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const span = pending;
        pending = null;
        timer = 0;
        activate(span);
      }, wait);
    };
    const finish = () => {
      pending = null;
      clearTimeout(timer);
      timer = 0;
      const wait = active ? Math.max(0, 480 - (performance.now() - activeSince)) : 0;
      if (wait) timer = setTimeout(clear, wait);
      else clear();
    };
    return { mark, clear, finish };
  };

  const dq = [];
  let dlg = null;
  UI.dialogue = (lines, opts) => {
    opts = opts || {};
    if (dlg) {
      dq.push([lines, opts]);
      return;
    }
    let i = 0;
    let textShown = true;
    const portrait = h('img', { class: 'portrait', alt: '' });
    const name = h('div', { class: 'dname' });
    const txt = h('p', { class: 'dtext', 'aria-live': 'polite' });
    const hear = h('button', { class: 'btn round', 'aria-label': 'Riascolta', on: { click: () => speak() } }, ico('speaker'));
    const showTxt = h('button', { class: 'btn round', 'aria-label': 'Mostra il testo', on: { click: () => { textShown = true; paint(); } } }, ico('text'));
    const nextBtn = h('button', { class: 'btn primary next', on: { click: () => advance() } }, h('span', { text: 'Avanti' }), ico('next'));
    const panel = h('div', { class: 'dlg' }, portrait, h('div', { class: 'dbody' }, name, txt), h('div', { class: 'dbtns' }, hear, showTxt, nextBtn));
    const wrap = h('div', { class: 'dlgwrap' }, panel);
    const cur = () => lines[i];
    let reading = null;
    const clearReading = () => {
      if (reading) reading.clear();
    };
    const paintWords = (text) => {
      reading = UI.readAloud(txt, text);
    };
    const markReading = (boundary) => {
      if (textShown && reading) reading.mark(boundary);
    };
    const speak = () => {
      const l = cur();
      clearReading();
      if (L.Audio.supported && G().settings.voice > 0) {
        L.Audio.speak(l.text, l.who, { onboundary: markReading, onend: () => { if (reading) reading.finish(); } });
      }
    };
    const paint = () => {
      const l = cur();
      const sp = L.SPEAKERS[l.who] || L.SPEAKERS.narr;
      portrait.src = L.Icons.portrait(l.who);
      name.textContent = sp.name;
      const hasVoice = L.Audio.supported && G().settings.voice > 0;
      const show = textShown || !hasVoice;
      if (show) paintWords(l.text);
      else {
        txt.textContent = '…';
        reading = null;
      }
      txt.classList.toggle('hid', !show);
      showTxt.style.display = show ? 'none' : '';
      hear.style.display = hasVoice ? '' : 'none';
      nextBtn.firstChild.textContent = i === lines.length - 1 ? 'Ok' : 'Avanti';
    };
    const close = () => {
      clearReading();
      L.Audio.stopVoice();
      UI.closeModal('dialogue');
      dlg = null;
      if (opts.onEnd) {
        try { opts.onEnd(); } catch (e) { console.error(e); }
      }
      if (!dlg && dq.length) {
        const n = dq.shift();
        UI.dialogue(n[0], n[1]);
      }
    };
    const advance = () => {
      clearReading();
      L.Audio.stopVoice();
      L.Audio.sfx('click');
      if (i < lines.length - 1) {
        i++;
        textShown = G().settings.subtitles;
        paint();
        if (G().settings.autoRead) speak();
      } else close();
    };
    dlg = { advance };
    textShown = G().settings.subtitles;
    UI.openModal('dialogue', wrap, { pass: true, closable: false });
    paint();
    nextBtn.focus({ preventScroll: true });
    if (G().settings.autoRead) speak();
  };
  UI.talk = (d, obj) => {
    if (!d) return;
    if (obj) obj.talking = 1;
    UI.dialogue(d.lines, {
      onEnd: () => {
        if (obj) obj.talking = 0;
        if (d.onEnd) d.onEnd();
      },
    });
  };

  // ===========================================================================
  // STELLA DI LUMYLLA
  // ===========================================================================
  UI.starCard = (o) => {
    const acc = o.accessory;
    const card = h(
      'div',
      { class: 'card center star-card', role: 'dialog', 'aria-label': 'Stella di Lumylla' },
      h('img', { class: 'bigstar', src: L.Icons.item('star', 120), alt: '' }),
      h('h2', { text: o.title }),
      h('p', { text: 'Hai ottenuto una Stella di Lumylla! (' + o.stars + ' su 3)' }),
      o.extra ? h('p', { text: o.extra }) : null,
      acc ? h('p', { class: 'acc', text: 'Il tuo polpo adesso ha ' + acc.name + '.' }) : null,
      h('button', { class: 'btn primary', on: { click: () => close() } }, h('span', { text: 'Continua' }), ico('next'))
    );
    const wrap = h('div', { class: 'dim' }, card);
    const close = () => {
      UI.closeModal('star');
      if (o.final && !G().flag('finale_seen')) {
        const fin = L.Talk.finale();
        UI.dialogue(fin.lines, {
          onEnd: () => {
            G().setFlag('finale_seen');
            UI.endCard();
          },
        });
      }
    };
    UI.openModal('star', wrap, { closable: false });
    focusFirst(wrap);
    if (L.Audio.supported && G().settings.autoRead) L.Audio.speak(o.title, 'narr');
  };
  UI.endCard = () => {
    const wrap = h(
      'div',
      { class: 'dim' },
      h(
        'div',
        { class: 'card center' },
        h('img', { class: 'bigstar', src: L.Icons.item('star', 120), alt: '' }),
        h('h2', { text: 'Bravo, esploratore!' }),
        h('p', { text: 'Hai aiutato tutti gli amici di Lumylla e hai ottenuto tutte e tre le Stelle.' }),
        h('p', { text: 'Questa è la fine della versione di prova. Puoi continuare a nuotare in giro.' }),
        h('button', { class: 'btn primary', on: { click: () => UI.closeModal('end') } }, h('span', { text: 'Continua a esplorare' })),
        h('button', { class: 'btn', on: { click: () => { UI.closeModal('end'); UI.toTitle(); } } }, h('span', { text: 'Torna al menu' }))
      )
    );
    UI.openModal('end', wrap, { closable: false });
    focusFirst(wrap);
  };

  // ===========================================================================
  // HUD
  // ===========================================================================
  let musicMutedShown = null;
  const refreshMusicButton = () => {
    if (!musicB) return;
    musicMutedShown = !!G().settings.musicMuted;
    const label = musicMutedShown ? 'Attiva la musica' : 'Disattiva la musica';
    musicB.setAttribute('aria-label', label);
    musicB.setAttribute('title', label);
    musicB.classList.toggle('off', musicMutedShown);
    musicB.innerHTML = '';
    musicB.appendChild(ico(musicMutedShown ? 'musicOff' : 'music'));
  };
  const toggleMusic = () => {
    L.Audio.init();
    G().setSetting('musicMuted', !G().settings.musicMuted);
    refreshMusicButton();
    L.Audio.sfx('click');
  };
  let objText, objSpeak, starsEl, actBtn, actLabel, actIcon, invCount;
  const buildHud = () => {
    hud.innerHTML = '';
    const pauseB = h('button', { class: 'btn round hud-btn', 'aria-label': 'Pausa', on: { click: () => UI.pause() } }, ico('pause'));
    objText = h('span', { class: 'objtext' });
    objSpeak = h('button', { class: 'btn round small', 'aria-label': 'Ascolta l’obiettivo', on: { click: () => { const ob = L.Quests.objective(); L.Audio.init(); if (ob) L.Audio.speak(ob.step.text, 'narr'); } } }, ico('speaker'));
    const obj = h('div', { class: 'objective' }, objSpeak, h('button', { class: 'objbtn', 'aria-label': 'Apri il diario', on: { click: () => UI.journal() } }, objText));
    starsEl = h('div', { class: 'stars', 'aria-label': 'Stelle di Lumylla' });
    invCount = h('span', { class: 'badge' });
    const invB = h('button', { class: 'btn round hud-btn', 'aria-label': 'Zaino', on: { click: () => UI.inventory() } }, ico('bag'), invCount);
    const jB = h('button', { class: 'btn round hud-btn', 'aria-label': 'Diario', on: { click: () => UI.journal() } }, ico('book'));
    actIcon = h('span', { class: 'acticon' });
    actLabel = h('span', { class: 'actlabel' });
    actBtn = h('button', { class: 'actbtn', 'aria-label': 'Azione', on: { click: () => L.World.act() } }, actIcon, actLabel);
    const hint = h('div', { class: 'keyhint', text: 'Spazio' });
    hud.append(h('div', { class: 'hud-tl' }, pauseB), obj, h('div', { class: 'hud-tr' }, starsEl, jB, invB), h('div', { class: 'hud-br' }, actBtn, L.isTouch() ? null : hint));
    UI.refreshHud();
  };
  UI.refreshHud = () => {
    if (!G().state || !objText) return;
    const ob = L.Quests.objective();
    objText.textContent = ob ? ob.step.text : G().flag('finale_seen') ? 'Hai finito tutte le missioni. Esplora quanto vuoi!' : 'Esplora Lumylla.';
    starsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) starsEl.appendChild(h('img', { src: L.Icons.item('star', 36), alt: '', class: i < G().state.stars ? 'on' : 'off' }));
    let n = 0;
    Object.keys(G().state.inv).forEach((k) => (n += G().state.inv[k]));
    invCount.textContent = n || '';
    invCount.style.display = n ? '' : 'none';
  };
  let lastLabel = null;
  let lastModal = null;
  UI.tick = () => {
    if (musicB && musicMutedShown !== !!G().settings.musicMuted) refreshMusicButton();
    if (!actBtn) return;
    const modal = UI.modalOpen();
    const near = L.World.near;
    const lab = near && !modal ? near.label : null;
    if (lab !== lastLabel) {
      lastLabel = lab;
      actBtn.classList.toggle('on', !!lab);
      actBtn.disabled = !lab;
      if (lab) {
        actLabel.textContent = lab;
        actIcon.innerHTML = '';
        actIcon.appendChild(ico(ACT_ICON[lab] || 'hand'));
      }
    }
    if (modal !== lastModal) {
      lastModal = modal;
      app.classList.toggle('modal', modal);
    }
  };
  L.on('quest', () => UI.refreshHud());
  L.on('inv', () => UI.refreshHud());
  L.on('star', () => UI.refreshHud());
  L.on('area', () => UI.refreshHud());
  L.on('act', () => {
    if (dlg) dlg.advance();
    else if (L.mode === 'game') L.World.act();
  });
  L.on('escape', () => {
    if (!stack.length) {
      if (L.mode === 'game' && fading === 0) UI.pause();
      return;
    }
    const top = stack[stack.length - 1];
    if (top.closable) UI.closeModal(top.name);
  });

  // ===========================================================================
  // Finestre generiche
  // ===========================================================================
  const windowCard = (title, body, closeFn, extraCls) => {
    const card = h(
      'div',
      { class: 'card win ' + (extraCls || ''), role: 'dialog', 'aria-label': title },
      h('div', { class: 'winhead' }, h('button', { class: 'btn round', 'aria-label': 'Torna indietro', on: { click: closeFn } }, ico('back')), h('h2', { text: title })),
      h('div', { class: 'winbody' }, body)
    );
    return h('div', { class: 'dim' }, card);
  };

  UI.inventory = () => {
    const s = G().state;
    const detail = h('div', { class: 'itemdetail', text: 'Tocca un oggetto per saperne di più.' });
    const grid = h('div', { class: 'grid' });
    const ids = Object.keys(s.inv).filter((k) => s.inv[k] > 0);
    ids.forEach((id) => {
      const it = L.ITEMS[id];
      grid.appendChild(
        h('button', { class: 'slot', on: { click: () => { detail.textContent = ''; detail.append(h('strong', { text: it.name + '. ' }), it.desc + ' ' + it.func); } } }, h('img', { src: L.Icons.item(id, 64), alt: '' }), h('span', { class: 'sname', text: it.name }), h('span', { class: 'qty', text: '×' + s.inv[id] }))
      );
    });
    const rec = h('div', { class: 'recipes' });
    Object.keys(s.recipes).forEach((rid) => {
      const R = L.RECIPES[rid];
      const reqs = G().variant(rid).ingredients;
      rec.appendChild(
        h('div', { class: 'recipe' }, h('img', { src: L.Icons.item(R.result, 48), alt: '' }), h('div', {}, h('strong', { text: R.name }), h('div', { text: 'Servono: ' + L.fmtList(reqs) + '.' }), h('div', { class: 'muted', text: R.effect })))
      );
    });
    const body = h('div', {}, ids.length ? grid : h('p', { class: 'muted', text: 'Non hai ancora raccolto nulla.' }), detail, Object.keys(s.recipes).length ? h('h3', { text: 'Ricette' }) : null, rec);
    const el = windowCard('Zaino', body, () => UI.closeModal('inventory'));
    UI.openModal('inventory', el);
    focusFirst(el);
  };

  UI.journal = () => {
    const body = h('div', { class: 'quests' });
    L.QUESTS.forEach((q) => {
      if (!L.Quests.started(q)) return;
      const done = L.Quests.done(q);
      const cur = L.Quests.currentStep(q);
      const tracked = L.Quests.tracked() === q;
      const ul = h('ul', { class: 'steps' });
      q.steps.forEach((st) => {
        const d = G().flag(st.id);
        if (d || st === cur) ul.appendChild(h('li', { class: d ? 'done' : 'now' }, ico(d ? 'check' : 'next'), h('span', { text: st.text })));
      });
      body.appendChild(
        h('section', { class: 'quest' + (done ? ' finished' : '') }, h('h3', { text: q.title + (done ? ' (finita)' : '') }), ul,
          !done && !tracked ? h('button', { class: 'btn', on: { click: () => { L.Quests.track(q.id); UI.closeModal('journal'); UI.journal(); } } }, h('span', { text: 'Segui questa missione' })) : null,
          !done && tracked ? h('div', { class: 'muted', text: 'Stai seguendo questa missione.' }) : null)
      );
    });
    if (G().flag('talked_caso')) {
      const book = h('div', { class: 'clue-list' });
      L.CLUES.forEach((c) =>
        book.appendChild(
          G().flag(c.id)
            ? h('div', { class: 'clue' }, h('span', { class: 'clue-ico', 'aria-hidden': 'true', text: c.icon }), h('span', { class: 'ctext', text: c.text }))
            : h('div', { class: 'clue empty' }, h('span', { class: 'clue-ico', 'aria-hidden': 'true', text: '❔' }), h('span', { class: 'ctext', text: 'Un indizio ancora da trovare.' }))
        )
      );
      body.appendChild(h('h3', { text: 'Quaderno degli indizi' + (G().flag('caso_solved') ? ' (mistero risolto)' : '') }));
      body.appendChild(book);
    }
    const st = G().state;
    const acc = h('div', { class: 'accs' });
    for (let i = 0; i < 3; i++) {
      const a = L.ACCESSORIES[i];
      acc.appendChild(h('div', { class: 'acc' + (i < st.stars ? ' on' : '') }, h('img', { src: L.Icons.item('star', 40), alt: '' }), h('span', { text: i < st.stars ? a.name : 'Una sorpresa' })));
    }
    body.appendChild(h('h3', { text: 'Stelle di Lumylla' }));
    body.appendChild(acc);
    const el = windowCard('Diario', body, () => UI.closeModal('journal'));
    UI.openModal('journal', el);
    focusFirst(el);
  };

  // ---- Impostazioni ----
  const slider = (label, key, min, max, step, fmt, help) => {
    const out = h('output', { text: fmt(G().settings[key]) });
    const inp = h('input', { type: 'range', min, max, step, value: G().settings[key], 'aria-label': label, on: { input: () => { G().setSetting(key, parseFloat(inp.value)); out.textContent = fmt(parseFloat(inp.value)); } } });
    return h('label', { class: 'row', title: help }, h('span', { class: 'lab', text: label }), inp, out);
  };
  const toggle = (label, key, help) => {
    const inp = h('input', { type: 'checkbox', on: { change: () => G().setSetting(key, inp.checked) } });
    inp.checked = !!G().settings[key];
    return h('label', { class: 'row check', title: help }, inp, h('span', { class: 'lab', text: label }));
  };
  const select = (label, key, opts, help) => {
    const sel = h('select', { 'aria-label': label, on: { change: () => G().setSetting(key, sel.value) } }, opts.map((o) => h('option', { value: o[0], text: o[1] })));
    sel.value = G().settings[key];
    return h('label', { class: 'row', title: help }, h('span', { class: 'lab', text: label }), sel);
  };
  UI.settings = (onSave) => {
    const pct = (v) => Math.round(v * 100) + '%';
    const group = (title, help, items, cls) => h('section', { class: 'settings-group ' + (cls || '') }, h('h3', { text: title }), h('p', { class: 'settings-group-help', text: help }), items);
    const body = h('div', { class: 'settings' },
      group('Suoni', 'I cursori regolano il volume: a sinistra diminuisce, a destra aumenta. La velocità cambia il ritmo della narrazione.', [
        slider('Musica', 'music', 0, 1, 0.05, pct, 'Regola il volume della musica di sottofondo.'),
        toggle('Disattiva la musica', 'musicMuted', 'Attiva questa casella per giocare senza musica.'),
        slider('Voce', 'voice', 0, 1, 0.05, pct, 'Regola il volume della voce che legge testi e istruzioni.'),
        slider('Effetti', 'sfx', 0, 1, 0.05, pct, 'Regola il volume dei suoni di conferma e delle azioni.'),
        slider('Velocità della voce', 'speed', 0.75, 2, 0.05, (v) => (v * 0.82).toFixed(2) + '×', 'Sposta a sinistra per una lettura più lenta o a destra per una lettura più veloce.'),
        h('button', { class: 'btn', on: { click: () => { L.Audio.init(); L.Audio.speak('Ciao! Così suona la mia voce.', 'tarta'); } } }, ico('speaker'), h('span', { text: 'Prova la voce' })),
        L.Audio.supported ? null : h('p', { class: 'muted', text: 'Questo dispositivo non ha una voce italiana: i testi restano sempre scritti.' }),
      ]),
      group('Lettura', 'Le spunte attivano gli aiuti alla lettura; i menu permettono di scegliere carattere e dimensione del testo.', [
        toggle('Mostra i testi mentre la voce parla', 'subtitles', 'Mantiene il testo visibile durante la lettura ad alta voce.'),
        toggle('Leggi i testi ad alta voce da solo', 'autoRead', 'Avvia automaticamente la lettura di dialoghi e istruzioni.'),
        toggle('Ingrandisci la parola che viene letta', 'highlight', 'Evidenzia e ingrandisce la parola pronunciata in quel momento.'),
        select('Carattere', 'font', [['lexend', 'Lexend'], ['atkinson', 'Atkinson Hyperlegible'], ['andika', 'Andika'], ['system', 'Del dispositivo']], 'Scegli il carattere più comodo da leggere.'),
        select('Grandezza del testo', 'size', [['normal', 'Normale'], ['large', 'Grande']], 'Scegli tra testo normale e testo grande.'),
      ]),
      group('Gioco', 'Le frecce guida mostrano la direzione da seguire quando non è chiaro dove andare.', [toggle('Mostra le frecce che indicano dove andare', 'guide', 'Disattiva la casella solo se il bambino preferisce esplorare senza indicazioni.')], 'settings-game-group')
    );
    if (onSave) {
      body.prepend(h('div', { class: 'settings-intro settings-wide' },
        h('strong', { text: 'Impostazioni consigliate per bambini con dislessia' }),
        h('p', { text: 'I valori già selezionati sono adattati per favorire la migliore fruibilità del gioco: testo grande e leggibile, voce più calma, parole evidenziate e indicazioni visive. Per personalizzarli, sposta i cursori, seleziona o deseleziona le caselle e usa i menu.' })
      ));
    }
    if (G().state) {
      const row = h('div', { class: 'levels' });
      const draw = () => {
        row.innerHTML = '';
        L.LEVELS.forEach((lv) => {
          const p = L.PROFILES[lv];
          row.appendChild(h('button', { class: 'btn choice' + (G().level() === lv ? ' sel' : ''), 'aria-pressed': G().level() === lv ? 'true' : 'false', on: { click: () => { G().setLevel(lv); draw(); } } }, h('strong', { text: p.name }), h('span', { text: p.desc })));
        });
      };
      draw();
      body.appendChild(h('section', { class: 'settings-group settings-wide' },
        h('h3', { text: 'Difficoltà' }),
        h('p', { class: 'muted', text: 'Puoi cambiarla quando vuoi, senza perdere i progressi.' }),
        row
      ));
    }
    if (!L.store.persistent) body.appendChild(h('p', { class: 'muted settings-wide', text: 'Attenzione: in questo browser i salvataggi non possono essere conservati dopo la chiusura.' }));
    if (onSave) {
      body.appendChild(
        h('button', { class: 'btn primary big settings-save', on: { click: () => { UI.closeModal('settings'); onSave(); } } },
          ico('check'),
          h('span', { text: 'Salva' })
        )
      );
    }
    const el = windowCard('Impostazioni', body, () => UI.closeModal('settings'), 'settings-card');
    UI.openModal('settings', el);
    focusFirst(el);
  };

  UI.about = () => {
    const body = h('div', { class: 'about' },
      h('p', { text: 'Il Regno di Lumylla è una versione di prova giocabile. Serve a provare le funzioni prima di costruire l’app.' }),
      h('h3', { text: 'Cosa c’è' }),
      h('ul', {}, ['Due aree da esplorare: la comunità di Lumylla e la Foresta delle Alghe.', 'Tre missioni e tre Stelle di Lumylla.', 'Tre enigmi linguistici (sillabe, ortografia, ordine di una storia) e un enigma con la pedana.', 'Raccolta di ingredienti e preparazione di due miscele.', 'Tre livelli di difficoltà, cambiabili in ogni momento.'].map((t) => h('li', { text: t }))),
      h('h3', { text: 'Contenuti provvisori da far controllare' }),
      h('ul', {}, L.CONTENT_NOTES.map((t) => h('li', { text: t }))),
      h('h3', { text: 'Limiti noti' }),
      h('ul', {}, ['Grafica e animazioni sono disegnate con il codice: sono segnaposto da sostituire.', 'Le voci sono quelle del dispositivo e possono cambiare da un telefono o computer all’altro.', 'Il carattere OpenDyslexic non è incluso in questa versione.', 'La musica è generata dal codice, non è una colonna sonora vera.', 'Il gioco non è un test e non misura le capacità di chi gioca.'].map((t) => h('li', { text: t })))
    );
    const el = windowCard('Informazioni', body, () => UI.closeModal('about'));
    UI.openModal('about', el);
    focusFirst(el);
  };

  UI.pause = () => {
    // Il comando resta disponibile anche sopra dialoghi, enigmi e altre finestre.
    // Se la pausa e gia aperta, un altro tocco equivale a "Riprendi".
    if (UI.isOpen('pause')) {
      UI.closeModal('pause');
      return;
    }
    L.Audio.stopVoice();
    const btn = (label, icon, fn, cls) => h('button', { class: 'btn ' + (cls || ''), on: { click: fn } }, ico(icon), h('span', { text: label }));
    const body = h('div', { class: 'menu' },
      btn('Riprendi', 'next', () => UI.closeModal('pause'), 'primary'),
      btn('Diario', 'book', () => UI.journal()),
      btn('Zaino', 'bag', () => UI.inventory()),
      btn('Impostazioni', 'gear', () => UI.settings()),
      btn('Informazioni', 'lightbulb', () => UI.about()),
      btn('Torna al titolo', 'back', () => { UI.closeModal('pause'); G().save(); UI.toTitle(); })
    );
    const el = windowCard('Pausa', body, () => UI.closeModal('pause'), 'small');
    UI.openModal('pause', el);
    focusFirst(el);
  };

  // ===========================================================================
  // TITOLO E NUOVA PARTITA
  // ===========================================================================
  UI.toTitle = () => {
    UI.closeAll();
    // Un dialogo puo essere stato interrotto dalla pausa: non conservarlo
    // nella coda quando si torna al titolo.
    dlg = null;
    dq.length = 0;
    L.Audio.stopVoice();
    L.mode = 'title';
    app.classList.add('title');
    hud.style.display = 'none';
    if (gameBackB) gameBackB.style.display = 'none';
    L.Audio.music('calm');
    const mk = (label, fn, cls) => h('button', { class: 'btn big ' + (cls || ''), on: { click: () => { L.Audio.init(); L.Audio.music('calm'); L.Audio.sfx('click'); fn(); } } }, h('span', { text: label }));
    const has = G().hasSave();
    const el = h('div', { class: 'titlescreen' },
      h('div', { class: 'titlebox' },
        h('div', { class: 'title-head' },
          h('a', { class: 'btn round title-back', href: '/', title: L.T.back, 'aria-label': 'Torna alla pagina principale' }, ico('back')),
          h('h1', { text: L.T.title })
        ),
        h('p', { class: 'sub', text: L.T.subtitle }),
        h('div', { class: 'menu' },
          has ? mk(L.T.cont, () => UI.continueGame(), 'primary title-continue') : null,
          mk(L.T.newGame, () => (has ? UI.confirmRestart() : UI.askAge()), has ? '' : 'primary'),
          mk(L.T.settings, () => UI.settings()),
          mk('Informazioni', () => UI.about())
        )
      )
    );
    UI.openModal('title', el, { closable: false });
    focusFirst(el);
  };

  UI.askRole = () => {
    UI.closeAll();
    dlg = null;
    dq.length = 0;
    L.Audio.stopVoice();
    L.mode = 'title';
    app.classList.add('title');
    hud.style.display = 'none';
    if (gameBackB) gameBackB.style.display = 'none';
    L.Audio.music('calm');
    const parentSvg =
      '<svg class="face" viewBox="0 0 80 80" aria-hidden="true">' +
      '<path d="M42 41c-4 6-5 11-8 15M48 42c-2 6-2 11-4 16M55 42c2 6 0 12 2 17M61 40c4 6 3 11 7 15" fill="none" stroke="#e85d5d" stroke-width="7" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="31" rx="15" ry="14" fill="#e85d5d"/>' +
      '<circle cx="47" cy="30" r="3.4" fill="#fff"/>' +
      '<circle cx="57" cy="30" r="3.4" fill="#fff"/>' +
      '<circle cx="47.5" cy="30.5" r="1.7" fill="#27394a"/>' +
      '<circle cx="57.5" cy="30.5" r="1.7" fill="#27394a"/>' +
      '<path d="M47 37q5 3.5 10 0" fill="none" stroke="#8f4937" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M18 50c-5 6-5 12-8 16M24 51c-2 7-2 13-4 18M31 51c2 7 0 13 2 19M37 49c5 6 4 12 9 16" fill="none" stroke="#3979c7" stroke-width="8" stroke-linecap="round"/>' +
      '<ellipse cx="28" cy="39" rx="16" ry="15" fill="#3979c7"/>' +
      '<circle cx="22.5" cy="38" r="3.7" fill="#fff"/>' +
      '<circle cx="33.5" cy="38" r="3.7" fill="#fff"/>' +
      '<circle cx="23" cy="38.5" r="1.9" fill="#27394a"/>' +
      '<circle cx="34" cy="38.5" r="1.9" fill="#27394a"/>' +
      '<path d="M22.5 46q5.5 4 11 0" fill="none" stroke="#1f4f8d" stroke-width="2.3" stroke-linecap="round"/>' +
      '</svg>';
    const childSvg =
      '<svg class="face" viewBox="0 0 80 80" aria-hidden="true">' +
      '<path d="M28 49c-6 6-5 12-10 16M34 51c-3 6-2 12-5 17M40 52v17M46 51c3 6 2 12 5 17M52 49c6 6 5 12 10 16" fill="none" stroke="#ee8a68" stroke-width="7" stroke-linecap="round"/>' +
      '<ellipse cx="40" cy="37" rx="18" ry="17" fill="#ee8a68"/>' +
      '<ellipse cx="29" cy="43" rx="3.5" ry="2" fill="#f7b19a"/>' +
      '<ellipse cx="51" cy="43" rx="3.5" ry="2" fill="#f7b19a"/>' +
      '<circle cx="33.5" cy="36" r="4.7" fill="#fff"/>' +
      '<circle cx="46.5" cy="36" r="4.7" fill="#fff"/>' +
      '<circle cx="34" cy="36.5" r="2.4" fill="#27394a"/>' +
      '<circle cx="47" cy="36.5" r="2.4" fill="#27394a"/>' +
      '<circle cx="33.2" cy="35.5" r="0.9" fill="#fff"/>' +
      '<circle cx="46.2" cy="35.5" r="0.9" fill="#fff"/>' +
      '<path d="M35 45q5 4 10 0" fill="none" stroke="#8f4937" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>';
    const mkCard = (role, label, desc, svg, badgeIcon, fn) =>
      h('button', {
        class: 'role-card role-' + role,
        type: 'button',
        'aria-label': label + ': ' + desc,
        on: { click: () => { L.Audio.init(); L.Audio.music('calm'); L.Audio.sfx('click'); fn(); } },
      },
        h('div', { class: 'role-avatar ' + role }, h('span', { html: svg }), h('span', { class: 'role-badge' }, ico(badgeIcon))),
        h('div', { class: 'role-card-copy' }, h('strong', { text: label }), h('span', { class: 'role-desc', text: desc }))
      );
    const el = h('div', { class: 'titlescreen' },
      h('div', { class: 'titlebox wide' },
        h('div', { class: 'title-head' },
          h('a', { class: 'btn round title-back', href: '/', title: L.T.back, 'aria-label': 'Torna alla pagina principale' }, ico('back')),
          h('h1', { text: L.T.title })
        ),
        h('p', { class: 'sub', text: 'Chi sta usando il gioco?' }),
        h('div', { class: 'role-grid' },
          mkCard('parent', 'Genitori', 'Apri le impostazioni', parentSvg, 'gear', () => UI.settings(() => UI.askAge(true))),
          mkCard('child', 'Bambino/a', 'Scegli la tua età', childSvg, 'star', () => {
            UI.closeModal('role');
            UI.askAge();
          })
        )
      )
    );
    UI.openModal('role', el, { closable: false });
    focusFirst(el);
  };

  UI.continueGame = () => {
    if (!G().load()) return UI.askAge();
    UI.closeModal('role');
    UI.closeModal('title');
    UI.start(false);
  };
  UI.confirmRestart = () => {
    const el = windowCard(L.T.newGame, h('div', { class: 'menu' }, h('p', { text: L.T.confirmRestart }), h('button', { class: 'btn primary', on: { click: () => { UI.closeModal('confirm'); UI.askAge(); } } }, h('span', { text: L.T.yesRestart })), h('button', { class: 'btn', on: { click: () => UI.closeModal('confirm') } }, h('span', { text: L.T.noBack }))), () => UI.closeModal('confirm'), 'small');
    UI.openModal('confirm', el);
    focusFirst(el);
  };

  UI.askAge = (startAfterChoice) => {
    UI.closeModal('role');
    UI.closeModal('title');
    const opt = (key) =>
      h('button', { class: 'btn choice big', on: { click: () => {
        L.Audio.sfx('click');
        if (!startAfterChoice) return UI.askDifficulty(key);
        G().newGame(key, L.AGES[key].level);
        UI.closeModal('age');
        UI.start(true);
      } } }, h('strong', { text: L.AGES[key].label }));
    const el = h('div', { class: 'titlescreen' },
      h('div', { class: 'titlebox' },
        h('div', { class: 'title-head' },
          h('button', { class: 'btn round title-back', 'aria-label': 'Torna indietro', on: { click: () => { UI.closeModal('age'); UI.askRole(); } } }, ico('back')),
          h('h1', { class: 'q', text: L.T.ageQ })
        ),
        h('div', { class: 'choices' }, opt('a67'), opt('a810'))
      )
    );
    UI.openModal('age', el, { closable: false });
    focusFirst(el);
  };
  UI.askDifficulty = (age) => {
    UI.closeModal('age');
    const sugg = L.AGES[age].level;
    const lypoArt = (lv) => {
      const scenes = {
        esploratore: {
          bg: '#dff3ea',
          details: '<path d="M62 43q28-10 56 0l-3 9q-25-7-50 0z" fill="#4d8b57" stroke="#27394a" stroke-width="3"/><path d="M114 47l20 7-14 8z" fill="#4d8b57" stroke="#27394a" stroke-width="3"/>' +
            '<path d="M67 77q21 8 42 17" fill="none" stroke="#506c43" stroke-width="6" stroke-linecap="round"/>' +
            '<rect x="113" y="78" width="27" height="22" rx="5" fill="#70865b" stroke="#27394a" stroke-width="3"/><path d="M120 78v-5h13v5" fill="none" stroke="#27394a" stroke-width="3"/>',
        },
        avventuriero: {
          bg: '#fff0c9',
          details: '<path d="M61 43q29-11 58 0l-3 9q-26-8-52 0z" fill="#c94f43" stroke="#27394a" stroke-width="3"/><path d="M114 47l25 5-15 9zM118 51l22 14-18 2z" fill="#c94f43" stroke="#27394a" stroke-width="3"/>' +
            '<path d="M72 52l12-4M108 52l-12-4" stroke="#27394a" stroke-width="3" stroke-linecap="round"/><path d="M67 80h46l-2 17H69z" fill="#596f48" stroke="#27394a" stroke-width="3"/><rect x="72" y="83" width="13" height="11" rx="2" fill="#89a06e"/><rect x="95" y="83" width="13" height="11" rx="2" fill="#89a06e"/>' +
            '<path d="M127 78q14 8 17 22M132 76q12 4 18 17" fill="none" stroke="#9b6b3f" stroke-width="4" stroke-linecap="round"/>',
        },
        maestro: {
          bg: '#fbe5df',
          details: '<path d="M59 42q31-13 62 0l-3 10q-28-9-56 0z" fill="#a92f2f" stroke="#27394a" stroke-width="3"/><path d="M115 46l30 4-18 11zM119 51l28 15-22 1z" fill="#a92f2f" stroke="#27394a" stroke-width="3"/>' +
            '<path d="M70 51l14-5M110 51l-14-5" stroke="#27394a" stroke-width="4" stroke-linecap="round"/><path d="M68 69l10 3M102 72l10-3" stroke="#596f48" stroke-width="3" stroke-linecap="round"/><path d="M67 77l46 20M113 77L67 97" stroke="#506c43" stroke-width="6" opacity=".9"/>' +
            '<path d="M64 82h52l-2 18H66z" fill="#3f5538" stroke="#27394a" stroke-width="3"/><rect x="68" y="85" width="12" height="12" rx="2" fill="#7d9664"/><rect x="84" y="85" width="12" height="12" rx="2" fill="#7d9664"/><rect x="100" y="85" width="12" height="12" rx="2" fill="#7d9664"/>' +
            '<path d="M145 25v15M138 32h14M154 53v12M148 59h12" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>',
        },
      };
      const scene = scenes[lv];
      return '<svg viewBox="0 0 180 130" aria-hidden="true" focusable="false">' +
        '<rect width="180" height="130" rx="18" fill="' + scene.bg + '"/><path d="M0 112q45-17 90 0t90 0v18H0z" fill="#b9dfe5"/>' +
        '<path d="M62 82c-9 7-9 17-18 25M76 86c-5 8-3 16-8 25M90 88v24M104 86c5 8 3 16 8 25M118 82c9 7 9 17 18 25" fill="none" stroke="#ee8a68" stroke-width="10" stroke-linecap="round"/>' +
        '<ellipse cx="90" cy="62" rx="31" ry="29" fill="#ee8a68" stroke="#27394a" stroke-width="3"/><ellipse cx="75" cy="49" rx="9" ry="5" fill="#f7b19a" transform="rotate(-25 75 49)"/>' +
        '<circle cx="79" cy="61" r="8" fill="#fff"/><circle cx="101" cy="61" r="8" fill="#fff"/><circle cx="81" cy="63" r="4" fill="#27394a"/><circle cx="103" cy="63" r="4" fill="#27394a"/><circle cx="79.5" cy="60.5" r="1.5" fill="#fff"/><circle cx="101.5" cy="60.5" r="1.5" fill="#fff"/><path d="M82 75q8 6 16 0" fill="none" stroke="#8f4937" stroke-width="3" stroke-linecap="round"/>' +
        scene.details + '</svg>';
    };
    const card = (lv) => {
      const p = L.PROFILES[lv];
      const recommended = lv === sugg;
      const difficulty = {
        esploratore: { number: '1', label: 'Facile' },
        avventuriero: { number: '2', label: 'Media' },
        maestro: { number: '3', label: 'Alta' },
      }[lv];
      return h('button', {
        class: 'difficulty-card level-' + lv + (recommended ? ' recommended' : ''),
        type: 'button',
        'aria-label': p.name + '. ' + p.desc + (recommended ? ' Consigliato per la tua età.' : '') + ' Seleziona per iniziare.',
        on: { click: () => { L.Audio.sfx('click'); G().newGame(age, lv); UI.closeModal('diff'); UI.start(true); } },
      },
        h('span', { class: 'difficulty-art', html: lypoArt(lv) }),
        h('span', { class: 'difficulty-copy' },
          h('strong', { text: p.name }),
          h('span', { class: 'difficulty-desc', text: p.desc }),
          h('span', { class: 'difficulty-level', 'aria-label': 'Difficoltà ' + difficulty.number + ': ' + difficulty.label },
            h('span', { text: 'Difficoltà' }),
            h('strong', { text: difficulty.number + ' · ' + difficulty.label })
          ),
          recommended ? h('em', { class: 'tag', text: 'Ti consigliamo questo' }) : null
        )
      );
    };
    const el = h('div', { class: 'titlescreen' },
      h('div', { class: 'titlebox wide level-picker' },
        h('div', { class: 'title-head' },
          h('button', { class: 'btn round title-back', 'aria-label': 'Torna indietro', on: { click: () => { UI.closeModal('diff'); UI.askAge(); } } }, ico('back')),
          h('h1', { class: 'q', text: L.T.diffQ })
        ),
        h('p', { class: 'sub', text: L.T.diffNote }),
        h('div', { class: 'difficulty-cards' }, L.LEVELS.map(card))
      )
    );
    UI.openModal('diff', el, { closable: false });
    focusFirst(el);
  };

  UI.start = (isNew) => {
    L.mode = 'game';
    app.classList.remove('title');
    hud.style.display = '';
    if (gameBackB) gameBackB.style.display = '';
    G().applySettings();
    buildHud();
    const s = G().state;
    UI.fade(() => {
      L.World.enter(s.area, s.x, s.y);
      L.Quests.refresh();
      UI.refreshHud();
      if (isNew) setTimeout(() => UI.dialogue(L.Talk.intro().lines, { onEnd: L.Talk.intro().onEnd }), 250);
    });
  };

  UI.init = (root) => {
    app = root;
    screens = L.$('#screens');
    hud = L.$('#hud');
    musicB = h('button', { class: 'btn round global-music', on: { click: toggleMusic } });
    gameBackB = h('button', {
      class: 'btn round global-game-back',
      'aria-label': 'Torna indietro',
      title: 'Torna indietro',
      on: { click: () => { G().save(); UI.askRole(); } },
    }, ico('back'));
    gameBackB.style.display = 'none';
    app.append(musicB, gameBackB);
    refreshMusicButton();
  };
})();

/* 85-puzzles.js: cornice comune degli enigmi + tre tipi (sillabe, ortografia, ordine di una storia).
 * Regole: nessun tempo, nessun punteggio, nessuna penalità. Gli errori danno un messaggio gentile.
 * Gli aiuti sono graduali; la loro disponibilità dipende dal livello scelto (L.PROFILES). */
(function () {
  'use strict';
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const P = (L.Puzzles = {});
  const types = {};
  const ico = (n) => L.UI.ico(n);

  const sp = (text, who, opts) => {
    L.Audio.init();
    if (L.Audio.supported && G().settings.voice > 0) L.Audio.speak(text, who, opts);
  };

  // ---------------------------------------------------------------------------
  // Cornice
  // ---------------------------------------------------------------------------
  P.open = (id) => {
    const def = L.PUZZLES[id];
    if (!def || !types[def.type]) return;
    const prof = G().profile();
    const content = h('div', { class: 'pz-content' });
    const msgEl = h('div', { class: 'pz-msg', 'aria-live': 'polite' });
    let wrong = 0;
    let hintIdx = 0;
    let done = false;
    let activeRead = null;
    const stopRead = () => {
      if (activeRead) {
        activeRead.clear();
        activeRead = null;
      }
    };
    const ctx = { def, prof, content, speaker: def.speaker, hints: [] };
    ctx.msg = (text, kind) => {
      msgEl.textContent = text || '';
      msgEl.className = 'pz-msg ' + (kind || '');
    };
    ctx.attempt = () => {
      wrong++;
      L.Audio.sfx('soft');
      if (prof.offerHints && wrong >= prof.offerAfter) {
        hintBtn.classList.add('pulse');
        ctx.msg('Non c’è fretta. Vuoi un aiuto? Tocca “Aiuto”.', 'soft');
      }
    };
    ctx.say = (text, opts) => {
      stopRead();
      sp(text, def.speaker, opts);
    };
    ctx.read = (els) => {
      const list = (Array.isArray(els) ? els : [els]).filter((el) => el && el.textContent);
      stopRead();
      L.Audio.stopVoice();
      if (!list.length) return;
      const playAt = (idx) => {
        if (idx >= list.length) {
          activeRead = null;
          return;
        }
        const el = list[idx];
        const txt = el.textContent;
        const ctrl = L.UI.readAloud(el, txt);
        activeRead = ctrl;
        if (L.Audio.supported && G().settings.voice > 0) {
          L.Audio.init();
          L.Audio.speak(txt, def.speaker, {
            onboundary: (b) => ctrl.mark(b),
            onend: () => {
              ctrl.finish();
              if (activeRead === ctrl) playAt(idx + 1);
            },
          });
        }
      };
      playAt(0);
    };
    ctx.solve = () => {
      if (done) return;
      done = true;
      stopRead();
      L.Audio.sfx('success');
      hintBtn.style.display = 'none';
      ctx.msg('Bravo! Ce l’hai fatta.', 'ok');
      sp('Bravo! Ce l’hai fatta.', def.speaker);
      const go = h('button', { class: 'btn primary big', on: { click: () => finish() } }, h('span', { text: 'Continua' }), ico('next'));
      foot.innerHTML = '';
      foot.appendChild(go);
      go.focus({ preventScroll: true });
    };
    const finish = () => {
      stopRead();
      L.Audio.stopVoice();
      L.UI.closeModal('puzzle');
      def.onSolved();
      const lines = def.after ? def.after() : [];
      if (lines.length) L.UI.dialogue(lines);
    };
    const hintBtn = h('button', { class: 'btn', on: { click: () => useHint() } }, ico('lightbulb'), h('span', { text: 'Aiuto' }));
    const useHint = () => {
      hintBtn.classList.remove('pulse');
      wrong = 0;
      const n = Math.min(prof.hintLevels, ctx.hints.length);
      if (hintIdx < n) {
        ctx.hints[hintIdx++]();
      } else {
        ctx.msg('Non ci sono altri aiuti. Prova ancora, con calma: puoi farcela. Oppure chiudi e torna più tardi.', 'soft');
      }
    };
    const laterBtn = h('button', { class: 'btn', on: { click: () => { stopRead(); L.Audio.stopVoice(); L.UI.closeModal('puzzle'); } } }, h('span', { text: 'Più tardi' }));
    const foot = h('div', { class: 'pz-foot' }, laterBtn, hintBtn);
    const intro = h('p', { class: 'pz-intro', text: def.context });
    const instr = h('p', { class: 'pz-instr', text: def.instruction });
    const readBtn = h('button', { class: 'btn round', 'aria-label': 'Ascolta le istruzioni', on: { click: () => sp(def.context + ' ' + def.instruction, def.speaker) } }, ico('speaker'));
    const card = h('div', { class: 'card pz', role: 'dialog', 'aria-label': def.title },
      h('div', { class: 'pz-head' },
        h('button', { class: 'btn round', 'aria-label': 'Torna indietro', on: { click: () => { stopRead(); L.Audio.stopVoice(); L.UI.closeModal('puzzle'); } } }, ico('back')),
        h('img', { class: 'portrait', src: L.Icons.portrait(def.speaker), alt: '' }),
        h('h2', { text: def.title }),
        readBtn
      ),
      intro, instr, content, msgEl, foot);
    const el = h('div', { class: 'dim' }, card);
    L.UI.openModal('puzzle', el, { onClose: () => { stopRead(); L.Audio.stopVoice(); } });
    types[def.type](ctx);
    if (G().settings.autoRead) sp(def.context + ' ' + def.instruction, def.speaker);
    laterBtn.focus({ preventScroll: true });
  };

  // Sceglie un'attivita casuale senza ripetizioni immediate. Ogni gruppo usa
  // una piccola borsa persistente: prima di ricominciare vengono giocati tutti
  // gli enigmi disponibili.
  P.openRandom = (ids, key) => {
    const valid = ids.filter((id) => L.PUZZLES[id] && types[L.PUZZLES[id].type]);
    if (!valid.length) return;
    const state = G().state;
    state.randomGames = state.randomGames || {};
    let bag = state.randomGames[key];
    if (!Array.isArray(bag) || !bag.length || bag.some((id) => !valid.includes(id))) bag = L.shuffle(valid);
    const previous = state.randomGames[key + '_last'];
    if (bag.length > 1 && bag[0] === previous) [bag[0], bag[1]] = [bag[1], bag[0]];
    const id = bag.shift();
    state.randomGames[key] = bag;
    state.randomGames[key + '_last'] = id;
    G().save();
    P.open(id);
  };

  // ---------------------------------------------------------------------------
  // 1. SILLABE
  // ---------------------------------------------------------------------------
  types.syllables = (ctx) => {
    const { def, prof, content } = ctx;
    const ids = def.words().slice(0, prof.sylWords);
    let wi = 0;
    const allSyl = [];
    Object.keys(L.WORDS).forEach((k) => L.WORDS[k].syl.forEach((s) => allSyl.push(s)));

    const render = () => {
      content.innerHTML = '';
      const word = L.WORDS[ids[wi]];
      const item = L.ITEMS[word.item];
      const slots = [];
      let chips = word.syl.map((s) => ({ s, used: false, key: Math.random() }));
      const own = new Set(word.syl);
      const extra = L.shuffle(allSyl.filter((s) => !own.has(s))).slice(0, prof.sylDistractors);
      extra.forEach((s) => chips.push({ s, used: false, key: Math.random(), dist: true }));
      chips = L.shuffle(chips);
      for (let i = 0; i < word.syl.length; i++) slots.push(null);

      // indizio
      const clue = h('div', { class: 'pz-clue' });
      if (prof.clueMode === 1) {
        clue.appendChild(h('img', { src: L.Icons.item(word.item, 96), alt: item.name }));
        clue.appendChild(h('button', { class: 'btn', on: { click: () => ctx.say(word.text) } }, ico('speaker'), h('span', { text: 'Ascolta la parola' })));
      } else {
        clue.appendChild(h('p', { class: 'cluetext', text: item.clue }));
        clue.appendChild(h('button', { class: 'btn', on: { click: () => ctx.say(prof.clueMode === 2 ? item.clue : item.clue) } }, ico('speaker'), h('span', { text: 'Ascolta l’indizio' })));
      }
      const counter = h('div', { class: 'pz-count', text: 'Parola ' + (wi + 1) + ' di ' + ids.length });
      const slotsEl = h('div', { class: 'pz-slots' });
      const poolEl = h('div', { class: 'pz-pool' });
      const paint = () => {
        slotsEl.innerHTML = '';
        slots.forEach((c, i) => {
          slotsEl.appendChild(h('button', { class: 'slotbox' + (c ? ' filled' : ''), 'aria-label': c ? 'Sillaba ' + c.s + ', tocca per toglierla' : 'Posto vuoto', on: { click: () => { if (c) { c.used = false; slots[i] = null; paint(); } } } }, c ? c.s : ''));
        });
        poolEl.innerHTML = '';
        chips.forEach((c) => {
          poolEl.appendChild(h('button', { class: 'chip' + (c.used ? ' used' : '') + (c.glow ? ' glow' : ''), disabled: c.used, on: { click: () => place(c) } }, c.s));
        });
      };
      const place = (c) => {
        const i = slots.indexOf(null);
        if (i < 0) return;
        c.used = true;
        c.glow = false;
        slots[i] = c;
        L.Audio.sfx('pop');
        paint();
        if (slots.indexOf(null) < 0) check();
      };
      const check = () => {
        const ok = slots.every((c, i) => c.s === word.syl[i]);
        if (ok) {
          L.Audio.sfx('collect');
          ctx.msg(word.syl.join('-') + ': ' + word.text + '!', 'ok');
          ctx.say(word.text);
          slotsEl.classList.add('good');
          setTimeout(() => {
            wi++;
            if (wi < ids.length) {
              ctx.msg('');
              render();
            } else ctx.solve();
          }, 1300);
        } else {
          ctx.attempt();
          ctx.msg('Non è ancora questa. Riproviamo insieme!', 'soft');
          setTimeout(() => {
            slots.forEach((c, i) => { if (c) c.used = false; slots[i] = null; });
            paint();
          }, 900);
        }
      };
      content.append(counter, clue, slotsEl, poolEl);
      paint();
      // aiuti graduali
      ctx.hints = [
        () => { ctx.msg('Ascolta la parola piano piano.', 'hint'); ctx.say(word.syl.join(', '), { rate: 0.75 }); },
        () => {
          const first = chips.find((c) => c.s === word.syl[0] && !c.used);
          if (first) first.glow = true;
          paint();
          ctx.msg('Guarda la sillaba che brilla: da lì si comincia.', 'hint');
        },
        () => {
          slots.forEach((c, i) => { if (c) c.used = false; slots[i] = null; });
          const first = chips.find((c) => c.s === word.syl[0]);
          first.used = true;
          slots[0] = first;
          paint();
          ctx.msg('Ho messo io la prima sillaba. Ora continua tu.', 'hint');
        },
      ];
    };
    render();
  };

  // ---------------------------------------------------------------------------
  // 2. ORTOGRAFIA
  // ---------------------------------------------------------------------------
  types.orthography = (ctx) => {
    const { def, prof, content } = ctx;
    const holes = def.gapOrder.slice(0, prof.gaps);
    const filled = {};
    let sel = holes[0];
    const gapEls = {};
    const optsEl = h('div', { class: 'pz-opts' });
    const textEl = h('div', { class: 'pz-letter' });
    const ruleEl = h('div', { class: 'pz-rule' });
    const removed = {};

    const wordFull = (k) => def.gaps[k].pre + def.gaps[k].ans + def.gaps[k].post;
    const paintLetter = () => {
      textEl.innerHTML = '';
      def.lines.forEach((ln) => {
        const p = h('p', { class: 'ln' });
        ln.forEach((part) => {
          if (typeof part === 'string') p.appendChild(document.createTextNode(part));
          else {
            const k = part.g;
            const g = def.gaps[k];
            if (holes.indexOf(k) < 0) {
              p.appendChild(document.createTextNode(wordFull(k)));
            } else {
              const done = !!filled[k];
              const b = h('button', { class: 'gapword' + (sel === k ? ' sel' : '') + (done ? ' done' : ''), 'aria-label': 'Parola da completare', on: { click: () => { sel = k; ruleEl.textContent = ''; paintLetter(); paintOpts(); } } },
                g.pre, h('span', { class: 'hole' }, done ? g.ans : '  '), g.post);
              p.appendChild(b);
            }
          }
        });
        textEl.appendChild(p);
      });
    };
    const cache = {};
    const optList = (k) => {
      if (!cache[k]) cache[k] = L.shuffle([def.gaps[k].ans].concat(def.gaps[k].opts.filter((o) => o !== def.gaps[k].ans).slice(0, prof.gapOptions - 1)));
      return cache[k].filter((o) => !removed[k + o]);
    };
    const paintOpts = () => {
      optsEl.innerHTML = '';
      if (!sel || filled[sel]) {
        const next = holes.find((k) => !filled[k]);
        sel = next;
      }
      if (!sel) return;
      const g = def.gaps[sel];
      optsEl.appendChild(h('div', { class: 'optlabel' }, h('span', { text: 'Quali lettere mancano?' }), h('button', { class: 'btn round small', 'aria-label': 'Ascolta la parola', on: { click: () => ctx.say(wordFull(sel)) } }, ico('speaker'))));
      const row = h('div', { class: 'optrow' });
      optList(sel).forEach((o) => {
        row.appendChild(h('button', { class: 'chip', on: { click: () => choose(o) } }, o));
      });
      optsEl.appendChild(row);
    };
    const choose = (o) => {
      const g = def.gaps[sel];
      if (o === g.ans) {
        filled[sel] = true;
        L.Audio.sfx('collect');
        ctx.msg(wordFull(sel) + '!', 'ok');
        ctx.say(wordFull(sel));
        ruleEl.textContent = '';
        sel = holes.find((k) => !filled[k]);
        paintLetter();
        paintOpts();
        if (!sel) {
          setTimeout(() => ctx.solve(), 900);
        }
      } else {
        ctx.attempt();
        ctx.msg('Non ancora. Ascolta la parola e riprova!', 'soft');
        ctx.say(wordFull(sel));
      }
    };
    content.append(textEl, optsEl, ruleEl);
    paintLetter();
    paintOpts();
    ctx.hints = [
      () => { ctx.msg('Ascolta la parola piano piano.', 'hint'); ctx.say(wordFull(sel).split('').join(''), { rate: 0.7 }); },
      () => { const g = def.gaps[sel]; ruleEl.textContent = g.rule; ctx.msg('Ecco un aiuto per scegliere.', 'hint'); ctx.say(g.rule); },
      () => {
        const g = def.gaps[sel];
        const wrongs = optList(sel).filter((o) => o !== g.ans);
        if (wrongs.length) removed[sel + wrongs[0]] = true;
        paintOpts();
        ctx.msg('Ho tolto una scelta sbagliata.', 'hint');
      },
    ];
  };

  // ---------------------------------------------------------------------------
  // 3. NARRAZIONE: mettere in ordine gli eventi
  // ---------------------------------------------------------------------------
  types.narrative = (ctx) => {
    const { def, prof, content } = ctx;
    const level = G().level();
    const ids = def.byLevel[level].slice(0, prof.storyCards);
    const byId = {};
    def.cards.concat(def.extra || []).forEach((c) => (byId[c.id] = c));
    let pool = ids.map((i) => byId[i]);
    if (prof.storyExtra > 0 && def.extra) def.extra.slice(0, prof.storyExtra).forEach((c) => pool.push(c));
    pool = L.shuffle(pool).map((c) => ({ c, used: false }));
    const n = ids.length;
    const slots = new Array(n).fill(null);
    const locked = new Array(n).fill(false);
    // etichette delle caselle: la prima è la domanda, l'ultima è sempre "Infine…"
    const MID = ['Poi…', 'Dopo…', 'Più tardi…'];
    const slotLabel = (i) => (i === 0 ? 'Cosa è successo per primo?' : i === n - 1 ? 'Infine…' : MID[Math.min(i - 1, MID.length - 1)]);
    const slotsEl = h('div', { class: 'pz-story' });
    const poolEl = h('div', { class: 'pz-cards' });

    const cardEl = (obj, onClick, extraCls) =>
      h('div', { class: 'scard ' + (extraCls || '') },
        h('button', { class: 'cardbtn', on: { click: onClick } }, h('img', { src: L.Icons.story(obj.c.icon), alt: '' }), h('span', { class: 'ctext', text: obj.c.text })),
        h('button', { class: 'btn round small', 'aria-label': 'Ascolta la carta', on: { click: () => ctx.say(obj.c.text) } }, ico('speaker')));

    const paint = () => {
      slotsEl.innerHTML = '';
      slots.forEach((o, i) => {
        const cell = h('div', { class: 'sslot' }, h('span', { class: 'num', text: String(i + 1) }));
        if (o) cell.appendChild(cardEl(o, () => { if (!locked[i]) { o.used = false; slots[i] = null; paint(); } }, locked[i] ? 'locked' : o.glow ? 'glow' : ''));
        else cell.appendChild(h('div', { class: 'empty', text: slotLabel(i) }));
        slotsEl.appendChild(cell);
      });
      poolEl.innerHTML = '';
      pool.forEach((o) => {
        if (o.used) return;
        poolEl.appendChild(cardEl(o, () => place(o), o.glow ? 'glow' : ''));
      });
    };
    const place = (o) => {
      const i = slots.indexOf(null);
      if (i < 0) return;
      o.used = true;
      o.glow = false;
      slots[i] = o;
      L.Audio.sfx('pop');
      paint();
      if (slots.indexOf(null) < 0) check();
    };
    const check = () => {
      const ok = slots.every((o, i) => o.c.id === ids[i]);
      if (ok) {
        L.Audio.sfx('collect');
        ctx.msg('La storia è in ordine!', 'ok');
        slots.forEach((_, i) => (locked[i] = true));
        paint();
        ctx.say(ids.map((i) => byId[i].text).join(' '));
        setTimeout(() => ctx.solve(), 1500);
      } else {
        ctx.attempt();
        const keep = prof.offerHints; // al livello più semplice le carte giuste restano al loro posto
        ctx.msg(keep ? 'Ci sei quasi! Le carte con la spunta sono al posto giusto.' : 'Non è ancora in ordine. Proviamo di nuovo!', 'soft');
        setTimeout(() => {
          slots.forEach((o, i) => {
            if (keep && o.c.id === ids[i]) locked[i] = true;
            else {
              o.used = false;
              slots[i] = null;
            }
          });
          paint();
        }, 900);
      }
    };
    content.append(slotsEl, poolEl);
    paint();
    ctx.hints = [
      () => { ctx.msg('Pensa: cosa è successo per primo? Poi cosa è successo dopo?', 'hint'); ctx.say('Cosa è successo per primo? E poi?'); },
      () => {
        const i = slots.findIndex((o) => !o);
        const idx = i < 0 ? 0 : i;
        const want = ids[idx];
        const o = pool.find((p) => p.c.id === want && !p.used);
        if (o) { o.glow = true; paint(); }
        ctx.msg('La carta che brilla va qui.', 'hint');
      },
      () => {
        const i = slots.findIndex((o) => !o);
        if (i < 0) return;
        const o = pool.find((p) => p.c.id === ids[i] && !p.used);
        if (o) { o.used = true; slots[i] = o; locked[i] = true; paint(); if (slots.indexOf(null) < 0) check(); }
        ctx.msg('Ho messo io una carta. Ora continua tu.', 'hint');
      },
    ];
  };

  // ---------------------------------------------------------------------------
  // 4. COPPIE DI LETTERE: forma simile o suono vicino, in ordine casuale
  // ---------------------------------------------------------------------------
  types.letterPairs = (ctx) => {
    const { def, content } = ctx;
    const wanted = def.roundCount[G().level()] || 3;
    const shapes = L.shuffle(def.rounds.filter((r) => r.family === 'forma'));
    const sounds = L.shuffle(def.rounds.filter((r) => r.family === 'suono'));
    const first = [];
    if (shapes.length) first.push(shapes.pop());
    if (sounds.length) first.push(sounds.pop());
    const rounds = L.shuffle(first.concat(L.shuffle(shapes.concat(sounds)).slice(0, Math.max(0, wanted - first.length))));
    let index = 0;
    let answerButtons = [];

    const imageFor = (r) => {
      if (r.iconType === 'item') return L.Icons.item(r.icon, 96);
      if (r.iconType === 'portrait') return L.Icons.portrait(r.icon);
      return L.Icons.story(r.icon);
    };
    const current = () => rounds[index];
    const render = () => {
      const r = current();
      content.innerHTML = '';
      answerButtons = [];
      const listen = h('button', { class: 'btn', on: { click: () => ctx.say(r.word, { rate: 0.8 }) } }, ico('speaker'), h('span', { text: 'Ascolta la parola' }));
      const clue = h('div', { class: 'pz-pair-clue' },
        h('img', { src: imageFor(r), alt: '' }),
        h('div', { class: 'pz-pair-copy' },
          h('span', { class: 'pair-kind', text: r.family === 'forma' ? 'Lettere dalla forma vicina' : 'Lettere dal suono vicino' }),
          h('p', { class: 'cluetext', text: r.clue }),
          listen));
      const word = h('div', { class: 'pair-word', 'aria-label': 'Parola da completare' },
        h('span', { text: r.pre }), h('span', { class: 'pair-hole', text: '?' }), h('span', { text: r.post }));
      const opts = h('div', { class: 'pair-options' });
      L.shuffle(r.opts).forEach((letter) => {
        const b = h('button', { class: 'chip pair-choice', 'aria-label': 'Lettera ' + letter, on: { click: () => choose(letter) } }, letter);
        b.dataset.letter = letter;
        answerButtons.push(b);
        opts.appendChild(b);
      });
      content.append(h('div', { class: 'pz-count', text: 'Parola ' + (index + 1) + ' di ' + rounds.length }), clue, word, opts);
    };
    const choose = (letter) => {
      const r = current();
      if (letter !== r.ans) {
        ctx.attempt();
        ctx.msg('Questa lettera è molto vicina. Ascolta ancora e riprova con calma.', 'soft');
        ctx.say(r.word, { rate: 0.75 });
        return;
      }
      L.Audio.sfx('collect');
      ctx.msg(r.word + '!', 'ok');
      ctx.say(r.word);
      answerButtons.forEach((b) => (b.disabled = true));
      setTimeout(() => {
        index++;
        if (index >= rounds.length) ctx.solve();
        else {
          ctx.msg('');
          render();
        }
      }, 850);
    };

    ctx.hints = [
      () => { const r = current(); ctx.msg('Ascolta la parola lentamente.', 'hint'); ctx.say(r.word, { rate: 0.62 }); },
      () => { const r = current(); ctx.msg(r.hint, 'hint'); ctx.say(r.hint); },
      () => {
        const r = current();
        const b = answerButtons.find((el) => el.dataset.letter === r.ans);
        if (b) b.classList.add('glow');
        ctx.msg('La lettera che brilla completa la parola.', 'hint');
      },
    ];
    render();
  };

  // ---------------------------------------------------------------------------
  // 5. QUALE PAROLA NON C'ENTRA (significato, rima, suono iniziale)
  // Ogni carta ha figura + parola + ascolto. Un errore la spegne, senza penalità.
  // ---------------------------------------------------------------------------
  types.odd = (ctx) => {
    const { def, prof, content } = ctx;
    const ids = def.byLevel[G().level()];
    const n = ids.length;
    let ri = 0;
    let cards = [];
    let locked = false;
    const roundEl = h('div', { class: 'odd-round' });
    const qEl = h('div', { class: 'odd-q' });
    const grid = h('div', { class: 'odd-grid' });
    const nextWrap = h('div', { class: 'odd-next' });
    const round = () => L.ODD_ROUNDS[ids[ri]];
    const QUESTION = {
      sem: 'Quale non c’entra con le altre?',
      rhyme: 'Quale parola non fa rima con le altre?',
      start: 'Quale parola non inizia come le altre?',
    };
    const words = () => cards.map((c) => c.w).join(', ');

    const paint = () => {
      grid.innerHTML = '';
      cards.forEach((c) => {
        const cls = 'oddc' + (c.ok ? ' ok' : '') + (c.dis ? ' dis' : '') + (c.gone ? ' gone' : '');
        grid.appendChild(
          h('div', { class: cls },
            h('button', { class: 'oddbtn', disabled: !!(c.dis || c.gone || locked), 'aria-label': c.w, on: { click: () => pick(c) } },
              h('span', { class: 'em', 'aria-hidden': 'true', text: c.e }),
              h('span', { class: 'ow', text: c.w })),
            h('button', { class: 'btn round small', 'aria-label': 'Ascolta: ' + c.w, on: { click: () => ctx.say(c.w) } }, ico('speaker')))
        );
      });
    };
    const setup = () => {
      const r = round();
      locked = false;
      nextWrap.innerHTML = '';
      ctx.msg('');
      roundEl.textContent = 'Gioco ' + (ri + 1) + ' di ' + n;
      qEl.textContent = QUESTION[r.kind];
      const others = L.shuffle(r.items.slice()).slice(0, Math.max(2, prof.oddCards - 1));
      cards = L.shuffle(others.map((c) => ({ w: c.w, e: c.e, odd: false })).concat([{ w: r.odd.w, e: r.odd.e, odd: true }]));
      paint();
      if (G().settings.autoRead) ctx.say(qEl.textContent + ' ' + words());
    };
    const pick = (c) => {
      if (locked || c.dis || c.gone) return;
      const r = round();
      if (c.odd) {
        locked = true;
        c.ok = true;
        L.Audio.sfx('collect');
        ctx.msg('Giusto! ' + r.why, 'ok');
        ctx.say(r.why);
        paint();
        const last = ri === n - 1;
        nextWrap.appendChild(h('button', { class: 'btn primary', on: { click: () => { if (last) ctx.solve(); else { ri++; setup(); } } } }, h('span', { text: last ? 'Fatto' : 'Avanti' }), ico('next')));
      } else {
        c.dis = true;
        ctx.attempt();
        ctx.msg(r.kind === 'sem' ? 'Questa c’entra con le altre. Guarda ancora!' : 'Questa va bene con le altre. Ascolta ancora!', 'soft');
        paint();
      }
    };
    content.append(roundEl, qEl, grid, nextWrap);
    setup();
    ctx.hints = [
      () => { ctx.msg('Ascolto tutte le parole, con calma.', 'hint'); ctx.say(words()); },
      () => {
        const r = round();
        ctx.msg(r.kind === 'sem' ? 'Pensa a questo gruppo: ' + r.cat + '.' : r.kind === 'rhyme' ? 'Ascolta come finiscono le parole.' : 'Ascolta come iniziano le parole.', 'hint');
        ctx.say(r.kind === 'sem' ? 'Pensa a questo gruppo: ' + r.cat : r.kind === 'rhyme' ? 'Ascolta come finiscono le parole.' : 'Ascolta come iniziano le parole.');
      },
      () => {
        const left = cards.filter((c) => !c.odd && !c.dis && !c.gone);
        if (left.length > 1) { left[0].gone = true; paint(); ctx.msg('Ho tolto una parola che c’entra con le altre.', 'hint'); }
        else ctx.msg('Ne sono rimaste poche: ora puoi scegliere tu.', 'hint');
      },
    ];
  };

  // ---------------------------------------------------------------------------
  // 6. INDAGINE: rileggere gli indizi del quaderno e scegliere il colpevole
  // ---------------------------------------------------------------------------
  types.suspects = (ctx) => {
    const { def, content } = ctx;
    const clues = L.CLUES.filter((c) => G().flag(c.id));
    const state = {};
    let locked = false;
    const list = h('div', { class: 'clue-list' });
    clues.forEach((c) =>
      list.appendChild(
        h('div', { class: 'clue' },
          h('span', { class: 'clue-ico', 'aria-hidden': 'true', text: c.icon }),
          h('span', { class: 'ctext', text: c.text }),
          h('button', { class: 'btn round small', 'aria-label': 'Ascolta l’indizio', on: { click: () => ctx.say(c.text) } }, ico('speaker'))))
    );
    const grid = h('div', { class: 'sus-grid' });
    const paint = () => {
      grid.innerHTML = '';
      def.suspects.forEach((who) =>
        grid.appendChild(
          h('button', { class: 'sus' + (state[who] === 'no' ? ' dis' : '') + (state[who] === 'ok' ? ' ok' : ''), disabled: locked || state[who] === 'no', on: { click: () => pick(who) } },
            h('img', { src: L.Icons.portrait(who), alt: '' }),
            h('span', { class: 'ow', text: L.SPEAKERS[who].name }))
        )
      );
    };
    const pick = (who) => {
      if (locked) return;
      if (who === def.culprit) {
        locked = true;
        state[who] = 'ok';
        L.Audio.sfx('collect');
        ctx.msg(def.why, 'ok');
        ctx.say(def.why);
        paint();
        setTimeout(() => ctx.solve(), 3200);
      } else {
        state[who] = 'no';
        ctx.attempt();
        ctx.msg(def.reasons[who], 'soft');
        ctx.say(def.reasons[who]);
        paint();
      }
    };
    content.append(h('h3', { class: 'odd-q', text: 'Il tuo quaderno degli indizi' }), list, h('h3', { class: 'odd-q', text: 'Chi è stato?' }), grid);
    paint();
    ctx.hints = [
      () => { ctx.msg('Rileggi gli indizi uno alla volta. Il primo parla di una scaglia: chi ha le scaglie?', 'hint'); ctx.say('Il primo indizio parla di una scaglia. Chi ha le scaglie?'); },
      () => { state.pino = 'no'; paint(); ctx.msg(def.reasons.pino, 'hint'); ctx.say(def.reasons.pino); },
      () => { state.rio = 'no'; paint(); ctx.msg(def.reasons.rio, 'hint'); ctx.say(def.reasons.rio); },
    ];
  };

  // ---------------------------------------------------------------------------
  // 7. RIME DI CONCHIGLIA: completare la filastrocca con la parola che fa rima
  // ---------------------------------------------------------------------------
  types.rhyme = (ctx) => {
    const { def, prof, content } = ctx;
    const ids = def.byLevel[G().level()];
    const n = ids.length;
    let ri = 0;
    let cards = [];
    let locked = false;
    const roundEl = h('div', { class: 'odd-round' });
    const v1 = h('p', { class: 'verse' });
    const v2 = h('p', { class: 'verse' });
    const grid = h('div', { class: 'odd-grid' });
    const nextWrap = h('div', { class: 'odd-next' });
    const round = () => L.RHYME_ROUNDS[ids[ri]];
    const verses = () => [v1, v2];

    const paint = () => {
      grid.innerHTML = '';
      cards.forEach((c) => {
        const cls = 'oddc' + (c.ok ? ' ok' : '') + (c.dis ? ' dis' : '') + (c.gone ? ' gone' : '');
        grid.appendChild(
          h('div', { class: cls },
            h('button', { class: 'oddbtn', disabled: !!(c.dis || c.gone || locked), 'aria-label': c.w, on: { click: () => pick(c) } },
              h('span', { class: 'em', 'aria-hidden': 'true', text: c.e }),
              h('span', { class: 'ow', text: c.w })),
            h('button', { class: 'btn round small', 'aria-label': 'Ascolta: ' + c.w, on: { click: () => ctx.say(c.w) } }, ico('speaker')))
        );
      });
    };
    const setup = () => {
      const r = round();
      locked = false;
      nextWrap.innerHTML = '';
      ctx.msg('');
      roundEl.textContent = 'Filastrocca ' + (ri + 1) + ' di ' + n;
      v1.textContent = r.v1;
      v2.textContent = r.v2 + ' …';
      const others = L.shuffle(r.others.slice()).slice(0, Math.max(2, prof.oddCards - 1));
      cards = L.shuffle(others.map((c) => ({ w: c.w, e: c.e, ok: false })).concat([{ w: r.ans.w, e: r.ans.e, right: true }]));
      paint();
      if (G().settings.autoRead) ctx.read(verses());
    };
    const pick = (c) => {
      if (locked || c.dis || c.gone) return;
      const r = round();
      if (c.right) {
        locked = true;
        c.ok = true;
        v2.textContent = r.v2 + ' ' + r.ans.w + '.';
        L.Audio.sfx('collect');
        const t = 'Giusto! “' + r.pair + '” e “' + r.ans.w + '” finiscono con “' + r.end + '”.';
        ctx.msg(t, 'ok');
        ctx.say(t);
        paint();
        const last = ri === n - 1;
        nextWrap.append(
          h('button', { class: 'btn', on: { click: () => ctx.read(verses()) } }, ico('speaker'), h('span', { text: 'Ascolta la filastrocca' })),
          h('button', { class: 'btn primary', on: { click: () => { if (last) ctx.solve(); else { ri++; setup(); } } } }, h('span', { text: last ? 'Fatto' : 'Avanti' }), ico('next'))
        );
      } else {
        c.dis = true;
        ctx.attempt();
        ctx.msg('Ascolta bene come finisce la parola: non fa rima. Riprova!', 'soft');
        paint();
      }
    };
    content.append(roundEl, h('div', { class: 'verses' }, v1, v2, h('button', { class: 'btn round small', 'aria-label': 'Ascolta la filastrocca', on: { click: () => ctx.read(verses()) } }, ico('speaker'))), grid, nextWrap);
    setup();
    ctx.hints = [
      () => { ctx.msg('Ascolta la filastrocca, con calma.', 'hint'); ctx.read(verses()); },
      () => { const r = round(); const t = 'Cerca una parola che finisce con “' + r.end + '”, come “' + r.pair + '”.'; ctx.msg(t, 'hint'); ctx.say(t); },
      () => {
        const left = cards.filter((c) => !c.right && !c.dis && !c.gone);
        if (left.length > 1) { left[0].gone = true; paint(); ctx.msg('Ho tolto una parola che non fa rima.', 'hint'); }
        else ctx.msg('Ne sono rimaste poche: ora puoi scegliere tu.', 'hint');
      },
    ];
  };
})();

/* 86-workshop.js: Officina. Scegli la ricetta, aggiungi gli ingredienti, esegui i passaggi (toccare, tenere premuto, aspettare). */
(function () {
  'use strict';
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const ico = (n) => L.UI.ico(n);
  const WS = (L.Workshop = {});

  WS.open = () => {
    const body = h('div', { class: 'ws' });
    const card = h('div', { class: 'card win ws-card', role: 'dialog', 'aria-label': 'Officina' },
      h('div', { class: 'winhead' }, h('button', { class: 'btn round', 'aria-label': 'Torna indietro', on: { click: () => close() } }, ico('back')), h('h2', { text: 'Officina' })),
      h('div', { class: 'winbody' }, body));
    const el = h('div', { class: 'dim' }, card);
    let timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const close = () => {
      timers.forEach(clearTimeout);
      L.Audio.stopVoice();
      L.UI.closeModal('workshop');
    };
    L.UI.openModal('workshop', el, { onClose: () => timers.forEach(clearTimeout) });

    const say = (t) => { L.Audio.init(); if (L.Audio.supported && G().settings.voice > 0) L.Audio.speak(t, 'tarta'); };

    // ---- 1. scelta della ricetta ----
    const chooser = () => {
      body.innerHTML = '';
      const ids = Object.keys(G().state.recipes);
      if (!ids.length) {
        body.append(
          h('p', { text: 'Sul tavolo c’è un grande calderone a forma di conchiglia, ma non conosci ancora nessuna ricetta.' }),
          h('p', { class: 'muted', text: 'Suggerimento: Nonna Tarta ti può aiutare.' }),
          h('button', { class: 'btn primary', on: { click: close } }, h('span', { text: 'Ok' }))
        );
        return;
      }
      body.appendChild(h('p', { text: 'Che cosa vuoi preparare?' }));
      ids.forEach((rid) => {
        const R = L.RECIPES[rid];
        const reqs = G().variant(rid).ingredients;
        const have = G().ingredientsReady(rid);
        const already = G().count(R.result) > 0;
        body.appendChild(
          h('button', { class: 'btn choice recipe-btn', on: { click: () => (already ? note('Hai già una ' + R.name + '. Usala prima di prepararne un’altra!') : craft(rid)) } },
            h('img', { src: L.Icons.item(R.result, 56), alt: '' }),
            h('span', { class: 'rtxt' }, h('strong', { text: R.name }), h('span', { text: 'Servono: ' + L.fmtList(reqs) + '.' }), h('span', { class: 'muted', text: have ? 'Hai tutto!' : 'Ti mancano ancora degli ingredienti.' })))
        );
      });
      body.appendChild(h('div', { class: 'ws-msg', 'aria-live': 'polite' }));
    };
    const note = (t) => { const m = L.$('.ws-msg', body); if (m) m.textContent = t; };

    // ---- 2. preparazione ----
    const craft = (rid) => {
      const R = L.RECIPES[rid];
      const v = G().variant(rid);
      const reqs = v.ingredients;
      const added = {};
      body.innerHTML = '';
      const msg = h('div', { class: 'ws-msg', 'aria-live': 'polite' });
      const list = h('div', { class: 'ws-req' });
      const pot = h('div', { class: 'ws-pot' });
      const inv = h('div', { class: 'grid small' });
      const act = h('div', { class: 'ws-act' });
      const paintReq = () => {
        list.innerHTML = '';
        Object.keys(reqs).forEach((id) => {
          const ok = (added[id] || 0) >= reqs[id];
          list.appendChild(h('div', { class: 'reqrow' + (ok ? ' ok' : '') }, h('img', { src: L.Icons.item(id, 40), alt: '' }), h('span', { text: L.ITEMS[id].name + ': ' + (added[id] || 0) + ' / ' + reqs[id] }), ok ? ico('check') : null));
        });
      };
      const ready = () => Object.keys(reqs).every((id) => (added[id] || 0) >= reqs[id]);
      const paintInv = () => {
        inv.innerHTML = '';
        Object.keys(G().state.inv).forEach((id) => {
          const it = L.ITEMS[id];
          if (!it || it.kind !== 'ingrediente') return;
          const left = G().count(id) - (added[id] || 0);
          if (left <= 0) return;
          inv.appendChild(h('button', { class: 'slot', on: { click: () => addIng(id) } }, h('img', { src: L.Icons.item(id, 56), alt: '' }), h('span', { class: 'sname', text: it.name }), h('span', { class: 'qty', text: '×' + left })));
        });
      };
      const addIng = (id) => {
        if (!reqs[id]) {
          L.Audio.sfx('soft');
          msg.textContent = 'Hmm, ' + L.ITEMS[id].name + ' non serve per questa miscela. Guarda la lista!';
          return;
        }
        if ((added[id] || 0) >= reqs[id]) {
          L.Audio.sfx('soft');
          msg.textContent = 'Di questo ne basta già abbastanza.';
          return;
        }
        added[id] = (added[id] || 0) + 1;
        L.Audio.sfx('pop');
        msg.textContent = '';
        paintReq();
        paintInv();
        if (ready()) {
          later(() => runSteps(), 500);
        }
      };

      body.append(
        h('div', { class: 'ws-title' }, h('img', { src: L.Icons.item(R.result, 48), alt: '' }), h('strong', { text: R.name })),
        h('p', { class: 'muted', text: R.desc }),
        list, pot, h('p', { text: 'Tocca gli ingredienti per metterli nel calderone.' }), inv, msg, act
      );
      act.appendChild(h('button', { class: 'btn', on: { click: chooser } }, ico('back'), h('span', { text: 'Cambia ricetta' })));
      paintReq();
      paintInv();
      if (!Object.keys(reqs).every((id) => G().has(id, reqs[id]))) {
        msg.textContent = 'Ti mancano ancora degli ingredienti. Cercali nella Foresta delle Alghe.';
      }

      // ---- passaggi ----
      const runSteps = () => {
        inv.innerHTML = '';
        act.innerHTML = '';
        let si = 0;
        const next = () => {
          if (si >= v.steps.length) return finish();
          doStep(v.steps[si], () => { si++; next(); }, si, v.steps.length);
        };
        next();
      };
      const dots = (n, done) => h('div', { class: 'dots' }, Array.from({ length: n }, (_, i) => h('i', { class: i < done ? 'on' : '' })));
      const doStep = (key, cb, idx, total) => {
        const S = L.STEPS[key];
        pot.innerHTML = '';
        act.innerHTML = '';
        msg.textContent = '';
        pot.appendChild(h('div', { class: 'ws-step', text: 'Passaggio ' + (idx + 1) + ' di ' + total + ': ' + S.name }));
        pot.appendChild(h('p', { class: 'ws-steptext', text: S.text + '.' }));
        say(S.text);
        if (S.taps) {
          let n = 0;
          const d = h('div', { class: 'dots' });
          const upd = () => { d.innerHTML = ''; for (let i = 0; i < S.taps; i++) d.appendChild(h('i', { class: i < n ? 'on' : '' })); };
          upd();
          const b = h('button', { class: 'btn primary big stepbtn', on: { click: () => { n++; L.Audio.sfx('pop'); upd(); if (n >= S.taps) { b.disabled = true; later(cb, 450); } } } }, h('span', { text: S.name + '!' }));
          pot.appendChild(d);
          act.appendChild(b);
          b.focus({ preventScroll: true });
        } else if (S.hold) {
          const bar = h('div', { class: 'bar' }, h('i'));
          const fill = bar.firstChild;
          let start = 0, raf = 0, finished = false;
          const loop = () => {
            const p = Math.min(1, (performance.now() - start) / S.hold);
            fill.style.width = p * 100 + '%';
            if (p >= 1) { finished = true; L.Audio.sfx('collect'); b.disabled = true; later(cb, 400); return; }
            raf = requestAnimationFrame(loop);
          };
          const down = (e) => { if (finished || start) return; e.preventDefault(); start = performance.now(); L.Audio.sfx('whoosh'); raf = requestAnimationFrame(loop); };
          const up = () => { if (finished || !start) return; cancelAnimationFrame(raf); start = 0; fill.style.width = '0%'; msg.textContent = 'Tieni premuto ancora un po’, senza fretta.'; };
          const b = h('button', { class: 'btn primary big stepbtn', on: { pointerdown: down, pointerup: up, pointerleave: up, pointercancel: up, keydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.stopPropagation(); down(e); } }, keyup: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.stopPropagation(); up(); } }, contextmenu: (e) => e.preventDefault() } }, h('span', { text: 'Tieni premuto' }));
          pot.appendChild(bar);
          act.appendChild(b);
          b.focus({ preventScroll: true });
        } else if (S.wait) {
          const bar = h('div', { class: 'bar' }, h('i'));
          const fill = bar.firstChild;
          const t0 = performance.now();
          const loop = () => {
            const p = Math.min(1, (performance.now() - t0) / S.wait);
            fill.style.width = p * 100 + '%';
            if (p >= 1) { L.Audio.sfx('collect'); later(cb, 300); return; }
            timers.push(requestAnimationFrame(loop));
          };
          pot.appendChild(bar);
          act.appendChild(h('p', { class: 'muted', text: 'Aspetta un momento…' }));
          loop();
        }
      };
      const finish = () => {
        // consuma gli ingredienti e consegna la miscela
        Object.keys(reqs).forEach((id) => G().remove(id, reqs[id]));
        G().add(R.result, 1);
        G().setFlag('crafted_' + R.id);
        L.Audio.sfx('success');
        pot.innerHTML = '';
        act.innerHTML = '';
        msg.textContent = '';
        list.remove();
        body.innerHTML = '';
        body.append(
          h('div', { class: 'center' },
            h('img', { class: 'bigstar', src: L.Icons.item(R.result, 120), alt: '' }),
            h('h3', { text: 'Hai preparato: ' + R.name + '!' }),
            h('p', { text: R.effect }),
            h('button', { class: 'btn primary big', on: { click: close } }, h('span', { text: 'Ok' }))
          )
        );
        say('Hai preparato: ' + R.name);
      };
    };

    chooser();
    const f = L.$('button', body);
    if (f) f.focus({ preventScroll: true });
  };
})();

/* 90-main.js: avvio, ciclo di gioco, salvataggio automatico e strumenti di prova (solo con #debug nell'indirizzo). */
(function () {
  'use strict';
  const L = window.L;
  L.mode = 'title';

  const start = () => {
    const app = L.$('#app');
    L.UI.init(app);
    L.Render.init(L.$('#cv'));
    L.Input.init(L.$('#stage'));
    L.World.init();
    L.Game.applySettings();
    L.UI.askRole();

    let last = performance.now();
    let lastDraw = 0;
    let t = 0;
    const loop = (now) => {
      // Conserva la velocita reale anche se un fotogramma e lento. Gli
      // aggiornamenti fisici vengono poi divisi in passi brevi e sicuri.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      try {
        if (L.mode === 'game' && L.Game.state && L.World.ready) {
          const modal = L.UI.modalOpen();
          // Modalita leggera: 30 FPS mentre si nuota, 15 quando Lypo e fermo
          // e 10 con menu o dialoghi. Comandi e pulsanti restano immediati.
          // l'interfaccia rimane reattiva senza ridisegnare inutilmente la scena.
          const moving = Math.abs(L.Input.a) + Math.abs(L.Input.b) > 0.02 || L.World.player.speed > 0.025 || L.World.player.busy;
          const due = now - lastDraw >= (modal ? 100 : moving ? 33 : 66);
          if (due) {
            const drawDt = Math.min(0.1, lastDraw ? (now - lastDraw) / 1000 : dt);
            let remaining = drawDt;
            while (remaining > 0) {
              const step = Math.min(1 / 30, remaining);
              L.World.update(step, L.Input);
              remaining -= step;
            }
            L.Render.frame(drawDt, t);
            lastDraw = now;
          }
        } else {
          // Il titolo usa animazioni lente: 20 FPS sono sufficienti.
          if (now - lastDraw >= 50) {
            const drawDt = Math.min(0.05, lastDraw ? (now - lastDraw) / 1000 : dt);
            L.Render.title(drawDt, t);
            lastDraw = now;
          }
        }
        L.UI.tick();
      } catch (e) {
        console.error('[ciclo]', e);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    setInterval(() => { if (L.mode === 'game') L.Game.save(); }, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && L.mode === 'game') L.Game.save();
    });
    window.addEventListener('pagehide', () => { if (L.mode === 'game') L.Game.save(); });
    // un primo tocco in qualsiasi punto abilita l'audio
    window.addEventListener('pointerdown', () => L.Audio.init(), { once: true });

    if (/debug/.test(location.hash)) {
      window.LumeraDebug = {
        L,
        state: () => L.Game.state,
        player: () => L.World.player,
        objs: () => L.World.objs.map((o) => o.id + '@' + o.x + ',' + o.y),
        goto(area, x, y) { L.World.enter(area, x, y); L.Game.areaId = area; },
        setFlag: (f, v) => L.Game.setFlag(f, v),
        give: (id, n) => L.Game.add(id, n || 1),
        act: () => L.World.act(),
        near: () => (L.World.near ? L.World.near.label : null),
        open: (id) => L.Puzzles.open(id),
      };
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
