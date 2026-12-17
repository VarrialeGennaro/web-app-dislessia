/* 00-core.js */
(function () {
  "use strict";
  const L = (window.L = window.L || {});
  L.TAU = Math.PI * 2;
  L.$ = (s, r) => (r || document).querySelector(s);
  L.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.smooth = (t) => {
    t = L.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  L.hash = (x, y) => {
    let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  L.seeded = (seed) => {
    let s = (seed || 1) % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };
  L.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  L.isTouch = () =>
    "ontouchstart" in window || (navigator.maxTouchPoints || 0) > 0;

  L.h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k === "html") el.innerHTML = v;
        else if (k === "on") {
          for (const ev in v) el.addEventListener(ev, v[ev]);
        } else if (k === "style" && typeof v === "object") {
          Object.assign(el.style, v);
        } else if (k === "selected" || k === "checked" || k === "disabled") {
          el[k] = !!v;
        } else {
          el.setAttribute(k, String(v));
        }
      }
    }
    const flat = kids.flat(4);
    for (const c of flat) {
      if (c == null || c === false) continue;
      el.appendChild(
        typeof c === "string" || typeof c === "number"
          ? document.createTextNode(String(c))
          : c,
      );
    }
    return el;
  };

  const bus = {};
  L.on = (ev, fn) => {
    (bus[ev] = bus[ev] || []).push(fn);
  };
  L.emit = (ev, data) => {
    (bus[ev] || []).slice().forEach((fn) => fn(data));
  };

  const mem = {};
  L.store = {
    get: (k) => {
      try {
        const raw = localStorage.getItem(k);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return mem[k] || null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {
        mem[k] = v;
      }
    },
    del: (k) => {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        delete mem[k];
      }
    },
  };

  L.TW = 90.5;
  L.TH = 45.25;
  L.isoX = (x, y) => (x - y) * (L.TW * 0.5);
  L.isoY = (x, y) => (x + y) * (L.TH * 0.5);
  L.screenToWorldDir = (sx, sy) => {
    const a = sx / (L.TW * 0.5);
    const b = sy / (L.TH * 0.5);
    return [(a + b) * 0.5, (b - a) * 0.5];
  };
})();

/* 10-data.js */
(function () {
  "use strict";
  const L = window.L;
  const G = () => L.Game;
  const say = (who, text) => ({ who, text });
  L.say = say;

  L.T = {
    title: "Lumera",
    subtitle: "Una storia di mare, parole e amici da aiutare",
    cont: "Continua",
    newGame: "Nuova avventura",
    wiki: "Wiki di Lumera",
    settings: "Impostazioni",
    ageQ: "Quanti anni ha chi gioca?",
    diffQ: "Come vuoi giocare?",
    diffNote:
      "Puoi cambiare livello in qualsiasi momento dalle Impostazioni. Non ci sono né timer né errori gravi.",
    back: "Indietro",
    confirmRestart: "Vuoi iniziare una nuova avventura?",
    yesRestart: "Sì, ricomincia",
    noBack: "No, torna indietro",
  };

  L.AGES = {
    "6-8": { label: "6–8 anni", level: "esploratore", bigText: true },
    "9-11": { label: "9–11 anni", level: "avventuriero", bigText: false },
    "12+": { label: "12+ anni", level: "maestro", bigText: false },
  };
  L.LEVELS = ["esploratore", "avventuriero", "maestro"];

  L.PROFILES = {
    esploratore: {
      name: "Esploratore",
      desc: "Parole brevi, immagini e aiuti subito disponibili.",
      sylWords: 2,
      sylDistractors: 1,
      clueMode: 1,
      offerHints: true,
      offerAfter: 1,
      hintLevels: 3,
      gaps: 2,
      gapOptions: 2,
      storyCards: 3,
      storyExtra: 0,
      rhymeRounds: 2,
      rhymeOptions: 2,
    },
    avventuriero: {
      name: "Avventuriero",
      desc: "Più parole, sillabe e carte da mettere in ordine.",
      sylWords: 3,
      sylDistractors: 2,
      clueMode: 2,
      offerHints: true,
      offerAfter: 2,
      hintLevels: 3,
      gaps: 3,
      gapOptions: 3,
      storyCards: 4,
      storyExtra: 1,
      rhymeRounds: 3,
      rhymeOptions: 3,
    },
    maestro: {
      name: "Maestro",
      desc: "Tutte le sfide complete e carte extra da riconoscere.",
      sylWords: 4,
      sylDistractors: 3,
      clueMode: 3,
      offerHints: false,
      offerAfter: 3,
      hintLevels: 3,
      gaps: 4,
      gapOptions: 4,
      storyCards: 5,
      storyExtra: 1,
      rhymeRounds: 4,
      rhymeOptions: 4,
    },
  };

  L.SPEAKERS = {
    narr: { name: "Narratore", pitch: 1.0 },
    lypo: { name: "Lypo", pitch: 1.25 },
    tarta: { name: "Nonna Tarta", pitch: 0.85 },
    lilla: { name: "Lilla", pitch: 1.35 },
    pino: { name: "Pino", pitch: 0.92 },
    rio: { name: "Rio", pitch: 1.15 },
    fiocco: { name: "Fiocco", pitch: 1.42 },
    bolla: { name: "Bolla", pitch: 1.28 },
    onda: { name: "Onda", pitch: 1.05 },
  };

  L.ITEMS = {
    alga: {
      name: "Alga",
      kind: "ingrediente",
      clue: "Cresce verde e flessuosa nella Foresta.",
      desc: "Foglie verdi e morbide che ondeggiano con la corrente nella Foresta delle Alghe.",
      func: "Serve per preparare la Miscela Frizzante e la Miscela Profumata all’Officina.",
    },
    spugna: {
      name: "Spugna marina",
      kind: "ingrediente",
      clue: "Gialla e porosa, assorbe l’acqua.",
      desc: "Una spugna giallo dorato con tanti piccoli forellini, morbida e leggera.",
      func: "Aiuta a trattenere gli ingredienti nelle miscele preparate all’Officina.",
    },
    sabbia: {
      name: "Sabbia dorata",
      kind: "ingrediente",
      clue: "Chiara e soffice sul fondale.",
      desc: "Un mucchietto di sabbia chiara e dorata raccolta dal fondale marino.",
      func: "Serve come base per la Miscela Frizzante e la Miscela Luminosa.",
    },
    conchiglia: {
      name: "Conchiglia",
      kind: "ingrediente",
      clue: "Rosa e a ventaglio sulla sabbia.",
      desc: "Una conchiglia rosa pallido con delicate scanalature a ventaglio.",
      func: "È un ingrediente fondamentale per la Miscela Profumata.",
    },
    stella: {
      name: "Stella marina",
      kind: "ingrediente",
      clue: "Arancione a cinque punte.",
      desc: "Una piccola stella marina arancione a cinque punte, lucida e allegra.",
      func: "Serve per rendere brillante la Miscela Luminosa nella Grotta.",
    },
    perla: {
      name: "Perla",
      kind: "ingrediente",
      clue: "Bianca e lucente, nascosta da Rio.",
      desc: "Una perla bianca e perlacea con riflessi dolci e luminosi.",
      func: "Ingredienti prezioso per completare la Miscela Profumata.",
    },
    cristallo: {
      name: "Cristallo marino",
      kind: "ingrediente",
      clue: "Azzurro e luminoso nella Grotta.",
      desc: "Un cristallo trasparente dai riflessi azzurri che brilla nell’acqua.",
      func: "Dona luce alla Miscela Luminosa per calmare il vortice.",
    },
    frizzante: {
      name: "Miscela Frizzante",
      kind: "miscela",
      clue: "Piena di bollicine vivaci.",
      desc: "Una boccetta con liquido verde acqua e bollicine che frizzano allegramente.",
      func: "Serve per sollevare il masso nella Strettoia o per fare un passo magico negli enigmi.",
      magicHint: "Le bollicine frizzanti mettono in ordine una sillaba!",
    },
    profumata: {
      name: "Miscela Profumata",
      kind: "miscela",
      clue: "Dal profumo dolce di mare e fiori.",
      desc: "Una boccetta rosa tenue che sprigiona un profumo dolce e rassicurante.",
      func: "Aiuta a far uscire Fiocco dal nascondiglio o a guidare la scelta negli enigmi.",
      magicHint: "Il profumo dolce ti guida verso la scelta giusta!",
    },
    luminosa: {
      name: "Miscela Luminosa",
      kind: "miscela",
      clue: "Brilla come una piccola stella.",
      desc: "Una boccetta dorata che emette una luce calda e tranquilla.",
      func: "Calma il vortice nella Grotta dei Cristalli o illumina la risposta negli enigmi.",
      magicHint: "La luce dorata illumina la risposta corretta!",
    },
    stone: {
      name: "Sasso liscio",
      kind: "oggetto",
      clue: "Pesante ma facile da trasportare.",
      desc: "Un sasso grigio levigato dall’acqua, perfetto per premere una pedana.",
      func: "Appoggialo sulla pedana di pietra nella Foresta per aprire il cancello di alghe.",
    },
  };

  L.WORDS = {
    alga: { syl: ["al", "ga"], item: "alga" },
    spugna: { syl: ["spu", "gna"], item: "spugna" },
    sabbia: { syl: ["sab", "bia"], item: "sabbia" },
    conchiglia: { syl: ["con", "chi", "glia"], item: "conchiglia" },
    stella: { syl: ["stel", "la"], item: "stella" },
    perla: { syl: ["per", "la"], item: "perla" },
    cristallo: { syl: ["cri", "stal", "lo"], item: "cristallo" },
  };
  Object.keys(L.WORDS).forEach((k) => {
    L.WORDS[k].text = L.WORDS[k].syl.join("");
  });

  L.STEPS = {
    pour: {
      name: "Versa",
      taps: 3,
      text: "Tocca 3 volte per versare gli ingredienti nel calderone.",
    },
    stir: {
      name: "Mescola",
      hold: 1400,
      text: "Tieni premuto per mescolare piano.",
    },
    bubble: {
      name: "Bolle",
      taps: 4,
      text: "Tocca 4 volte per far salire le bolle.",
    },
    rest: {
      name: "Riposa",
      wait: 1500,
      text: "Lascia riposare la miscela un momento…",
    },
  };

  L.RECIPES = {
    frizzante: {
      name: "Miscela Frizzante",
      result: "frizzante",
      desc: "Bollicine vivaci per smuovere ciò che è pesante.",
      effect:
        "Ora hai una Miscela Frizzante nello zaino: usala sul masso nella Strettoia!",
      variants: {
        esploratore: {
          ingredients: { alga: 1, sabbia: 1 },
          steps: ["pour", "bubble"],
        },
        avventuriero: {
          ingredients: { alga: 1, sabbia: 1, spugna: 1 },
          steps: ["pour", "stir", "bubble"],
        },
        maestro: {
          ingredients: { alga: 2, sabbia: 1, spugna: 1 },
          steps: ["pour", "stir", "bubble", "rest"],
        },
      },
    },
    profumata: {
      name: "Miscela Profumata",
      result: "profumata",
      desc: "Un profumo dolce per rassicurare chi si nasconde.",
      effect:
        "Ora hai una Miscela Profumata nello zaino: usala tra le alghe alte per Fiocco!",
      variants: {
        esploratore: {
          ingredients: { conchiglia: 1, alga: 1 },
          steps: ["pour", "stir"],
        },
        avventuriero: {
          ingredients: { conchiglia: 1, alga: 1, perla: 1 },
          steps: ["pour", "stir", "rest"],
        },
        maestro: {
          ingredients: { conchiglia: 2, alga: 1, perla: 1 },
          steps: ["pour", "stir", "bubble", "rest"],
        },
      },
    },
    luminosa: {
      name: "Miscela Luminosa",
      result: "luminosa",
      desc: "Una luce calma per tranquillizzare le acque agitate.",
      effect:
        "Ora hai una Miscela Luminosa nello zaino: usala sul vortice nella Grotta!",
      variants: {
        esploratore: {
          ingredients: { cristallo: 1, sabbia: 1 },
          steps: ["pour", "bubble"],
        },
        avventuriero: {
          ingredients: { cristallo: 1, stella: 1, sabbia: 1 },
          steps: ["pour", "stir", "bubble"],
        },
        maestro: {
          ingredients: { cristallo: 2, stella: 1, spugna: 1 },
          steps: ["pour", "stir", "bubble", "rest"],
        },
      },
    },
  };

  L.fmtList = (reqs) =>
    Object.keys(reqs)
      .map((id) => reqs[id] + " " + L.ITEMS[id].name)
      .join(", ");

  L.ACCESSORIES = [
    { id: "shell", name: "una collana di conchiglie" },
    { id: "goggles", name: "occhiali da esploratore" },
    { id: "bag", name: "una borsa decorata" },
    { id: "crown", name: "una stella sulla fronte" },
  ];

  L.QUESTS = [
    {
      id: "main",
      title: "Il sentiero di Rio",
      main: true,
      steps: [
        {
          id: "talked_tarta",
          text: "Parla con Nonna Tarta a Lumera",
          target: () => "tarta",
        },
        {
          id: "puzzle_recipe",
          text: "Rimetti in ordine la ricetta con Nonna Tarta",
          target: () => "tarta",
        },
        {
          id: "crafted_frizzante",
          text: "Prepara la Miscela Frizzante all’Officina",
          auto: () => G().has("frizzante", 1),
          target: () => "officina",
        },
        {
          id: "boulder_cleared",
          text: "Libera il passaggio nella Foresta con la Miscela Frizzante",
          target: () => "boulder",
        },
        {
          id: "talked_rio",
          text: "Parla con Rio e riportalo a Lumera",
          target: () => "rio_forest",
          star: "Hai aiutato Rio a tornare a Lumera!",
        },
      ],
    },
    {
      id: "lilla",
      title: "Il messaggio nella bottiglia",
      steps: [
        {
          id: "talked_lilla",
          text: "Parla con Lilla a Lumera",
          target: () => "lilla",
        },
        {
          id: "puzzle_message",
          text: "Completa il messaggio nella bottiglia con Lilla",
          target: () => "lilla",
        },
        {
          id: "picked_perla",
          text: "Trova la perla vicino allo scoglio a ventaglio",
          auto: () => G().state.picked.perla,
          target: () => "perla",
        },
        {
          id: "crafted_profumata",
          text: "Prepara la Miscela Profumata all’Officina",
          auto: () => G().has("profumata", 1),
          target: () => "officina",
          star: "Hai trovato la perla e preparato la Miscela Profumata!",
        },
      ],
    },
    {
      id: "pino",
      title: "Dov’è Fiocco?",
      steps: [
        {
          id: "talked_pino",
          text: "Parla con Pino a Lumera",
          target: () => "pino",
        },
        {
          id: "puzzle_story",
          text: "Metti in ordine la storia di Fiocco con Pino",
          target: () => "pino",
        },
        {
          id: "fiocco_found",
          text: "Usa la Miscela Profumata tra le alghe alte",
          target: () => "thicket",
          star: "Hai ritrovato Fiocco nella Foresta delle Alghe!",
        },
      ],
    },
    {
      id: "bolla",
      title: "L’eco nella Grotta",
      steps: [
        {
          id: "talked_bolla",
          text: "Parla con Bolla nella Grotta dei Cristalli",
          target: () => "bolla",
        },
        {
          id: "puzzle_rhymes",
          text: "Gioca con le rime nella Grotta",
          target: () => "bolla",
        },
        {
          id: "vortex_calmed",
          text: "Calma il vortice con la Miscela Luminosa",
          target: () => "vortex",
          star: "Hai illuminato e calmato il vortice della Grotta!",
        },
      ],
    },
  ];

  const T = (L.Talk = {});
  T.intro = () => ({
    lines: [
      say(
        "narr",
        "Benvenuto a Lumera! Qui l’acqua è limpida e le conchiglie brillano al sole.",
      ),
      say(
        "lypo",
        "Ciao! Io sono Lypo. Parliamo con Nonna Tarta per scoprire cosa sta succedendo.",
      ),
    ],
    onEnd: () => G().setFlag("intro_seen"),
  });

  T.tarta = () => {
    G().setFlag("talked_tarta");
    if (!G().flag("puzzle_recipe")) {
      return {
        lines: [
          say("tarta", "Ciao Lypo! Che bello vederti."),
          say(
            "tarta",
            "Stavo leggendo la ricetta per smuovere un masso nella Foresta, ma l’acqua ha mescolato le sillabe.",
          ),
        ],
        onEnd: () => L.Puzzles.open("recipe"),
      };
    }
    if (!G().flag("boulder_cleared")) {
      return {
        lines: [
          say(
            "tarta",
            "Raccogli gli ingredienti nella Foresta e prepara la Miscela Frizzante all’Officina.",
          ),
        ],
      };
    }
    return {
      lines: [
        say("tarta", "Che meraviglia rivedere Rio sano e salvo!"),
      ],
    };
  };

  T.lilla = () => {
    G().setFlag("talked_lilla");
    G().learnRecipe("profumata");
    if (!G().flag("puzzle_message")) {
      return {
        lines: [
          say("lilla", "Ciao Lypo! Ho trovato un messaggio nella bottiglia."),
          say(
            "lilla",
            "Alcune lettere sono andate via: aiutami a completarle così capiamo dove ha nascosto la perla.",
          ),
        ],
        onEnd: () => L.Puzzles.open("message"),
      };
    }
    return {
      lines: [
        say(
          "lilla",
          "Ricorda: la perla è sotto lo scoglio a ventaglio, nella Foresta delle Alghe!",
        ),
      ],
    };
  };

  T.pino = () => {
    G().setFlag("talked_pino");
    if (!G().flag("puzzle_story")) {
      return {
        lines: [
          say(
            "pino",
            "Povero Fiocco... Non lo vedo da quando c’è stata una forte corrente.",
          ),
          say(
            "pino",
            "Mettiamo in ordine quello che è successo così capiamo dove si è nascosto.",
          ),
        ],
        onEnd: () => L.Puzzles.open("story"),
      };
    }
    if (!G().flag("fiocco_found")) {
      return {
        lines: [
          say(
            "pino",
            "Prepara una Miscela Profumata all’Officina e portala tra le alghe alte della Foresta.",
          ),
        ],
      };
    }
    return {
      lines: [
        say(
          "pino",
          "Grazie a te Fiocco è tornato sereno! Sei un vero amico.",
        ),
      ],
    };
  };

  T.bolla = () => {
    G().setFlag("talked_bolla");
    G().learnRecipe("luminosa");
    if (!G().flag("puzzle_rhymes")) {
      return {
        lines: [
          say(
            "bolla",
            "Benvenuto nella Grotta dei Cristalli! Qui le parole rimbalzano come un’eco.",
          ),
          say(
            "bolla",
            "Proviamo a trovare le rime giuste? Poi ti insegnerò una ricetta luminosa!",
          ),
        ],
        onEnd: () => L.Puzzles.open("rhymes"),
      };
    }
    if (!G().flag("vortex_calmed")) {
      return {
        lines: [
          say(
            "bolla",
            "Prepara la Miscela Luminosa all’Officina con cristalli, stella marina e sabbia, poi usala sul vortice!",
          ),
        ],
      };
    }
    return {
      lines: [
        say(
          "bolla",
          "Ora il vortice brilla dolce e calmo. Grazie Lypo!",
        ),
      ],
    };
  };

  T.onda = () => ({
    lines: [
      say(
        "onda",
        "Ciao Lypo! Io sono Onda. Se ti va di esplorare le parole del mare, proviamo a completare le sillabe!",
      ),
    ],
    onEnd: () => L.Puzzles.open("sylpick"),
  });

  T.rioForest = () => ({
    lines: [
      say(
        "rio",
        "Evviva! Sentivo i sassi cadere e non riuscivo più a uscire.",
      ),
      say(
        "rio",
        "Grazie Lypo per aver liberato il passaggio! Torno subito da Nonna Tarta.",
      ),
    ],
    onEnd: () => {
      G().setFlag("talked_rio");
      G().setFlag("rio_home");
    },
  });

  T.rioHome = () => ({
    lines: [
      say(
        "rio",
        "Che bello essere tornato a Lumera! Guarda quante decorazioni hai già sbloccato.",
      ),
    ],
  });

  T.finale = () => ({
    lines: [
      say(
        "narr",
        "Hai illuminato Lumera, aiutato gli amici e raccolto tutte le Stelle!",
      ),
      say(
        "narr",
        "Puoi continuare a esplorare, consultare la Wiki o rigiocare qualsiasi enigma quando vuoi.",
      ),
    ],
  });

  L.PUZZLES = {
    recipe: {
      id: "recipe",
      type: "syllables",
      speaker: "tarta",
      title: "La ricetta rovinata",
      context:
        "L’acqua ha sparpagliato le sillabe degli ingredienti. Rimettile in ordine per leggere la ricetta.",
      instruction:
        "Tocca le sillabe nell’ordine giusto per formare il nome dell’ingrediente.",
      words: () => Object.keys(G().variant("frizzante").ingredients),
      onSolved: () => {
        G().setFlag("puzzle_recipe");
        G().learnRecipe("frizzante");
      },
      after: () => [
        say("tarta", "Bravissimo! Adesso la ricetta si legge bene."),
        say(
          "tarta",
          "Ci servono " +
            L.fmtList(G().variant("frizzante").ingredients) +
            ".",
        ),
      ],
    },

    message: {
      id: "message",
      type: "orthography",
      speaker: "lilla",
      title: "Il messaggio nella bottiglia",
      context:
        "L’acqua ha cancellato alcune lettere. Scegli quelle giuste per leggere il messaggio di Rio.",
      instruction:
        "Tocca una parola con il buco e scegli le lettere giuste.",
      lines: [
        ["Cara Lilla,"],
        [
          "ho nascosto una perla sotto lo ",
          { g: "scoglio" },
          " a forma di ventaglio.",
        ],
        [
          "La trovi vicino alla ",
          { g: "sabbia" },
          " bianca, tra le ",
          { g: "conchiglie" },
          ".",
        ],
        ["Apri bene gli ", { g: "occhi" }, "!"],
        ["Il tuo amico Rio"],
      ],
      gapOrder: ["sabbia", "conchiglie", "scoglio", "occhi"],
      gaps: {
        sabbia: {
          pre: "sa",
          ans: "bb",
          post: "ia",
          opts: ["bb", "b", "pp", "tt"],
          say: "sabbia",
          rule: "Ascolta: SAB-BIA. La B si sente due volte: si scrive doppia.",
        },
        conchiglie: {
          pre: "conchi",
          ans: "gli",
          post: "e",
          opts: ["gli", "li", "gi", "ghi"],
          say: "conchiglie",
          rule: "Il suono di CONCHI-GLIE si scrive GLI, come in FAMIGLIA.",
        },
        scoglio: {
          pre: "sco",
          ans: "gli",
          post: "o",
          opts: ["gli", "li", "gi", "lli"],
          say: "scoglio",
          rule: "In SCO-GLIO c’è lo stesso suono GLI di CONCHIGLIE.",
        },
        occhi: {
          pre: "o",
          ans: "cc",
          post: "hi",
          opts: ["cc", "c", "gg", "ch"],
          say: "occhi",
          rule: "In OC-CHI la C si sente due volte e la H mantiene il suono duro.",
        },
      },
      onSolved: () => G().setFlag("puzzle_message"),
      after: () => [
        say(
          "lilla",
          "Ora si legge tutto! La perla è sotto lo scoglio a ventaglio, nella Foresta delle Alghe.",
        ),
      ],
    },

    story: {
      id: "story",
      type: "narrative",
      speaker: "pino",
      title: "La storia di Fiocco",
      context:
        "Mettendo in ordine quello che è successo, capiremo dove cercare Fiocco.",
      instruction:
        "Tocca le carte nell’ordine in cui sono successe le cose.",
      cards: [
        {
          id: "c1",
          text: "Fiocco giocava con una bollicina.",
          icon: "bubble",
        },
        { id: "c2", text: "Arrivò una forte corrente.", icon: "current" },
        {
          id: "c3",
          text: "La corrente portò Fiocco tra le alghe alte.",
          icon: "kelp",
        },
        {
          id: "c4",
          text: "Fiocco si nascose, perché aveva paura.",
          icon: "hide",
        },
        {
          id: "c5",
          text: "Adesso Fiocco aspetta aiuto nella foresta.",
          icon: "wait",
        },
      ],
      extra: [
        {
          id: "x1",
          text: "Pino mangiò un’alga a colazione.",
          icon: "alga",
        },
      ],
      byLevel: {
        esploratore: ["c1", "c2", "c4"],
        avventuriero: ["c1", "c2", "c3", "c4"],
        maestro: ["c1", "c2", "c3", "c4", "c5"],
      },
      onSolved: () => G().setFlag("puzzle_story"),
      after: () => [
        say(
          "pino",
          "Ora ricordo! Fiocco è nascosto tra le alghe alte della foresta.",
        ),
      ],
    },

    rhymes: {
      id: "rhymes",
      type: "rhymes",
      speaker: "bolla",
      title: "L’eco delle rime",
      context:
        "Nella Grotta le parole rimbalzano come un’eco. Scegli la parola che fa rima o suona simile!",
      instruction:
        "Ascolta la parola guida e tocca quella che fa rima.",
      rounds: [
        {
          prompt: "mare",
          clue: "Quale parola fa rima con MARE?",
          icon: "bubble",
          ans: "stare",
          opts: ["stare", "pesce", "onda", "scoglio"],
          hint: "MARE finisce in -ARE: cerca la parola che finisce in -ARE.",
        },
        {
          prompt: "onda",
          clue: "Quale parola fa rima con ONDA?",
          icon: "current",
          ans: "sponda",
          opts: ["sponda", "alga", "luce", "corallo"],
          hint: "ONDA finisce in -ONDA: ascolta il finale.",
        },
        {
          prompt: "luce",
          clue: "Quale parola fa rima con LUCE?",
          icon: "alga",
          ans: "voce",
          opts: ["voce", "bolla", "sabbia", "perla"],
          hint: "LUCE finisce in -UCE: cerca il suono finale simile.",
        },
        {
          prompt: "bolla",
          clue: "Quale parola fa rima con BOLLA?",
          icon: "bubble",
          ans: "corolla",
          opts: ["corolla", "mare", "pinna", "grotta"],
          hint: "BOLLA finisce in -OLLA: cerca la rima.",
        },
      ],
      onSolved: () => {
        G().setFlag("puzzle_rhymes");
        G().learnRecipe("luminosa");
      },
      after: () => [
        say(
          "bolla",
          "Che bella eco! Ti ho insegnato la ricetta della Miscela Luminosa: preparala all’Officina!",
        ),
      ],
    },

    sylpick: {
      id: "sylpick",
      type: "sylpick",
      speaker: "onda",
      title: "Sillabe sull’onda",
      context:
        "Onda ha portato delle parole del mare a cui manca la prima sillaba.",
      instruction: "Scegli la sillaba iniziale per completare la parola.",
      items: [
        {
          full: "perla",
          rest: "la",
          ans: "per",
          opts: ["per", "bol", "ma"],
          item: "perla",
        },
        {
          full: "stella",
          rest: "la",
          ans: "stel",
          opts: ["stel", "cri", "sab"],
          item: "stella",
        },
        {
          full: "sabbia",
          rest: "bia",
          ans: "sab",
          opts: ["sab", "al", "spu"],
          item: "sabbia",
        },
        {
          full: "cristallo",
          rest: "stallo",
          ans: "cri",
          opts: ["cri", "con", "stel"],
          item: "cristallo",
        },
      ],
      onSolved: () => G().setFlag("puzzle_sylpick"),
      after: () => [
        say("onda", "Ottimo lavoro, Lypo! Le parole scivolano via lisce."),
      ],
    },
  };
})();

/* 20-art.js */
(function () {
  "use strict";
  const L = window.L;
  const TAU = L.TAU;
  const A = (L.Art = {});

  if (
    typeof CanvasRenderingContext2D !== "undefined" &&
    !CanvasRenderingContext2D.prototype.roundRect
  ) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(Array.isArray(r) ? r[0] : r || 0, w / 2, h / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }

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
  const shadow = (c, rx, ry, a) =>
    ell(c, 0, 0, rx, ry, "rgba(18,58,78," + (a == null ? 0.2 : a) + ")");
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

  A.speechBubble = (c, x, y, text) => {
    if (!text) return;
    c.save();
    c.font = "700 13px system-ui, sans-serif";
    const padX = 10;
    const w = Math.ceil(c.measureText(text).width) + padX * 2;
    const h = 26;
    const bx = x - w / 2;
    const by = y - h - 8;
    c.fillStyle = "rgba(252, 249, 242, 0.96)";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx, by, w, h, 13);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(x - 5, by + h);
    c.lineTo(x, by + h + 6);
    c.lineTo(x + 5, by + h);
    c.closePath();
    c.fill();
    c.fillStyle = "#27394a";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, x, by + h / 2);
    c.restore();
  };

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
    c.lineCap = "round";
    c.lineJoin = "round";
    const baseY = -hover + 6;

    for (let i = 0; i < 8; i++) {
      const k = (i - 3.5) / 3.5;
      const bx = k * 17;
      let px = bx;
      let py = baseY;
      const N = 7;
      for (let j = 1; j <= N; j++) {
        const u = j / N;
        const sway =
          Math.sin(t * 2.4 + i * 0.9 - u * 3.2) *
          (2.5 + 5 * u) *
          (1 + sp * 0.9);
        const nx = bx + k * u * 24 + sway - vx * u * 9 * sp;
        const ny =
          baseY +
          u * (hover * 0.9 + 8) +
          Math.sin(u * 3.1 + i) * 1.5 -
          vy * u * 4 * sp;
        c.strokeStyle = i % 2 ? "#E5775A" : "#EE8A68";
        c.lineWidth = 9 * (1 - u * 0.82) + 1.5;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(nx, ny);
        c.stroke();
        px = nx;
        py = ny;
      }
    }

    if (o.grab > 0) {
      const g = L.smooth(Math.min(1, o.grab));
      const gx = (o.gdx == null ? f : o.gdx) * g * 46;
      const gy = (o.gdy || 0) * g * 24;
      c.strokeStyle = "#EE8A68";
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(0, baseY + 2);
      c.quadraticCurveTo(gx * 0.5, baseY - 14, gx, baseY + gy + 10);
      c.stroke();
      ell(c, gx, baseY + gy + 10, 5, 5, "#FFB59A");
    }

    const hy = -hover - 26;
    c.save();
    c.translate(0, hy);
    c.rotate(o.tilt || 0);
    c.beginPath();
    c.ellipse(0, 0, 27, 31, 0, 0, TAU);
    c.fillStyle = rad(c, -8, -12, 4, 36, [
      [0, "#FFC2A8"],
      [0.55, "#EE8A68"],
      [1, "#D5654A"],
    ]);
    c.fill();
    ell(c, -10, -18, 7, 4, "rgba(255,255,255,.35)");
    [
      [-14, -20],
      [12, -22],
      [0, -26],
      [16, -10],
    ].forEach((p) =>
      ell(c, p[0], p[1], 2.4, 2.4, "rgba(255,200,180,.7)"),
    );
    const blink = t % 4.3 > 4.18 ? 0.12 : 1;
    const lx = (o.lookx == null ? f : o.lookx) * 2.2;
    const ly = (o.looky || 0) * 1.6;
    [-10, 10].forEach((ex) => {
      ell(
        c,
        ex,
        5,
        8.2,
        9.5 * blink,
        "#FFFFFF",
        "rgba(120,60,40,.35)",
        1,
      );
      if (blink > 0.5) {
        ell(c, ex + lx, 6 + ly, 4.4, 5, "#2B2A3A");
        ell(c, ex + lx - 1.3, 4 + ly, 1.6, 1.6, "#FFFFFF");
      }
    });
    ell(c, -18, 16, 5, 3.4, "rgba(255,120,140,.35)");
    ell(c, 18, 16, 5, 3.4, "rgba(255,120,140,.35)");
    c.strokeStyle = "#8A3F2E";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 15, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();

    if (o.stars >= 2) {
      c.strokeStyle = "#7A5A3A";
      c.lineWidth = 3;
      c.fillStyle = "rgba(190,232,242,.45)";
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
    if (o.stars >= 4) {
      A.starShape(c, 0, -34, 8, 3.6, "#9EE6DB");
    }
    c.restore();

    if (o.stars >= 1) {
      c.strokeStyle = "#F2C14E";
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, hy + 14, 22, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();
      c.fillStyle = "#E0AA32";
      c.beginPath();
      c.moveTo(f * 12, hy + 32);
      c.lineTo(f * 24, hy + 30 + Math.sin(t * 3) * 2);
      c.lineTo(f * 18, hy + 46);
      c.closePath();
      c.fill();
    }

    c.strokeStyle = "#8C5A36";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(f * 16, hy + 8);
    c.lineTo(-f * 18, hy + 38);
    c.stroke();
    c.save();
    c.translate(-f * 20, hy + 40);
    c.fillStyle = "#B9774B";
    c.beginPath();
    c.roundRect(-9, -7, 18, 15, 4);
    c.fill();
    c.fillStyle = "#9C5F39";
    c.beginPath();
    c.roundRect(-9, -7, 18, 7, 3);
    c.fill();
    if (o.stars >= 3) A.starShape(c, 0, 3, 5, 2.4, "#F2C14E");
    c.restore();

    if (o.carry) {
      c.strokeStyle = "#EE8A68";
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

  A.stone = (c, x, y, s, floating) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (!floating) shadow(c, 18, 7, 0.2);
    c.translate(0, floating ? 0 : -12);
    c.beginPath();
    c.ellipse(0, 0, 17, 14, 0, 0, TAU);
    c.fillStyle = rad(c, -5, -6, 2, 22, [
      [0, "#D9DEE3"],
      [1, "#8E9CAA"],
    ]);
    c.fill();
    ell(c, -6, -6, 5, 3, "rgba(255,255,255,.5)");
    c.restore();
  };

  const npcCommon = (o) => ({
    t: o.t || 0,
    f: o.face || 1,
    talk: o.talking ? 1 : 0,
  });

  A.turtle = (c, x, y, o) => {
    const { t, f, talk } = npcCommon(o);
    const hover = 14 + Math.sin(t * 1.6) * 2.5;
    c.save();
    c.translate(x, y);
    shadow(c, 42, 13, 0.2);
    c.translate(0, -hover);
    c.scale(f, 1);
    c.lineCap = "round";
    c.save();
    c.translate(-26, -8);
    c.rotate(0.5 + Math.sin(t * 2) * 0.1);
    ell(c, 0, 0, 16, 7, "#9DBF7E");
    c.restore();
    c.fillStyle = "#9DBF7E";
    c.beginPath();
    c.moveTo(-42, -16);
    c.lineTo(-56, -10);
    c.lineTo(-42, -8);
    c.fill();
    c.beginPath();
    c.ellipse(0, -26, 45, 31, 0, Math.PI, TAU);
    c.bezierCurveTo(45, -4, -45, -4, -45, -26);
    c.fillStyle = lin(c, -40, -56, 40, 0, [
      [0, "#A8CB86"],
      [0.6, "#76A25F"],
      [1, "#587F4E"],
    ]);
    c.fill();
    c.strokeStyle = "rgba(60,100,60,.55)";
    c.lineWidth = 2;
    [
      [-20, -34, 0, -50],
      [20, -34, 0, -50],
      [-20, -34, -30, -20],
      [20, -34, 30, -20],
      [-20, -34, 0, -18],
      [20, -34, 0, -18],
    ].forEach((p) => {
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(p[2], p[3]);
      c.stroke();
    });
    ell(c, 0, -10, 46, 6, "#F2D7A8");
    c.save();
    c.translate(18, -6);
    c.rotate(0.35 + Math.sin(t * 2.2) * 0.18);
    ell(c, 0, 0, 18, 7, "#A9C98B");
    c.restore();
    ell(c, 44, -22, 15, 13, "#B6D18F");
    ell(c, 56, -19, 7, 6, "#B6D18F");
    ell(c, 47, -26, 3, 3.4, "#2B2A3A");
    c.strokeStyle = "#7A5A3A";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(47, -26, 6.5, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(55, -17, 4 + talk * 1.5, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    c.restore();
  };

  A.crab = (c, x, y, o) => {
    const { t, talk } = npcCommon(o);
    c.save();
    c.translate(x, y);
    shadow(c, 40, 12, 0.2);
    c.lineCap = "round";
    c.lineJoin = "round";
    const by = -26 + Math.sin(t * 2) * 1.2;
    c.strokeStyle = "#C9503A";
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
    [-1, 1].forEach((s) => {
      const open =
        0.25 + Math.sin(t * 2.6 + (s > 0 ? 1 : 0)) * 0.12 + talk * 0.25;
      c.strokeStyle = "#D9604A";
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
        ell(c, 0, -10, 6.5, 12, "#E4684F");
        c.restore();
      });
      c.restore();
    });
    c.beginPath();
    c.ellipse(0, by, 34, 22, 0, 0, TAU);
    c.fillStyle = rad(c, -10, by - 10, 3, 40, [
      [0, "#F28C72"],
      [0.6, "#E4684F"],
      [1, "#C9503A"],
    ]);
    c.fill();
    [-1, 1].forEach((s) => {
      c.strokeStyle = "#E4684F";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(s * 10, by - 16);
      c.lineTo(s * 12, by - 31);
      c.stroke();
      ell(c, s * 12, by - 34, 6.5, 6.5, "#FFFFFF");
      ell(c, s * 12 + 1, by - 33, 3, 3, "#2B2A3A");
    });
    c.strokeStyle = "#7A2E22";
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

  A.jelly = (c, x, y, o) => {
    const { t } = npcCommon(o);
    const hover = 52 + Math.sin(t * 1.3) * 6;
    const pulse = 1 + Math.sin(t * 2) * 0.06;
    c.save();
    c.translate(x, y);
    shadow(c, 26 - Math.sin(t * 1.3) * 2, 9, 0.16);
    c.translate(0, -hover);
    c.lineCap = "round";
    c.fillStyle = rad(c, 0, -14, 4, 70, [
      [0, "rgba(250,200,240,.55)"],
      [1, "rgba(250,200,240,0)"],
    ]);
    c.beginPath();
    c.arc(0, -14, 70, 0, TAU);
    c.fill();
    for (let i = 0; i < 6; i++) {
      const bx = -22 + i * 8.8;
      c.strokeStyle = "rgba(214,170,240,.75)";
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(bx, 4);
      for (let j = 1; j <= 8; j++)
        c.lineTo(
          bx + Math.sin(t * 2.2 + i + j * 0.7) * (2 + j * 0.8),
          4 + j * 6,
        );
      c.stroke();
    }
    c.save();
    c.scale(pulse, 1 / pulse);
    c.beginPath();
    c.moveTo(-34, 4);
    c.bezierCurveTo(-36, -46, 36, -46, 34, 4);
    c.closePath();
    c.fillStyle = lin(c, 0, -40, 0, 8, [
      [0, "rgba(250,205,232,.96)"],
      [1, "rgba(200,170,245,.9)"],
    ]);
    c.fill();
    ell(c, -9, -6, 2.8, 3.4, "#4A3560");
    ell(c, 9, -6, 2.8, 3.4, "#4A3560");
    c.strokeStyle = "#4A3560";
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, -2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.restore();
    c.restore();
  };

  A.seahorse = (c, x, y, o) => {
    const { t, f, talk } = npcCommon(o);
    const hover = 8 + Math.sin(t * 1.7) * 3;
    c.save();
    c.translate(x, y);
    shadow(c, 20, 7, 0.18);
    c.translate(0, -hover);
    c.scale(f, 1);
    c.lineCap = "round";
    const pts = [
      [10, -88],
      [5, -76],
      [0, -62],
      [5, -48],
      [8, -34],
      [2, -20],
      [-8, -13],
      [-13, -4],
      [-7, 3],
    ];
    const sw = (i) => Math.sin(t * 2 + i * 0.6) * (i * 0.5);
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k <= 4; k++) {
        const u = k / 5;
        const px = L.lerp(pts[i][0], pts[i + 1][0], u) + sw(i + u);
        const py = L.lerp(pts[i][1], pts[i + 1][1], u);
        const r = 12 - (i + u) * 1.25;
        ell(
          c,
          px,
          py,
          Math.max(3, r),
          Math.max(3, r),
          i < 5 ? "#F2B84B" : "#E9A23B",
        );
      }
    }
    c.save();
    c.translate(12, -88);
    ell(c, 0, 0, 12, 11, "#F2B84B");
    ell(c, 13, 3, 11, 4, "#F2B84B");
    ell(c, 4, -3, 3.6, 3.8, "#FFFFFF");
    ell(c, 5, -3, 1.8, 2, "#2B2A3A");
    c.strokeStyle = "#8A4A22";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(11, 6, 3 + talk, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
    c.restore();
    c.restore();
  };

  A.fish = (c, x, y, o) => {
    const { t, f } = npcCommon(o);
    const hover = 30 + Math.sin(t * 2.4) * 4;
    c.save();
    c.translate(x, y);
    shadow(c, 14, 5, 0.15);
    c.translate(0, -hover);
    c.scale(f, 1);
    const wag = Math.sin(t * 9) * 4;
    c.fillStyle = "#F2893C";
    c.beginPath();
    c.moveTo(-12, 0);
    c.lineTo(-26, -9 + wag);
    c.lineTo(-26, 9 + wag);
    c.closePath();
    c.fill();
    ell(c, 0, 0, 17, 11, "#F6A04D");
    c.fillStyle = "rgba(255,255,255,.8)";
    c.fillRect(-4, -10, 4, 20);
    ell(c, 8, -3, 3.4, 3.6, "#FFFFFF");
    ell(c, 9, -3, 1.8, 2, "#2B2A3A");
    c.restore();
  };

  A.puffer = (c, x, y, o) => {
    const { t, f, talk } = npcCommon(o);
    const hover = 28 + Math.sin(t * 2) * 4;
    const puff = 1 + Math.sin(t * 2.4) * 0.04 + talk * 0.04;
    c.save();
    c.translate(x, y);
    shadow(c, 24, 9, 0.18);
    c.translate(0, -hover);
    c.scale(f * puff, 1 / puff);
    c.fillStyle = "#5BC0BE";
    c.beginPath();
    c.moveTo(-22, 0);
    c.lineTo(-34, -10 + Math.sin(t * 7) * 3);
    c.lineTo(-34, 10 + Math.sin(t * 7) * 3);
    c.closePath();
    c.fill();
    ell(c, 0, 0, 24, 21, "#7AD7D3", "#3A8C8C", 2);
    ell(c, 4, 4, 15, 12, "#E8FAF9");
    ell(c, 10, -4, 4.5, 5, "#FFFFFF");
    ell(c, 11, -4, 2.2, 2.5, "#27394A");
    ell(c, 16, 4, 3.5, 2.5, "rgba(238,138,104,.55)");
    c.restore();
  };

  A.ray = (c, x, y, o) => {
    const { t, f } = npcCommon(o);
    const hover = 26 + Math.sin(t * 1.6) * 4;
    const flap = Math.sin(t * 2.6) * 5;
    c.save();
    c.translate(x, y);
    shadow(c, 34, 11, 0.16);
    c.translate(0, -hover);
    c.scale(f, 1);
    c.strokeStyle = "#4B7C9E";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-24, 2);
    c.quadraticCurveTo(-42, 8 + flap * 0.5, -52, 16);
    c.stroke();
    c.beginPath();
    c.moveTo(28, 0);
    c.quadraticCurveTo(0, -18 - flap, -26, 2);
    c.quadraticCurveTo(0, 18 + flap, 28, 0);
    c.closePath();
    c.fillStyle = "#6CA6CD";
    c.fill();
    ell(c, 10, -3, 3, 3.2, "#27394A");
    c.restore();
  };

  A.crystal = (c, x, y, o) => {
    const s = o.s || 1;
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 22, 8, 0.2);
    const glow = 0.85 + Math.sin(t * 2.5 + (o.seed || 0)) * 0.15;
    c.globalAlpha = glow;
    c.beginPath();
    c.moveTo(-14, 0);
    c.lineTo(-8, -36);
    c.lineTo(0, -48);
    c.lineTo(9, -34);
    c.lineTo(14, 0);
    c.closePath();
    c.fillStyle = lin(c, 0, -48, 0, 0, [
      [0, "#D8FAFF"],
      [0.5, "#6AD4E8"],
      [1, "#2F8FA8"],
    ]);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.lineWidth = 2;
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  };

  A.vortex = (c, x, y, o) => {
    const t = o.t || 0;
    const calm = o.calm || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 52, 18, 0.2);
    for (let i = 0; i < 4; i++) {
      const r = 14 + i * 11;
      c.strokeStyle =
        calm > 0.5
          ? "rgba(242,193,78," + (0.75 - i * 0.14) + ")"
          : "rgba(120,210,235," + (0.8 - i * 0.15) + ")";
      c.lineWidth = 4;
      c.beginPath();
      const ang = t * (calm > 0.5 ? 1.2 : 3.4) * (i % 2 ? -1 : 1) + i;
      c.ellipse(0, -18, r, r * 0.52, ang * 0.15, 0, TAU * 0.78);
      c.stroke();
    }
    c.restore();
  };

  A.house = (c, x, y, o) => {
    const s = o.s || 1;
    const pal =
      o.tint === "powder"
        ? ["#E3EEF6", "#B6CEE0", "#86A6C0"]
        : o.tint === "pearl"
          ? ["#F4F2EC", "#D9DCE1", "#AEB7C2"]
          : ["#FDE8D6", "#F4C3A4", "#DB9C7E"];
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
    c.beginPath();
    c.moveTo(-20, 6);
    c.lineTo(-20, -40);
    c.quadraticCurveTo(0, -68, 20, -40);
    c.lineTo(20, 6);
    c.closePath();
    c.fillStyle = "#2E5C6E";
    c.fill();
    ell(c, -56, -72, 11, 11, "#FFF4D6", pal[2], 4);
    ell(c, 56, -72, 11, 11, "#FFF4D6", pal[2], 4);
    if (o.flag) {
      c.fillStyle = "#EE8A68";
      c.beginPath();
      c.moveTo(0, -172);
      c.lineTo(24, -178);
      c.lineTo(0, -184);
      c.fill();
    }
    c.restore();
  };

  const genCoral = (seed) => {
    const r = L.seeded(seed);
    const out = [];
    const grow = (x0, y0, ang, len, w, depth) => {
      const x1 = x0 + Math.cos(ang) * len;
      const y1 = y0 + Math.sin(ang) * len;
      out.push({ x0, y0, x1, y1, w });
      if (depth <= 0) return;
      const n = 2 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++)
        grow(
          x1,
          y1,
          ang + (r() - 0.5) * 1.3,
          len * (0.68 + r() * 0.12),
          w * 0.72,
          depth - 1,
        );
    };
    for (let i = 0; i < 3; i++)
      grow(
        (i - 1) * 8,
        0,
        -Math.PI / 2 + (i - 1) * 0.35 + (r() - 0.5) * 0.2,
        26 + r() * 12,
        8,
        3,
      );
    return out;
  };
  const CORAL_COL = {
    pink: "#F08A8F",
    orange: "#F4A261",
    purple: "#B58BC9",
    teal: "#6BC5B0",
  };
  A.coral = (c, x, y, o) => {
    if (!o._b) o._b = genCoral(o.seed || 1);
    const s = o.s || 1;
    const col = CORAL_COL[o.hue] || CORAL_COL.pink;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 26, 9, 0.18);
    c.lineCap = "round";
    c.strokeStyle = col;
    const sway = Math.sin((o.t || 0) * 1.1 + (o.seed || 0)) * 1.2;
    o._b.forEach((b) => {
      c.lineWidth = b.w;
      c.beginPath();
      c.moveTo(b.x0, b.y0);
      c.lineTo(b.x1 + sway * (-b.y1 / 60), b.y1);
      c.stroke();
    });
    c.restore();
  };

  A.kelp = (c, x, y, o) => {
    const s = o.s || 1;
    const n = o.n || 3;
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 20 + n * 4, 8, 0.15);
    const r = L.seeded(o.seed || 7);
    for (let i = 0; i < n; i++) {
      const bx = (i - (n - 1) / 2) * 14;
      const h = (o.h || 120) * (0.8 + r() * 0.45);
      const ph = r() * 6;
      const w = 7 + r() * 4;
      const green = i % 2 ? "#3F9E6A" : "#4FB07A";
      c.beginPath();
      const N = 10;
      const left = [];
      const right = [];
      for (let j = 0; j <= N; j++) {
        const u = j / N;
        const sw =
          Math.sin(t * 1.2 + ph + u * 2.8) *
          (3 + 11 * u) *
          (o.sway == null ? 1 : o.sway);
        const px = bx + sw;
        const py = -u * h;
        const ww = w * (1 - u * 0.75);
        left.push([px - ww, py]);
        right.push([px + ww, py]);
      }
      c.moveTo(left[0][0], left[0][1]);
      left.forEach((p) => c.lineTo(p[0], p[1]));
      right.reverse().forEach((p) => c.lineTo(p[0], p[1]));
      c.closePath();
      c.fillStyle = lin(c, 0, 0, 0, -h, [
        [0, "#2F7F57"],
        [1, green],
      ]);
      c.fill();
    }
    c.restore();
  };

  A.rock = (c, x, y, o) => {
    const s = o.s || 1;
    const r = L.seeded(o.seed || 3);
    if (!o._p) {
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
    o._p.forEach((p, i) =>
      i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]),
    );
    c.closePath();
    c.fillStyle = lin(c, -20, -44, 24, 6, [
      [0, o.warm ? "#C9B59E" : "#B7C4D0"],
      [1, o.warm ? "#8F7A66" : "#6F8294"],
    ]);
    c.fill();
    if (o.moss) ell(c, 10, -34, 13, 5, "#7CB77B");
    c.restore();
  };

  A.anemone = (c, x, y, o) => {
    const t = o.t || 0;
    const col =
      o.hue === "teal" ? ["#6BC5B0", "#C8F3E6"] : ["#F08AA8", "#FFD1E0"];
    c.save();
    c.translate(x, y);
    shadow(c, 22, 8, 0.18);
    ell(c, 0, -5, 15, 9, "#B58B7A");
    c.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const bx = (i - 5) * 3.2;
      const lean = (i - 5) * 3;
      const sw = Math.sin(t * 1.8 + i) * 4;
      c.strokeStyle = col[0];
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(bx, -8);
      c.quadraticCurveTo(
        bx + lean * 0.6 + sw * 0.5,
        -22,
        bx + lean + sw,
        -34,
      );
      c.stroke();
      ell(c, bx + lean + sw, -34, 2.6, 2.6, col[1]);
    }
    c.restore();
  };

  A.vent = (c, x, y, o) => {
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 26, 9, 0.18);
    ell(c, 0, -8, 20, 12, "#9BB0C2");
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.35 + i / 5) % 1;
      c.globalAlpha = Math.min(1, (1 - p) * 1.6);
      ell(
        c,
        Math.sin(p * 9 + i * 2) * 8 * p,
        -16 - p * 85,
        3 + (1 - p) * 2,
        3 + (1 - p) * 2,
        "rgba(255,255,255,.45)",
        "rgba(255,255,255,.9)",
        1.2,
      );
    }
    c.globalAlpha = 1;
    c.restore();
  };

  A.workshop = (c, x, y, o) => {
    const t = o.t || 0;
    c.save();
    c.translate(x, y);
    shadow(c, 84, 26, 0.2);
    [-50, 50].forEach((sx) => {
      c.fillStyle = "#9D8B76";
      c.beginPath();
      c.roundRect(sx - 14, -44, 28, 46, 6);
      c.fill();
    });
    c.fillStyle = "#D8C7B0";
    c.beginPath();
    c.roundRect(-84, -62, 168, 22, 8);
    c.fill();
    c.save();
    c.translate(0, -62);
    c.beginPath();
    c.moveTo(-34, 0);
    c.bezierCurveTo(-42, -34, -18, -54, 6, -50);
    c.bezierCurveTo(34, -46, 42, -20, 34, 0);
    c.closePath();
    c.fillStyle = lin(c, -34, -50, 34, 0, [
      [0, "#FBE3D0"],
      [1, "#E3A98A"],
    ]);
    c.fill();
    ell(c, 0, -46, 22, 6, "#7FD6C9", "#B8EDE4", 2);
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.6 + i / 3) % 1;
      c.globalAlpha = 1 - p;
      ell(
        c,
        -8 + i * 8,
        -50 - p * 26,
        3.5,
        3.5,
        "rgba(255,255,255,.5)",
        "#fff",
        1,
      );
    }
    c.globalAlpha = 1;
    c.restore();
    c.restore();
  };

  A.sign = (c, x, y, o) => {
    c.save();
    c.translate(x, y);
    shadow(c, 22, 8, 0.18);
    c.fillStyle = "#9C7B5A";
    c.beginPath();
    c.roundRect(-4, -78, 8, 80, 3);
    c.fill();
    c.fillStyle = "#C9A67C";
    c.strokeStyle = "#8A6A48";
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-56, -100, 112, 34, 8);
    c.fill();
    c.stroke();
    c.fillStyle = "#4A3322";
    c.font = "700 13px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText(o.text || "Foresta", 0, -78);
    c.restore();
  };

  A.arch = (c, x, y) => {
    c.save();
    c.translate(x, y);
    shadow(c, 70, 20, 0.12);
    [-52, 52].forEach((sx) => {
      c.fillStyle = "#E8B596";
      c.beginPath();
      c.roundRect(sx - 12, -96, 24, 98, 10);
      c.fill();
    });
    c.strokeStyle = "#E8B596";
    c.lineWidth = 16;
    c.beginPath();
    c.arc(0, -96, 52, Math.PI, TAU);
    c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ell(
        c,
        Math.cos(a) * 52,
        -96 + Math.sin(a) * 52,
        6,
        6,
        i % 2 ? "#F4A4B0" : "#FFFFFF",
      );
    }
    c.restore();
  };

  A.gate = (c, x, y, o) => {
    const t = o.t || 0;
    const open = o.open || 0;
    const w = o.w || 4.2;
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
        [0, "#2F7F57"],
        [1, "#58B882"],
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
    c.restore();
  };

  A.plate = (c, x, y, o) => {
    const p = o.pressed ? 1 : 0;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.55);
    ell(c, 0, 4, 40, 34, "rgba(18,58,78,.18)");
    ell(c, 0, 0, 38, 32, "#B8C3CD", "#7F8E9C", 3);
    ell(c, 0, p * 2, 27, 22, p ? "#8FC9BE" : "#8E9CAA", "#6B7B89", 3);
    c.restore();
  };

  A.fanRock = (c, x, y) => {
    c.save();
    c.translate(x, y);
    shadow(c, 46, 14, 0.2);
    c.beginPath();
    c.moveTo(0, -4);
    c.arc(0, -4, 56, Math.PI * 1.08, Math.PI * 1.92);
    c.closePath();
    c.fillStyle = lin(c, -50, -60, 50, 0, [
      [0, "#E3D2C6"],
      [1, "#A88F88"],
    ]);
    c.fill();
    c.restore();
  };

  A.thicket = (c, x, y, o) => {
    const t = o.t || 0;
    A.kelp(c, x, y, { t, n: 5, h: 70, seed: 21, s: 1.1, sway: 0.5 });
    c.save();
    c.translate(x, y - 40);
    if (o.shy) {
      ell(c, -7, 0, 4, 5, "#FFFFFF");
      ell(c, 7, 0, 4, 5, "#FFFFFF");
      ell(c, -6, 1, 2, 2.4, "#2B2A3A");
      ell(c, 8, 1, 2, 2.4, "#2B2A3A");
    }
    c.restore();
  };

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
        [0, "#C9B59E"],
        [1, "#85705C"],
      ]);
      c.fill();
      c.restore();
    }
    c.restore();
  };

  A.pebbles = (c, x, y) => {
    c.save();
    c.translate(x, y);
    [
      [-12, 0, 8],
      [2, 3, 10],
      [14, -1, 7],
    ].forEach((p) =>
      ell(c, p[0], p[1], p[2], p[2] * 0.6, "#C4CDD6", "#9AA7B4", 1.4),
    );
    c.restore();
  };

  A.item = (c, id, x, y, s) => {
    s = s || 1;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineCap = "round";
    c.lineJoin = "round";
    switch (id) {
      case "alga":
        [
          [-9, "#3F9E6A"],
          [0, "#58B882"],
          [9, "#2F8A5C"],
        ].forEach((b, i) => {
          c.strokeStyle = b[1];
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(b[0], 16);
          c.bezierCurveTo(
            b[0] - 9,
            4,
            b[0] + 9,
            -6,
            b[0] + (i - 1) * 4,
            -17,
          );
          c.stroke();
        });
        break;
      case "spugna":
        c.beginPath();
        c.roundRect(-16, -12, 32, 26, 11);
        c.fillStyle = lin(c, -16, -12, 16, 14, [
          [0, "#FFE27A"],
          [1, "#E8B93E"],
        ]);
        c.fill();
        [
          [-7, -3, 3.2],
          [6, -5, 2.6],
          [1, 5, 3.4],
        ].forEach((p) => ell(c, p[0], p[1], p[2], p[2], "#C99A2A"));
        break;
      case "sabbia":
        c.beginPath();
        c.moveTo(-18, 14);
        c.quadraticCurveTo(-4, -16, 0, -14);
        c.quadraticCurveTo(6, -14, 18, 14);
        c.closePath();
        c.fillStyle = lin(c, 0, -14, 0, 14, [
          [0, "#F5E3BC"],
          [1, "#E2C48C"],
        ]);
        c.fill();
        break;
      case "conchiglia":
        c.beginPath();
        c.moveTo(0, 15);
        c.arc(0, 15, 27, Math.PI * 1.15, Math.PI * 1.85);
        c.closePath();
        c.fillStyle = lin(c, -20, -12, 20, 14, [
          [0, "#FFD3DC"],
          [1, "#F0929F"],
        ]);
        c.fill();
        break;
      case "stella":
        A.starShape(c, 0, 1, 19, 8.5, "#F4A03C");
        break;
      case "perla":
        c.beginPath();
        c.arc(0, 1, 12, 0, TAU);
        c.fillStyle = rad(c, -4, -4, 1, 14, [
          [0, "#FFFFFF"],
          [0.6, "#F0EAF6"],
          [1, "#C9BFDC"],
        ]);
        c.fill();
        ell(c, -4, -4, 3.4, 2.2, "rgba(255,255,255,.95)");
        break;
      case "cristallo":
        c.beginPath();
        c.moveTo(0, -18);
        c.lineTo(13, -4);
        c.lineTo(8, 16);
        c.lineTo(-8, 16);
        c.lineTo(-13, -4);
        c.closePath();
        c.fillStyle = lin(c, 0, -18, 0, 16, [
          [0, "#E0FBFF"],
          [0.5, "#6AD4E8"],
          [1, "#2F8FA8"],
        ]);
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 1.6;
        c.stroke();
        break;
      case "frizzante":
      case "profumata":
      case "luminosa": {
        const liquid =
          id === "frizzante"
            ? ["#9EE6DB", "#58C2B4"]
            : id === "profumata"
              ? ["#FFC3DD", "#E88DB8"]
              : ["#FFF0A6", "#F2C14E"];
        c.beginPath();
        c.moveTo(-5, -17);
        c.lineTo(5, -17);
        c.lineTo(5, -8);
        c.bezierCurveTo(20, -2, 18, 16, 0, 16);
        c.bezierCurveTo(-18, 16, -20, -2, -5, -8);
        c.closePath();
        c.fillStyle = "rgba(235,248,252,.9)";
        c.fill();
        c.strokeStyle = "#9AB6C6";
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
        ell(c, 0, -19, 6, 3, "#C9A67C");
        break;
      }
      case "stone":
        A.stone(c, 0, 0, 1.1, true);
        break;
      case "star":
        A.starShape(c, 0, 1, 24, 11, "#F2C14E");
        c.strokeStyle = "#D99A1E";
        c.lineWidth = 2;
        c.stroke();
        break;
      default:
        ell(c, 0, 0, 10, 10, "#ccc");
    }
    c.restore();
  };

  A.storyIcon = (c, name, x, y, s) => {
    s = s || 1;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineCap = "round";
    switch (name) {
      case "bubble":
        ell(c, -6, 4, 9, 9, "rgba(255,255,255,.5)", "#5E93B0", 2);
        ell(c, 10, -8, 5, 5, "rgba(255,255,255,.5)", "#5E93B0", 2);
        A.fishMini(c, -16, 12);
        break;
      case "current":
        c.strokeStyle = "#5E93B0";
        c.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(-22, -10 + i * 10);
          c.bezierCurveTo(
            -10,
            -18 + i * 10,
            4,
            -2 + i * 10,
            22,
            -10 + i * 10,
          );
          c.stroke();
        }
        break;
      case "kelp":
        A.kelp(c, 8, 18, { t: 0, n: 2, h: 40, seed: 5, sway: 0 });
        A.fishMini(c, -8, -6);
        break;
      case "hide":
        A.kelp(c, 0, 18, { t: 0, n: 3, h: 38, seed: 9, sway: 0 });
        ell(c, -6, -2, 3.4, 4, "#FFFFFF");
        ell(c, 6, -2, 3.4, 4, "#FFFFFF");
        break;
      case "wait":
        A.fishMini(c, 0, 6);
        c.fillStyle = "#5E93B0";
        c.font = "700 20px system-ui, sans-serif";
        c.textAlign = "center";
        c.fillText("?", 4, -10);
        break;
      case "alga":
        A.item(c, "alga", 0, 0, 0.9);
        break;
      default:
        break;
    }
    c.restore();
  };
  A.fishMini = (c, x, y) => {
    c.save();
    c.translate(x, y);
    c.fillStyle = "#F2893C";
    c.beginPath();
    c.moveTo(-8, 0);
    c.lineTo(-16, -6);
    c.lineTo(-16, 6);
    c.closePath();
    c.fill();
    ell(c, 0, 0, 11, 7, "#F6A04D");
    ell(c, 5, -2, 2, 2.2, "#2B2A3A");
    c.restore();
  };

  const cache = {};
  const make = (key, w, h, fn) => {
    if (cache[key]) return cache[key];
    const cv = document.createElement("canvas");
    const k = 2;
    cv.width = w * k;
    cv.height = h * k;
    const c = cv.getContext("2d");
    c.scale(k, k);
    fn(c);
    cache[key] = cv.toDataURL("image/png");
    return cache[key];
  };
  L.Icons = {
    item: (id, size) =>
      make(
        "item:" + id + ":" + (size || 56),
        size || 56,
        size || 56,
        (c) =>
          A.item(
            c,
            id,
            (size || 56) / 2,
            (size || 56) / 2,
            (size || 56) / 44,
          ),
      ),
    story: (name) =>
      make("story:" + name, 72, 60, (c) =>
        A.storyIcon(c, name, 36, 30, 1),
      ),
    place: (kind) =>
      make("place:" + kind, 84, 84, (c) => {
        if (kind === "community")
          A.house(c, 42, 74, { tint: "peach", s: 0.45 });
        else if (kind === "forest")
          A.kelp(c, 42, 76, { n: 3, h: 62, seed: 12, s: 0.9, sway: 0 });
        else A.crystal(c, 42, 74, { s: 1.2, seed: 4 });
      }),
    portrait: (who) =>
      make("portrait:" + who, 84, 84, (c) => {
        c.fillStyle = "rgba(175,200,221,.35)";
        c.beginPath();
        c.arc(42, 42, 42, 0, TAU);
        c.fill();
        const o = { t: 0.3, face: 1 };
        if (who === "tarta") A.turtle(c, 38, 80, o);
        else if (who === "pino") A.crab(c, 42, 80, o);
        else if (who === "lilla") A.jelly(c, 42, 98, o);
        else if (who === "rio") A.seahorse(c, 38, 82, o);
        else if (who === "fiocco") A.fish(c, 46, 72, o);
        else if (who === "bolla") A.puffer(c, 42, 72, o);
        else if (who === "onda") A.ray(c, 42, 70, o);
        else if (who === "lypo")
          A.octopus(c, 42, 84, {
            t: 0.2,
            face: 1,
            stars: 2,
            scale: 1.05,
          });
        else A.item(c, "star", 42, 42, 1.3);
      }),
  };
})();

/* 30-audio.js */
(function () {
  "use strict";
  const L = window.L;
  const A = (L.Audio = {});
  let ctx = null;
  let master, musicG, sfxG;
  let mode = null;
  let nextTime = 0;
  let step = 0;
  let timer = null;
  const A4 = 432;
  const hz = (semi) => A4 * Math.pow(2, semi / 12);
  const PENTA = [-12, -9, -7, -5, -2, 0, 3, 5, 7, 10];
  const CHORDS = [
    [-24, -12, -9, -5, 0],
    [-28, -16, -12, -9, -5],
    [-24, -12, -8, -5, 0],
    [-26, -14, -10, -7, -2],
  ];
  A.supported =
    typeof speechSynthesis !== "undefined" &&
    typeof SpeechSynthesisUtterance !== "undefined";
  const S = () =>
    (L.Game && L.Game.settings) || {
      music: 0.6,
      voice: 1,
      sfx: 0.8,
      speed: 1,
      autoRead: true,
    };

  A.init = () => {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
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
    musicG.gain.value = 0.35 * S().music;
    sfxG.gain.value = 0.9 * S().sfx;
  };

  const tone = (freq, t0, dur, vol, type, dest, attack) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    const at = attack || 0.02;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest || sfxG);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  };

  const bpmOf = () => (mode === "explore" ? 74 : 60);
  const schedule = () => {
    if (!ctx || !mode) return;
    const beat = 60 / bpmOf();
    if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.6) {
      const bar = Math.floor(step / 4) % 4;
      const inBar = step % 4;
      if (inBar === 0) {
        CHORDS[bar].forEach((n, i) =>
          tone(
            hz(n),
            nextTime + i * 0.03,
            beat * 4.4,
            0.1 - i * 0.008,
            "sine",
            musicG,
            0.7,
          ),
        );
      }
      const p = L.hash(step, mode === "explore" ? 3 : 5);
      const rest = mode === "explore" ? 0.35 : 0.55;
      if (p > rest) {
        const note = PENTA[Math.floor(L.hash(step, 9) * PENTA.length)];
        tone(
          hz(note + 12),
          nextTime,
          beat * 1.6,
          0.07,
          "triangle",
          musicG,
          0.015,
        );
      }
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
    timer = setInterval(schedule, 200);
  };

  const SFX = {
    click: (t) => tone(hz(7), t, 0.12, 0.25, "sine"),
    collect: (t) => {
      tone(hz(7), t, 0.18, 0.3, "triangle");
      tone(hz(12), t + 0.08, 0.25, 0.3, "triangle");
    },
    success: (t) =>
      [0, 4, 7, 12].forEach((n, i) =>
        tone(hz(n), t + i * 0.1, 0.4, 0.28, "triangle"),
      ),
    soft: (t) => {
      tone(hz(-2), t, 0.25, 0.18, "sine");
      tone(hz(-5), t + 0.12, 0.3, 0.14, "sine");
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
      const buf = ctx.createBuffer(
        1,
        ctx.sampleRate * 0.6,
        ctx.sampleRate,
      );
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++)
        d[i] =
          (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(400, t);
      f.frequency.linearRampToValueAtTime(1800, t + 0.4);
      const g = ctx.createGain();
      g.gain.value = 0.25;
      s.connect(f);
      f.connect(g);
      g.connect(sfxG);
      s.start(t);
    },
    star: (t) =>
      [0, 4, 7, 12, 16, 19].forEach((n, i) =>
        tone(hz(n + 12), t + i * 0.12, 0.6, 0.22, "sine"),
      ),
  };
  A.sfx = (name) => {
    if (!ctx || !SFX[name]) return;
    try {
      SFX[name](ctx.currentTime + 0.01);
    } catch (e) {
      /* niente */
    }
  };

  let voices = [];
  const loadVoices = () => {
    if (!A.supported) return;
    voices = speechSynthesis
      .getVoices()
      .filter((v) => /^it/i.test(v.lang));
  };
  if (A.supported) {
    loadVoices();
    try {
      speechSynthesis.addEventListener("voiceschanged", loadVoices);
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
  A.speak = (text, who, opts) => {
    opts = opts || {};
    if (!A.supported || S().voice <= 0) {
      if (opts.onend) setTimeout(opts.onend, 0);
      return false;
    }
    A.stopVoice();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "it-IT";
    if (voices[0]) u.voice = voices[0];
    u.rate = L.clamp((S().speed || 1) * (opts.rate || 1), 0.5, 2);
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
    try {
      speechSynthesis.speak(u);
    } catch (e) {
      end();
      return false;
    }
    return true;
  };
})();

/* 40-game.js */
(function () {
  "use strict";
  const L = window.L;
  const SAVE_KEY = "lumera_save_v2";
  const SET_KEY = "lumera_settings_v2";

  const DEFAULT_SETTINGS = {
    music: 0.6,
    voice: 1,
    sfx: 0.8,
    speed: 0.95,
    subtitles: true,
    autoRead: true,
    font: "lexend",
    size: "normal",
    guide: true,
  };

  const G = (L.Game = {
    settings: Object.assign(
      {},
      DEFAULT_SETTINGS,
      L.store.get(SET_KEY) || {},
    ),
    state: null,
    areaId: "community",
  });

  G.saveSettings = () => L.store.set(SET_KEY, G.settings);
  G.applySettings = () => {
    const s = G.settings;
    document.body.dataset.font = s.font;
    document.body.dataset.size = s.size;
    document.body.classList.toggle("nosubs", !s.subtitles);
    if (L.Audio) L.Audio.applySettings();
  };
  G.setSetting = (k, v) => {
    G.settings[k] = v;
    G.saveSettings();
    G.applySettings();
  };

  const blank = (age, diff) => ({
    v: 2,
    age,
    diff,
    area: "community",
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
    tracked: "main",
  });
  G.hasSave = () => !!L.store.get(SAVE_KEY);
  G.newGame = (age, diff) => {
    G.state = blank(age, diff);
    G.areaId = "community";
    if (L.AGES[age] && L.AGES[age].bigText) G.setSetting("size", "large");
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

  G.level = () => (G.state && G.state.diff) || "esploratore";
  G.profile = () => L.PROFILES[G.level()];
  G.setLevel = (lv) => {
    G.state.diff = lv;
    G.save();
    L.emit("level", lv);
    L.Quests.refresh();
  };
  G.variant = (rid) => L.RECIPES[rid].variants[G.level()];

  G.flag = (n) => !!(G.state && G.state.flags[n]);
  G.setFlag = (n, v) => {
    if (v === undefined) v = true;
    if (G.state.flags[n] === v) return;
    G.state.flags[n] = v;
    L.emit("flag", n);
    L.Quests.refresh();
    G.save();
  };
  G.count = (id) => (G.state && G.state.inv[id]) || 0;
  G.has = (id, n) => G.count(id) >= (n || 1);
  G.add = (id, n) => {
    G.state.inv[id] = G.count(id) + (n || 1);
    L.emit("inv", id);
    L.Quests.refresh();
    G.save();
  };
  G.remove = (id, n) => {
    G.state.inv[id] = Math.max(0, G.count(id) - (n || 1));
    L.emit("inv", id);
    G.save();
  };
  G.ingredientsReady = (rid) => {
    const reqs = G.variant(rid).ingredients;
    return Object.keys(reqs).every((id) => G.has(id, reqs[id]));
  };
  G.learnRecipe = (id) => {
    if (G.state.recipes[id]) return;
    G.state.recipes[id] = true;
    L.emit("recipe", id);
    G.save();
  };
  G.changeArea = (id, x, y) => {
    L.UI.fade(() => {
      G.areaId = id;
      L.World.enter(id, x, y);
      G.save();
    });
  };

  const Q = (L.Quests = {});
  Q.get = (id) => L.QUESTS.find((q) => q.id === id);
  Q.stepIndex = (q) => {
    const i = q.steps.findIndex((s) => !G.flag(s.id));
    return i < 0 ? q.steps.length : i;
  };
  Q.done = (q) => Q.stepIndex(q) >= q.steps.length;
  Q.currentStep = (q) => q.steps[Q.stepIndex(q)] || null;
  Q.started = (q) =>
    q.main ||
    G.flag(q.steps[0].id) ||
    (q.id === "bolla" && (G.flag("talked_rio") || G.flag("main_done")));
  Q.tracked = () => {
    let q = Q.get(G.state.tracked || "main");
    if (!q || Q.done(q) || !Q.started(q))
      q = L.QUESTS.find((x) => Q.started(x) && !Q.done(x));
    return q || null;
  };
  Q.track = (id) => {
    G.state.tracked = id;
    G.save();
    L.emit("quest");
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
            L.emit("flag", s.id);
          }
        }),
      );
    }
    refreshing = false;
    L.emit("quest");
  };

  L.Rewards = {
    star(title, extra) {
      const st = G.state;
      st.stars++;
      const acc = L.ACCESSORIES[st.stars - 1];
      if (acc && !st.accessories.includes(acc.id))
        st.accessories.push(acc.id);
      G.save();
      L.emit("star", st.stars);
      L.Audio.sfx("star");
      L.UI.starCard({
        title,
        extra,
        stars: st.stars,
        accessory: acc,
        final: st.stars >= 4,
      });
    },
  };
})();

/* 50-world.js */
(function () {
  "use strict";
  const L = window.L;
  const Art = L.Art;
  const G = () => L.Game;
  const W = (L.World = {
    ready: false,
    objs: [],
    cam: { x: 0, y: 0, zoom: 1 },
    marker: null,
    cur: null,
    near: null,
  });

  const say = L.say;
  const note = (text, who) => L.UI.dialogue([say(who || "narr", text)]);
  const PR = 0.22;

  const AREAS = {
    community: {
      id: "community",
      name: "Lumera",
      music: "explore",
      sand: ["#EFD9B8", "#E8CFAA"],
      grounds: [
        { r: [0, 0, 20, 14] },
        { r: [20, 6, 23, 8], bridge: true },
      ],
      exits: [
        {
          test: (p) => p.x >= 22.4,
          to: "forest",
          x: 1.6,
          y: 7,
          label: "la Foresta delle Alghe",
        },
      ],
      exitMarker: { x: 22.2, y: 7 },
    },
    forest: {
      id: "forest",
      name: "Foresta delle Alghe",
      music: "explore",
      sand: ["#CFDDC0", "#C3D3B4"],
      grounds: [
        { r: [0, 6, 3, 8], bridge: true },
        { r: [3, 1, 10, 15] },
        { r: [10, 6, 13, 10] },
        { r: [13, 0, 20, 16] },
        { r: [20, 7, 22, 9] },
        { r: [22, 5, 26, 11] },
        { r: [26, 7, 29, 9], bridge: true },
      ],
      exits: [
        {
          test: (p) => p.x <= 0.6,
          to: "community",
          x: 21.5,
          y: 7,
          label: "Lumera",
        },
        {
          test: (p) => p.x >= 28.4,
          to: "grotto",
          x: 1.6,
          y: 7,
          label: "la Grotta dei Cristalli",
        },
      ],
      exitMarker: { x: 0.8, y: 7 },
      grottoMarker: { x: 28.2, y: 8 },
    },
    grotto: {
      id: "grotto",
      name: "Grotta dei Cristalli",
      music: "explore",
      sand: ["#C8E2EC", "#B8D7E4"],
      grounds: [
        { r: [0, 6, 3, 8], bridge: true },
        { r: [3, 2, 16, 13] },
      ],
      exits: [
        {
          test: (p) => p.x <= 0.6,
          to: "forest",
          x: 27.4,
          y: 8,
          label: "la Foresta delle Alghe",
        },
      ],
      exitMarker: { x: 0.8, y: 7 },
    },
  };
  W.AREAS = AREAS;
  const AREA_OF = {
    tarta: "community",
    lilla: "community",
    pino: "community",
    officina: "community",
    exit_forest: "community",
    boulder: "forest",
    rio_forest: "forest",
    perla: "forest",
    thicket: "forest",
    exit_grotto: "forest",
    bolla: "grotto",
    onda: "grotto",
    vortex: "grotto",
  };

  const inRect = (r, x, y) =>
    x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
  W.onGround = (x, y) =>
    AREAS[W.cur].grounds.some((g) => inRect(g.r, x, y));
  const canStand = (x, y) =>
    W.onGround(x - 0.2, y - 0.2) &&
    W.onGround(x + 0.2, y - 0.2) &&
    W.onGround(x - 0.2, y + 0.2) &&
    W.onGround(x + 0.2, y + 0.2);

  const sparkle = (c, t, seed) => {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.8 + i / 3 + seed) % 1;
      c.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      Art.starShape(
        c,
        Math.sin(seed * 9 + i * 2.1) * 16,
        -10 - p * 28,
        3.4,
        1.4,
        "#FFFFFF",
      );
    }
    c.globalAlpha = 1;
  };

  const add = (o) => {
    o.sort = o.sort == null ? o.x + o.y : o.sort;
    W.objs.push(o);
    return o;
  };
  const deco = (kind, x, y, extra) => {
    const o = Object.assign(
      { id: kind + x + "_" + y, kind, x, y, r: 0 },
      extra,
    );
    o.draw = (c, sx, sy, t) => {
      o.t = t;
      Art[kind](c, sx, sy, o);
    };
    return add(o);
  };

  const npc = (id, kind, x, y, label, talkFn, range) =>
    add({
      id,
      kind,
      x,
      y,
      r: 0.55,
      face: 1,
      talking: 0,
      bubble: null,
      draw(c, sx, sy, t) {
        Art[kind](c, sx, sy, {
          t,
          face: this.face,
          talking: this.talking,
        });
        const btxt =
          typeof this.bubble === "function" ? this.bubble() : this.bubble;
        if (btxt) {
          const bob = Math.sin(t * 3) * 2.5;
          Art.speechBubble(c, sx, sy - 114 + bob, btxt);
        }
      },
      act: {
        label,
        range: range || 2.4,
        fn: () => L.UI.talk(talkFn(), this_(id)),
      },
    });
  const this_ = (id) => W.find(id);

  const pickup = (id, item, x, y) => {
    if (G().state.picked[id]) return;
    add({
      id,
      kind: "pickup",
      item,
      x,
      y,
      r: 0,
      draw(c, sx, sy, t) {
        const bob = Math.sin(t * 2.4 + x * 3) * 3;
        Art.ell(c, sx, sy, 20, 8, "rgba(255,255,255,.28)");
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
        label: "Raccogli",
        range: 1.5,
        fn: () => W.collect(W.find(id)),
      },
    });
  };

  const build = (id) => {
    W.objs = [];
    const s = G().state;
    const f = (n) => G().flag(n);
    if (id === "community") {
      add({
        id: "plaza",
        kind: "floor",
        x: 9.5,
        y: 7,
        r: 0,
        sort: -10,
        draw: () => {},
      });
      add({
        id: "home",
        kind: "house",
        x: 3,
        y: 3,
        r: 1.5,
        draw: (c, sx, sy) =>
          Art.house(c, sx, sy, { tint: "powder", s: 0.95, flag: true }),
      });
      add({
        id: "tarta_house",
        kind: "house",
        x: 9,
        y: 2,
        r: 2.0,
        draw: (c, sx, sy) =>
          Art.house(c, sx, sy, { tint: "peach", s: 1.25 }),
      });
      add({
        id: "pino_house",
        kind: "house",
        x: 17.2,
        y: 11.5,
        r: 1.4,
        draw: (c, sx, sy) =>
          Art.house(c, sx, sy, { tint: "pearl", s: 0.9 }),
      });
      add({
        id: "officina",
        kind: "workshop",
        x: 15,
        y: 3.6,
        r: 1.6,
        draw(c, sx, sy, t) {
          Art.workshop(c, sx, sy, { t });
        },
        act: {
          label: "Prepara",
          range: 2.8,
          fn: () => L.Workshop.open(),
        },
      });
      npc(
        "tarta",
        "turtle",
        9.6,
        4.7,
        "Parla",
        () => L.Talk.tarta(),
        2.8,
      );
      npc(
        "lilla",
        "jelly",
        4.2,
        10.6,
        "Parla",
        () => L.Talk.lilla(),
        2.4,
      );
      npc("pino", "crab", 14.5, 10, "Parla", () => L.Talk.pino(), 2.6);
      if (f("rio_home")) {
        npc(
          "rio_home",
          "seahorse",
          11.8,
          5.8,
          "Parla",
          () => L.Talk.rioHome(),
          2.2,
        );
      }
      if (f("fiocco_found")) {
        npc(
          "fiocco_home",
          "fish",
          13.2,
          11.0,
          "Parla",
          () => ({
            lines: [say("fiocco", "Sono al sicuro, adesso. Grazie Lypo!")],
          }),
          2.2,
        );
      }
      add({
        id: "sign",
        kind: "sign",
        x: 18.3,
        y: 7.9,
        r: 0.4,
        draw: (c, sx, sy) => Art.sign(c, sx, sy, { text: "Foresta" }),
        act: {
          label: "Leggi",
          range: 1.9,
          fn: () =>
            note(
              "Il cartello dice: “Foresta delle Alghe”. Oltre il ponte puoi anche raggiungere la Grotta dei Cristalli.",
            ),
        },
      });
      add({
        id: "exit_forest",
        kind: "arch",
        x: 21.2,
        y: 7,
        r: 0,
        draw: (c, sx, sy, t) => Art.arch(c, sx, sy, { t }),
      });
      [
        [1.2, 1.4, "pink", 1.1],
        [19, 1.0, "orange", 1],
        [1.4, 12.6, "purple", 1.2],
        [18.8, 12.8, "teal", 1.1],
      ].forEach((p, i) =>
        deco("coral", p[0], p[1], {
          hue: p[2],
          s: p[3],
          seed: 11 + i * 7,
          r: 0.4,
        }),
      );
      [
        [1, 5.0, 3],
        [0.9, 9.0, 2],
        [19.2, 9.6, 3],
        [12.5, 13.2, 2],
      ].forEach((p, i) =>
        deco("kelp", p[0], p[1], {
          n: p[2],
          seed: 31 + i,
          h: 110,
          r: 0.35,
        }),
      );
      [
        [7, 12.3, "teal"],
        [12.2, 12.6, "pink"],
        [16.8, 8.8, "pink"],
      ].forEach((p) =>
        deco("anemone", p[0], p[1], { hue: p[2], r: 0.3 }),
      );
      [
        [12.6, 8.6],
        [6.6, 4.2],
      ].forEach((p) => deco("vent", p[0], p[1], { r: 0.4 }));
      [
        [8, 9.5],
        [11, 7.5],
        [13.6, 5.9],
      ].forEach((p) => deco("pebbles", p[0], p[1], {}));
    } else if (id === "forest") {
      add({
        id: "exit_home",
        kind: "marker",
        x: 0.9,
        y: 7,
        r: 0,
        draw: () => {},
      });
      add({
        id: "exit_grotto",
        kind: "arch",
        x: 27.6,
        y: 8,
        r: 0,
        draw: (c, sx, sy, t) => Art.arch(c, sx, sy, { t }),
      });
      const gate = add({
        id: "gate",
        kind: "gate",
        x: 11,
        y: 8,
        r: 0,
        rect: [10.7, 6, 11.4, 10],
        open: f("gate_open") ? 1 : 0,
        blockActive: () => !G().flag("gate_open"),
        draw(c, sx, sy, t) {
          Art.gate(c, sx, sy, { t, open: this.open, w: 4 });
        },
        act: {
          label: "Osserva",
          range: 2.4,
          enabled: () => !G().flag("gate_open"),
          fn: () =>
            note(
              "Un cancello di alghe chiude il passaggio. Accanto c’è una pedana di pietra: prova a metterci sopra il sasso!",
            ),
        },
      });
      gate.sort = 11 + 8;
      add({
        id: "plate",
        kind: "plate",
        x: 6,
        y: 3,
        r: 0,
        sort: 6 + 3 - 5,
        draw(c, sx, sy) {
          Art.plate(c, sx, sy, { pressed: G().flag("gate_open") });
        },
        act: {
          label: "Osserva",
          range: 1.7,
          enabled: () => !G().flag("gate_open"),
          fn: () =>
            note(
              "Una pedana di pietra. Appoggia qui il sasso liscio per aprire il cancello.",
            ),
        },
      });
      if (!s.carry && !f("gate_open")) {
        add({
          id: "stone",
          kind: "stone",
          x: s.stone.x,
          y: s.stone.y,
          r: 0,
          draw(c, sx, sy) {
            Art.stone(c, sx, sy, 1, false);
          },
          act: {
            label: "Prendi",
            range: 1.7,
            enabled: () => !G().flag("gate_open"),
            fn: () => W.grabStone(),
          },
        });
      }
      [
        ["a1", "alga", 4.5, 5],
        ["a2", "alga", 8.2, 4.2],
        ["a3", "alga", 7.5, 9.5],
        ["a4", "alga", 15, 6],
        ["p1", "spugna", 4.2, 9.6],
        ["p2", "spugna", 8.5, 13],
        ["p3", "spugna", 17.2, 2.6],
        ["s1", "sabbia", 6.5, 6.5],
        ["s2", "sabbia", 9, 2.5],
        ["c1", "conchiglia", 4, 2.5],
        ["c2", "conchiglia", 8.8, 8],
        ["t1", "stella", 6.4, 14.3],
        ["t2", "stella", 18.5, 5],
      ].forEach((p) => pickup(p[0], p[1], p[2], p[3]));
      add({
        id: "fanrock",
        kind: "fanRock",
        x: 15,
        y: 12.4,
        r: 0.9,
        draw: (c, sx, sy) => Art.fanRock(c, sx, sy, {}),
        act: {
          label: "Osserva",
          range: 2.4,
          enabled: () =>
            !(G().flag("puzzle_message") && !G().state.picked.perla),
          fn: () =>
            note(
              "Uno scoglio a forma di ventaglio. Se leggi il messaggio di Lilla saprai cosa cercare qui.",
            ),
        },
      });
      if (f("puzzle_message") && !s.picked.perla)
        pickup("perla", "perla", 15.4, 13.6);
      if (!f("fiocco_found")) {
        add({
          id: "thicket",
          kind: "thicket",
          x: 15,
          y: 3,
          r: 0.8,
          draw(c, sx, sy, t) {
            Art.thicket(c, sx, sy, { t, shy: G().flag("puzzle_story") });
          },
          act: { label: "Usa", range: 2.4, fn: () => W.useThicket() },
        });
      }
      if (!f("boulder_cleared")) {
        add({
          id: "boulder",
          kind: "boulder",
          x: 21,
          y: 8,
          r: 1.35,
          lift: 0,
          lifting: false,
          blockActive: () => !G().flag("boulder_cleared"),
          draw(c, sx, sy, t) {
            Art.boulder(c, sx, sy, { t, lift: this.lift });
          },
          act: { label: "Usa", range: 3.0, fn: () => W.useBoulder() },
        });
      }
      if (!f("rio_home")) {
        const rio = npc(
          "rio_forest",
          "seahorse",
          23.6,
          8,
          "Parla",
          () => L.Talk.rioForest(),
          2.6,
        );
        rio.bubble = () =>
          G().flag("boulder_cleared") ? null : "Aiuto!";
        rio.act.enabled = () => G().flag("boulder_cleared");
      }
      [
        [3.4, 4.4, 3],
        [9.3, 5.2, 2],
        [13.4, 0.9, 3],
        [19.4, 15, 3],
        [22.6, 5.6, 3],
      ].forEach((p, i) =>
        deco("kelp", p[0], p[1], {
          n: p[2],
          seed: 51 + i * 3,
          h: 110,
          r: 0.35,
        }),
      );
      [
        [7.8, 11, 0],
        [16.8, 5, 4],
        [5.2, 8.2, 2],
      ].forEach((p, i) =>
        deco("rock", p[0], p[1], { s: 1, seed: p[2] + 11, r: 0.65 }),
      );
    } else {
      add({
        id: "exit_forest_g",
        kind: "marker",
        x: 0.9,
        y: 7,
        r: 0,
        draw: () => {},
      });
      npc("bolla", "puffer", 6.2, 6.2, "Parla", () => L.Talk.bolla(), 2.6);
      npc("onda", "ray", 8.8, 10.4, "Gioca", () => L.Talk.onda(), 2.6);
      add({
        id: "vortex",
        kind: "vortex",
        x: 12.8,
        y: 7.4,
        r: 1.1,
        draw(c, sx, sy, t) {
          Art.vortex(c, sx, sy, {
            t,
            calm: G().flag("vortex_calmed") ? 1 : 0,
          });
        },
        act: { label: "Usa", range: 2.8, fn: () => W.useVortex() },
      });
      [
        ["cr1", "cristallo", 5.2, 9.6],
        ["cr2", "cristallo", 11.2, 4.2],
        ["cr3", "cristallo", 14.0, 11.0],
        ["cr4", "spugna", 7.4, 3.6],
      ].forEach((p) => pickup(p[0], p[1], p[2], p[3]));
      [
        [4.2, 3.6, 1.1, 1],
        [14.2, 4.0, 1.25, 2],
        [11.5, 11.5, 1.0, 3],
        [5.0, 11.6, 0.9, 4],
      ].forEach((p) =>
        deco("crystal", p[0], p[1], { s: p[2], seed: p[3], r: 0.45 }),
      );
      [
        [7, 11.8],
        [13.5, 5.2],
      ].forEach((p) => deco("vent", p[0], p[1], { r: 0.4 }));
    }

    if (id === "forest" && G().flag("gate_open") && !s.carry) {
      const pl = W.find("plate");
      if (pl && !W.find("stone")) {
        add({
          id: "stone_set",
          kind: "stone",
          x: 6,
          y: 3,
          r: 0,
          sort: 5,
          draw: (c, sx, sy) => Art.stone(c, sx, sy - 6, 0.8, false),
        });
      }
    }
  };

  W.find = (id) => W.objs.find((o) => o.id === id) || null;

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
    let minX = 1e9,
      maxX = -1e9,
      minY = 1e9,
      maxY = -1e9;
    AREAS[id].grounds.forEach((g) => {
      const r = g.r;
      [
        [r[0], r[1]],
        [r[2], r[1]],
        [r[0], r[3]],
        [r[2], r[3]],
      ].forEach((q) => {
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
    L.emit("area", id);
  };

  W.init = () => {
    W.player = {
      x: 4.6,
      y: 5.6,
      vx: 0,
      vy: 0,
      face: 1,
      speed: 0,
      t: 0,
      grabT: 0,
      busy: false,
      tilt: 0,
    };
  };

  W.collect = (o) => {
    const p = W.player;
    if (p.busy || !o) return;
    p.busy = true;
    p.grabT = 0.0001;
    const sdx = L.isoX(o.x, o.y) - L.isoX(p.x, p.y);
    p.face = sdx >= 0 ? 1 : -1;
    L.Audio.sfx("whoosh");
    setTimeout(() => {
      if (!W.ready || !G().state) return;
      const item = o.item;
      G().state.picked[o.id] = true;
      W.objs = W.objs.filter((q) => q !== o);
      G().add(item, 1);
      L.Audio.sfx("collect");
      L.UI.toast(item, "Hai raccolto: " + L.ITEMS[item].name);
    }, 260);
    setTimeout(() => {
      p.busy = false;
    }, 520);
  };

  W.grabStone = () => {
    const p = W.player;
    const o = W.find("stone");
    if (!o) return;
    G().state.carry = true;
    W.objs = W.objs.filter((q) => q !== o);
    L.Audio.sfx("pop");
    G().save();
    L.UI.toast("stone", "Stai portando un sasso. Appoggialo dove vuoi.");
  };
  W.dropStone = () => {
    const p = W.player;
    const s = G().state;
    const pl = W.find("plate");
    let x = p.x + 0.4 * p.face;
    let y = p.y + 0.4 * p.face;
    if (!W.onGround(x, y)) {
      x = p.x;
      y = p.y;
    }
    s.carry = false;
    const near = pl && Math.hypot(p.x - pl.x, p.y - pl.y) < 2.0;
    if (near && !G().flag("gate_open")) {
      s.stone = { x: 6, y: 3 };
      add({
        id: "stone_set",
        kind: "stone",
        x: 6,
        y: 3,
        r: 0,
        sort: 5,
        draw: (c, sx, sy) => Art.stone(c, sx, sy - 6, 0.8, false),
      });
      L.Audio.sfx("success");
      G().setFlag("gate_open");
      L.UI.toast(
        "stone",
        "Clic! La pedana si è abbassata e il cancello si apre.",
      );
    } else {
      s.stone = { x: +x.toFixed(2), y: +y.toFixed(2) };
      add({
        id: "stone",
        kind: "stone",
        x,
        y,
        r: 0,
        draw(c, sx, sy) {
          Art.stone(c, sx, sy, 1, false);
        },
        act: {
          label: "Prendi",
          range: 1.7,
          enabled: () => !G().flag("gate_open"),
          fn: () => W.grabStone(),
        },
      });
      L.Audio.sfx("pop");
    }
    G().save();
  };

  W.useBoulder = () => {
    const o = W.find("boulder");
    if (!o || o.lifting) return;
    if (!G().has("frizzante", 1)) {
      return note(
        "Un masso enorme chiude la Strettoia. Serve una Miscela Frizzante preparata all’Officina.",
      );
    }
    G().remove("frizzante", 1);
    o.lifting = true;
    W.player.busy = true;
    L.Audio.sfx("whoosh");
  };
  W.useThicket = () => {
    const o = W.find("thicket");
    if (!o) return;
    if (!G().has("profumata", 1)) {
      return note(
        "Tra le alghe fitte si intravede un’ombra timida. Una Miscela Profumata lo aiuterebbe a farsi avanti.",
      );
    }
    G().remove("profumata", 1);
    L.Audio.sfx("success");
    L.UI.dialogue(
      [
        say(
          "narr",
          "Il dolce profumo si spande tra le alghe. Fiocco esce piano dal nascondiglio!",
        ),
        say("fiocco", "Che buon profumo... Grazie Lypo!"),
      ],
      {
        onEnd: () => {
          G().setFlag("fiocco_found");
          W.objs = W.objs.filter((q) => q !== o);
        },
      },
    );
  };
  W.useVortex = () => {
    if (G().flag("vortex_calmed")) {
      return note(
        "Il vortice ora è una spirale dorata e tranquilla che illumina tutta la Grotta.",
        "bolla",
      );
    }
    if (!G().has("luminosa", 1)) {
      return note(
        "L’acqua gira veloce attorno al centro della Grotta. Una Miscela Luminosa la renderebbe calma e chiara.",
        "bolla",
      );
    }
    G().remove("luminosa", 1);
    L.Audio.sfx("success");
    G().setFlag("vortex_calmed");
    note(
      "La Miscela Luminosa si scioglie nell’acqua: il vortice diventa una luce dorata e serena!",
      "narr",
    );
  };

  const blockers = () => {
    const out = [];
    W.objs.forEach((o) => {
      if (o.blockActive && !o.blockActive()) return;
      if (o.rect) out.push({ rect: o.rect });
      else if (o.r > 0) out.push({ x: o.x, y: o.y, r: o.r });
    });
    return out;
  };
  const push = (x, y, bl) => {
    for (let k = 0; k < 2; k++) {
      for (const b of bl) {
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
    let a = 0,
      b = 0;
    if (!locked && input) {
      a = input.a;
      b = input.b;
    }
    const mag = Math.min(1, Math.hypot(a, b));
    const SPEED = 240;
    const wd = L.screenToWorldDir(a * SPEED, b * SPEED);
    const k = 1 - Math.exp(-dt * 12);
    p.vx += (wd[0] - p.vx) * k;
    p.vy += (wd[1] - p.vy) * k;
    if (mag > 0.05) {
      const sdx = L.isoX(p.vx, p.vy);
      if (Math.abs(sdx) > 8) p.face = sdx > 0 ? 1 : -1;
    }
    const bl = blockers();
    let nx = p.x + p.vx * dt;
    if (canStand(nx, p.y)) p.x = nx;
    let ny = p.y + p.vy * dt;
    if (canStand(p.x, ny)) p.y = ny;
    const pp = push(p.x, p.y, bl);
    if (canStand(pp[0], pp[1])) {
      p.x = pp[0];
      p.y = pp[1];
    }
    p.speed = Math.min(
      1,
      Math.hypot(L.isoX(p.vx, p.vy), L.isoY(p.vx, p.vy)) / SPEED,
    );
    p.tilt = L.lerp(
      p.tilt,
      L.clamp(L.isoX(p.vx, p.vy) / SPEED, -1, 1) * 0.12,
      0.1,
    );
    if (p.grabT > 0) {
      p.grabT += dt / 0.5;
      if (p.grabT >= 1) p.grabT = 0;
    }

    W.objs.forEach((o) => {
      if (o.kind === "gate") {
        const target = G().flag("gate_open") ? 1 : 0;
        const prev = o.open;
        o.open += (target - o.open) * Math.min(1, dt * 1.6);
        if (Math.abs(target - o.open) < 0.01) o.open = target;
        if (prev < 0.5 && o.open >= 0.5 && target === 1)
          L.Audio.sfx("whoosh");
      }
      if (o.kind === "boulder" && o.lifting) {
        const before = o.lift;
        o.lift += dt / 2.4;
        if (Math.floor(before * 9) !== Math.floor(o.lift * 9))
          L.Audio.sfx("pop");
        if (o.lift >= 1) {
          o.lift = 1;
          o.lifting = false;
          L.Audio.sfx("success");
          p.busy = false;
          W.objs = W.objs.filter((q) => q !== o);
          G().setFlag("boulder_cleared");
          L.UI.dialogue([
            say(
              "narr",
              "Il masso si solleva tra le bolle e libera la Strettoia!",
            ),
          ]);
        }
      }
      if (o.act && o.face !== undefined && o.kind !== "stone") {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < 6) {
          const sdx = L.isoX(p.x, p.y) - L.isoX(o.x, o.y);
          if (Math.abs(sdx) > 10) o.face = sdx > 0 ? 1 : -1;
        }
      }
    });

    const area = AREAS[W.cur];
    if (!locked) {
      for (const ex of area.exits) {
        if (ex.test(p)) {
          if (G().state.carry) {
            p.x = ex.test({ x: p.x + 1 }) ? p.x - 0.5 : p.x + 0.5;
            p.vx = 0;
            L.UI.toast(
              "stone",
              "Prima appoggia il sasso, poi puoi passare.",
            );
            break;
          } else {
            p.busy = true;
            G().changeArea(ex.to, ex.x, ex.y);
            break;
          }
        }
      }
    }

    W.near = null;
    if (!locked) {
      if (G().state.carry) {
        W.near = {
          label: "Appoggia",
          fn: () => W.dropStone(),
          obj: null,
        };
      } else {
        let best = 1e9;
        W.objs.forEach((o) => {
          if (!o.act) return;
          if (o.act.enabled && !o.act.enabled()) return;
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          const score = d - (o.kind === "pickup" ? 0.4 : 0);
          if (d <= o.act.range && score < best) {
            best = score;
            W.near = { label: o.act.label, fn: o.act.fn, obj: o };
          }
        });
      }
    }

    W.marker = null;
    const ob = G().settings.guide ? L.Quests.objective() : null;
    if (ob && ob.target) {
      const ta = AREA_OF[ob.target];
      if (ta === W.cur) {
        const t = W.find(ob.target);
        if (t) W.marker = { x: t.x, y: t.y, kind: "here" };
      } else if (ta) {
        const em =
          ta === "grotto" && AREAS[W.cur].grottoMarker
            ? AREAS[W.cur].grottoMarker
            : AREAS[W.cur].exitMarker;
        W.marker = { x: em.x, y: em.y, kind: "exit" };
      }
    }
  };

  W.act = () => {
    if (!W.ready || W.player.busy || L.UI.modalOpen()) return;
    L.Audio.init();
    if (W.near && W.near.fn) {
      L.Audio.sfx("click");
      W.near.fn();
    }
  };
})();

/* 60-render.js */
(function () {
  "use strict";
  const L = window.L;
  const Art = L.Art;
  const R = (L.Render = { w: 800, h: 600, dpr: 1 });
  let cv, c;
  const groundCache = {};
  const parts = [];
  for (let i = 0; i < 38; i++)
    parts.push({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 4.5,
      s: 0.015 + Math.random() * 0.04,
      ph: Math.random() * 6,
      z: 0.3 + Math.random() * 0.7,
    });

  const hex = (h) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const mix = (a, b, t) => {
    const A = hex(a);
    const B = typeof b === "string" ? hex(b) : b;
    return (
      "rgb(" +
      A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") +
      ")"
    );
  };

  R.init = (canvas) => {
    cv = canvas;
    c = cv.getContext("2d");
    R.resize();
    window.addEventListener("resize", R.resize);
  };
  R.resize = () => {
    if (!cv) return;
    const r = cv.parentElement.getBoundingClientRect();
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.w = Math.max(100, Math.round(r.width));
    R.h = Math.max(100, Math.round(r.height));
    cv.width = Math.round(R.w * R.dpr);
    cv.height = Math.round(R.h * R.dpr);
    cv.style.width = R.w + "px";
    cv.style.height = R.h + "px";
  };
  R.size = () => ({ w: R.w, h: R.h });

  const P = (x, y) => [L.isoX(x, y), L.isoY(x, y)];
  const buildGround = (areaId) => {
    const area = L.World.AREAS[areaId];
    const tiles = {};
    const bridge = {};
    area.grounds.forEach((g) => {
      for (let i = g.r[0]; i < g.r[2]; i++)
        for (let j = g.r[1]; j < g.r[3]; j++) {
          tiles[i + "," + j] = true;
          if (g.bridge) bridge[i + "," + j] = true;
        }
    });
    const has = (i, j) => !!tiles[i + "," + j];
    const b = L.World.bounds;
    const ox = b.minX - 120;
    const oy = b.minY - 100;
    const W = Math.ceil(b.maxX - b.minX + 240);
    const H = Math.ceil(b.maxY - b.minY + 330);
    const cvs = document.createElement("canvas");
    cvs.width = W;
    cvs.height = H;
    const g = cvs.getContext("2d");
    g.translate(-ox, -oy);
    const list = Object.keys(tiles)
      .map((k) => k.split(",").map(Number))
      .sort((a, b2) => a[0] + a[1] - (b2[0] + b2[1]));
    const D = 46;
    list.forEach(([i, j]) => {
      const bri = bridge[i + "," + j];
      const faces = [];
      if (!has(i + 1, j))
        faces.push([P(i + 1, j), P(i + 1, j + 1), 0.62]);
      if (!has(i, j + 1))
        faces.push([P(i, j + 1), P(i + 1, j + 1), 0.78]);
      faces.forEach((f) => {
        const base = bri ? "#B89468" : area.sand[0];
        const grd = g.createLinearGradient(
          0,
          f[0][1],
          0,
          f[0][1] + D + 32,
        );
        grd.addColorStop(0, mix(base, [60, 70, 90], 1 - f[2]));
        grd.addColorStop(1, "rgba(95,168,188,0)");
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
    list.forEach(([i, j]) => {
      const bri = bridge[i + "," + j];
      const h = L.hash(i, j);
      let col = mix(
        area.sand[(i + j) & 1],
        h > 0.5 ? [255, 250, 235] : [190, 170, 140],
        0.07 + h * 0.06,
      );
      if (bri) col = mix("#D5B487", [255, 240, 210], h * 0.12);
      const a = P(i, j),
        r = P(i + 1, j),
        bt = P(i + 1, j + 1),
        l = P(i, j + 1);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(r[0], r[1]);
      g.lineTo(bt[0], bt[1]);
      g.lineTo(l[0], l[1]);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.12)";
      g.lineWidth = 1;
      g.stroke();
    });
    if (areaId === "community") {
      const pc = P(9.5, 7);
      g.beginPath();
      g.ellipse(pc[0], pc[1], 90.5 * 2.6, 45.25 * 2.6, 0, 0, L.TAU);
      g.fillStyle = "#F8ECD6";
      g.fill();
      Art.starShape(g, pc[0], pc[1], 26, 12, "rgba(238,138,104,.55)");
    }
    groundCache[areaId] = { cvs, ox, oy };
  };

  const drawBackground = (t, cam, areaId) => {
    const g = c.createLinearGradient(0, 0, 0, R.h);
    if (areaId === "grotto") {
      g.addColorStop(0, "#75B8CC");
      g.addColorStop(0.55, "#427D9A");
      g.addColorStop(1, "#264E68");
    } else {
      g.addColorStop(0, "#CFE9F1");
      g.addColorStop(0.55, "#8CC4D3");
      g.addColorStop(1, "#5FA3B8");
    }
    c.fillStyle = g;
    c.fillRect(0, 0, R.w, R.h);
  };
  const drawParticles = (t, cam, dt) => {
    parts.forEach((p) => {
      p.y -= p.s * dt * (0.6 + p.z);
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      const x =
        (((p.x * R.w +
          Math.sin(t * 0.8 + p.ph) * 14 -
          cam.x * 0.06 * p.z) %
          R.w) +
          R.w) %
        R.w;
      const y = p.y * R.h;
      c.beginPath();
      c.arc(x, y, p.r * p.z, 0, L.TAU);
      c.fillStyle = "rgba(255,255,255,.18)";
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
    const cl = (v, lo, hi, half) =>
      hi - lo < 2 * half
        ? (lo + hi) / 2
        : L.clamp(v, lo + half, hi - half);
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
    c.strokeStyle = "#27394A";
    c.lineWidth = 3;
    c.lineJoin = "round";
    c.stroke();
    c.restore();
  };

  R.frame = (dt, t) => {
    if (!c) return;
    const W = L.World;
    c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    if (!W.ready) {
      drawBackground(t, { x: 0 }, "community");
      drawParticles(t, { x: 0 }, dt);
      return;
    }
    updateCamera(dt);
    const cam = W.cam;
    drawBackground(t, cam, W.cur);
    drawParticles(t, cam, dt);

    c.save();
    c.translate(R.w / 2, R.h / 2);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-cam.x, -cam.y);

    if (!groundCache[W.cur]) buildGround(W.cur);
    const gc = groundCache[W.cur];
    c.drawImage(gc.cvs, gc.ox, gc.oy);

    const near = W.near && W.near.obj;
    if (near) {
      const sx = L.isoX(near.x, near.y);
      const sy = L.isoY(near.x, near.y);
      const pul = 1 + Math.sin(t * 5) * 0.06;
      c.beginPath();
      c.ellipse(sx, sy, 50 * pul, 25 * pul, 0, 0, L.TAU);
      c.strokeStyle = "rgba(255,255,255,.9)";
      c.lineWidth = 3;
      c.stroke();
    }

    const p = W.player;
    const list = W.objs.slice();
    list.push({ sort: p.x + p.y, isPlayer: true });
    list.sort((a, b) => a.sort - b.sort);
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
          carry: gate.carry,
          grab: p.grabT > 0 ? Math.sin(Math.PI * p.grabT) : 0,
          gdx: p.face,
          lookx: p.face,
          looky: 0,
        });
        return;
      }
      if (!o.draw) return;
      o.draw(c, L.isoX(o.x, o.y), L.isoY(o.x, o.y), t);
    });

    const m = W.marker;
    let edge = null;
    if (m) {
      const mx = L.isoX(m.x, m.y);
      const my = L.isoY(m.x, m.y);
      const scx = (mx - cam.x) * cam.zoom + R.w / 2;
      const scy = (my - 90 - cam.y) * cam.zoom + R.h / 2;
      const inset = 64;
      if (
        scx < inset ||
        scx > R.w - inset ||
        scy < inset + 40 ||
        scy > R.h - inset
      )
        edge = { scx, scy };
      else
        arrowShape(mx, my - 150 + Math.sin(t * 4) * 8, 1.15, "#F2C14E");
    }
    c.restore();

    if (edge) {
      const cx = R.w / 2;
      const cy = R.h / 2;
      const dx = edge.scx - cx;
      const dy = edge.scy - cy;
      const k = Math.min(
        (R.w / 2 - 70) / Math.abs(dx || 1e-3),
        (R.h / 2 - 90) / Math.abs(dy || 1e-3),
      );
      c.save();
      c.translate(cx + dx * k, cy + dy * k);
      c.rotate(Math.atan2(dy, dx) - Math.PI / 2);
      arrowShape(0, 0, 0.9 + Math.sin(t * 4) * 0.06, "#F2C14E");
      c.restore();
    }
  };

  R.title = (dt, t) => {
    if (!c) return;
    c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    drawBackground(t, { x: t * 20 }, "community");
    drawParticles(t, { x: t * 20 }, dt);
    const u = Math.min(R.w, R.h * 1.4) / 900;
    const gy = R.h * 0.86;
    c.fillStyle = "rgba(246,234,210,.95)";
    c.fillRect(0, gy, R.w, R.h - gy);
    Art.octopus(c, R.w * 0.5, gy - 10 * u + Math.sin(t) * 6, {
      t,
      face: 1,
      speed: 0.15,
      stars: 4,
      scale: 2.0 * u,
    });
  };
})();

/* 70-input.js */
(function () {
  "use strict";
  const L = window.L;
  const I = (L.Input = { a: 0, b: 0 });
  const keys = {};
  let joy = null;
  let joyEl, knobEl;

  const recompute = () => {
    let a = 0,
      b = 0;
    if (keys.ArrowLeft || keys.a) a -= 1;
    if (keys.ArrowRight || keys.d) a += 1;
    if (keys.ArrowUp || keys.w) b -= 1;
    if (keys.ArrowDown || keys.s) b += 1;
    if (a && b) {
      a *= 0.7071;
      b *= 0.7071;
    }
    if (joy) {
      a = joy.a;
      b = joy.b;
    }
    I.a = a;
    I.b = b;
  };

  I.init = (stage) => {
    joyEl = L.h("div", { class: "joy", "aria-hidden": "true" });
    knobEl = L.h("div", { class: "knob" });
    joyEl.appendChild(knobEl);
    stage.appendChild(joyEl);

    window.addEventListener("keydown", (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
        return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "a",
          "d",
          "w",
          "s",
        ].includes(k)
      ) {
        keys[k] = true;
        recompute();
        if (k.startsWith("Arrow")) e.preventDefault();
        L.Audio.init();
      } else if (k === " " || k === "e" || k === "Enter") {
        if (!(e.target && e.target.tagName === "BUTTON")) {
          e.preventDefault();
          if (!e.repeat) L.emit("act");
        }
      } else if (k === "Escape") {
        L.emit("escape");
      }
    });
    window.addEventListener("keyup", (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k in keys) {
        keys[k] = false;
        recompute();
      }
    });
    stage.addEventListener("pointerdown", (e) => {
      if (L.UI.modalOpen() || joy) return;
      if (e.target.closest("button, .hud, #screens")) return;
      const r = stage.getBoundingClientRect();
      if (e.clientX - r.left > r.width * 0.6) return;
      L.Audio.init();
      joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, a: 0, b: 0 };
      joyEl.style.display = "block";
      joyEl.style.left = e.clientX - r.left + "px";
      joyEl.style.top = e.clientY - r.top + "px";
      knobEl.style.transform = "translate(0,0)";
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (err) {
        /* niente */
      }
    });
    stage.addEventListener("pointermove", (e) => {
      if (!joy || e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.x0;
      let dy = e.clientY - joy.y0;
      const R = 58;
      const d = Math.hypot(dx, dy);
      if (d > R) {
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      knobEl.style.transform = "translate(" + dx + "px," + dy + "px)";
      const m = Math.min(1, d / R);
      joy.a = d > 8 ? (dx / (d || 1)) * m : 0;
      joy.b = d > 8 ? (dy / (d || 1)) * m : 0;
      recompute();
    });
    const end = (e) => {
      if (!joy || e.pointerId !== joy.id) return;
      joy = null;
      joyEl.style.display = "none";
      recompute();
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
  };
  I.reset = () => {
    joy = null;
    Object.keys(keys).forEach((k) => (keys[k] = false));
    if (joyEl) joyEl.style.display = "none";
    recompute();
  };
})();

/* 80-ui.js */
(function () {
  "use strict";
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const UI = (L.UI = {});

  const ICONS = {
    pause: '<path d="M8 5v14M16 5v14" />',
    bag: '<path d="M6 9h12l1 11H5L6 9z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
    book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1V5z"/><path d="M12 6v13"/>',
    speaker:
      '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6M18.5 6.5c3 3 3 8 0 11"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6-4.5-4.2 6.1-.7L12 3z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4V5z"/>',
    hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6-6 6-3 0-4-2-6-5l-1-2a1.5 1.5 0 0 1 2.5-1.5L8 14"/>',
    down: '<path d="M12 4v14M6 12l6 6 6-6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    flask:
      '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/>',
    sparkle:
      '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
    lightbulb:
      '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    text: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  };
  const ico = (n, cls) =>
    h("span", {
      class: "ico " + (cls || ""),
      html:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        (ICONS[n] || "") +
        "</svg>",
    });
  UI.ico = ico;
  const ACT_ICON = {
    Parla: "chat",
    Gioca: "chat",
    Raccogli: "hand",
    Prendi: "hand",
    Appoggia: "down",
    Usa: "sparkle",
    Osserva: "eye",
    Prepara: "flask",
    Leggi: "book",
  };

  const stack = [];
  let screens, hud, app;
  let fading = 0;
  UI.modalOpen = () => stack.length > 0 || fading > 0;
  UI.isOpen = (n) => stack.some((m) => m.name === n);
  UI.openModal = (name, el, opts) => {
    opts = opts || {};
    UI.closeModal(name);
    el.classList.add("overlay");
    if (opts.pass) el.classList.add("pass");
    stack.push({
      name,
      el,
      onClose: opts.onClose,
      closable: opts.closable !== false,
    });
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
    dq.length = 0;
    while (stack.length) UI.closeModal(stack[stack.length - 1].name);
  };
  const focusFirst = (el) => {
    const b = el.querySelector("button.primary, button");
    if (b) b.focus({ preventScroll: true });
  };

  UI.fade = (cb) => {
    fading++;
    const f = L.$("#fade");
    f.classList.add("on");
    setTimeout(() => {
      try {
        cb();
      } catch (e) {
        console.error(e);
      }
      setTimeout(() => {
        f.classList.remove("on");
        fading--;
      }, 120);
    }, 300);
  };

  let toastT = 0;
  UI.toast = (item, text) => {
    const el = L.$("#toast");
    el.innerHTML = "";
    el.appendChild(h("img", { src: L.Icons.item(item, 48), alt: "" }));
    el.appendChild(h("span", { text }));
    el.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("on"), 2800);
  };

  const dq = [];
  let dlg = null;
  UI.dialogue = (lines, opts) => {
    opts = opts || {};
    if (!lines || !lines.length) {
      if (opts.onEnd) opts.onEnd();
      return;
    }
    if (dlg) {
      dq.push([lines, opts]);
      return;
    }
    if (opts.onStart) opts.onStart();
    let i = 0;
    let textShown = true;
    let ended = false;
    const portrait = h("img", { class: "portrait", alt: "" });
    const name = h("div", { class: "dname" });
    const txt = h("p", { class: "dtext", "aria-live": "polite" });
    const hear = h(
      "button",
      {
        class: "btn round",
        "aria-label": "Riascolta",
        on: { click: () => speak() },
      },
      ico("speaker"),
    );
    const showTxt = h(
      "button",
      {
        class: "btn round",
        "aria-label": "Mostra il testo",
        on: {
          click: () => {
            textShown = true;
            paint();
          },
        },
      },
      ico("text"),
    );
    const nextBtn = h(
      "button",
      { class: "btn primary next", on: { click: () => advance() } },
      h("span", { text: "Avanti" }),
      ico("next"),
    );
    const panel = h(
      "div",
      { class: "dlg" },
      portrait,
      h("div", { class: "dbody" }, name, txt),
      h("div", { class: "dbtns" }, hear, showTxt, nextBtn),
    );
    const wrap = h("div", { class: "dlgwrap" }, panel);
    const cur = () => lines[i];
    const speak = () => {
      const l = cur();
      if (L.Audio.supported && G().settings.voice > 0)
        L.Audio.speak(l.text, l.who);
    };
    const paint = () => {
      const l = cur();
      const sp = L.SPEAKERS[l.who] || L.SPEAKERS.narr;
      portrait.src = L.Icons.portrait(l.who);
      name.textContent = sp.name;
      const hasVoice = L.Audio.supported && G().settings.voice > 0;
      const show = textShown || !hasVoice;
      txt.textContent = show ? l.text : "…";
      txt.classList.toggle("hid", !show);
      showTxt.style.display = show ? "none" : "";
      hear.style.display = hasVoice ? "" : "none";
      nextBtn.firstChild.textContent =
        i === lines.length - 1 ? "Ok" : "Avanti";
    };
    const finish = (runNext) => {
      if (ended) return;
      ended = true;
      L.Audio.stopVoice();
      dlg = null;
      if (opts.onEnd) {
        try {
          opts.onEnd();
        } catch (e) {
          console.error(e);
        }
      }
      if (runNext && !dlg && dq.length) {
        const n = dq.shift();
        UI.dialogue(n[0], n[1]);
      }
    };
    const close = () => {
      UI.closeModal("dialogue");
      finish(true);
    };
    const advance = () => {
      L.Audio.stopVoice();
      L.Audio.sfx("click");
      if (i < lines.length - 1) {
        i++;
        textShown = G().settings.subtitles;
        paint();
        if (G().settings.autoRead) speak();
      } else close();
    };
    dlg = { advance };
    textShown = G().settings.subtitles;
    UI.openModal("dialogue", wrap, {
      pass: true,
      closable: false,
      onClose: () => finish(false),
    });
    paint();
    nextBtn.focus({ preventScroll: true });
    if (G().settings.autoRead) speak();
  };
  UI.talk = (d, obj) => {
    if (!d) return;
    UI.dialogue(d.lines, {
      onStart: () => {
        if (obj) obj.talking = 1;
      },
      onEnd: () => {
        if (obj) obj.talking = 0;
        if (d.onEnd) d.onEnd();
      },
    });
  };

  UI.starCard = (o) => {
    const acc = o.accessory;
    const card = h(
      "div",
      {
        class: "card center star-card",
        role: "dialog",
        "aria-label": "Stella di Lumera",
      },
      h("img", {
        class: "bigstar",
        src: L.Icons.item("star", 120),
        alt: "",
      }),
      h("h2", { text: o.title }),
      h("p", {
        text: "Hai ottenuto una Stella di Lumera! (" + o.stars + " su 4)",
      }),
      o.extra ? h("p", { text: o.extra }) : null,
      acc
        ? h("p", {
            class: "acc",
            text: "Il polpo Lypo adesso ha " + acc.name + ".",
          })
        : null,
      h(
        "button",
        { class: "btn primary", on: { click: () => close() } },
        h("span", { text: "Continua" }),
        ico("next"),
      ),
    );
    const wrap = h("div", { class: "dim" }, card);
    const close = () => {
      UI.closeModal("star");
      if (o.final && !G().flag("finale_seen")) {
        const fin = L.Talk.finale();
        UI.dialogue(fin.lines, {
          onEnd: () => {
            G().setFlag("finale_seen");
            UI.endCard();
          },
        });
      }
    };
    UI.openModal("star", wrap, { closable: false });
    focusFirst(wrap);
    if (L.Audio.supported && G().settings.autoRead)
      L.Audio.speak(o.title, "narr");
  };

  UI.endCard = () => {
    const wrap = h(
      "div",
      { class: "dim" },
      h(
        "div",
        { class: "card center" },
        h("img", {
          class: "bigstar",
          src: L.Icons.item("star", 120),
          alt: "",
        }),
        h("h2", { text: "Bravo, Lypo!" }),
        h("p", {
          text: "Hai aiutato gli amici di Lumera, preparato pozioni magiche e decorato il polpo!",
        }),
        h(
          "button",
          {
            class: "btn primary",
            on: { click: () => UI.closeModal("end") },
          },
          h("span", { text: "Continua a esplorare" }),
        ),
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                UI.closeModal("end");
                UI.toTitle();
              },
            },
          },
          h("span", { text: "Torna al menu" }),
        ),
      ),
    );
    UI.openModal("end", wrap, { closable: false });
    focusFirst(wrap);
  };

  const WIKI_ENTRIES = [
    ...Object.keys(L.ITEMS).map((id) => ({
      cat: L.ITEMS[id].kind === "miscela" ? "pozioni" : "oggetti",
      id,
      title: L.ITEMS[id].name,
      img: L.Icons.item(id, 84),
      look: L.ITEMS[id].desc,
      use: L.ITEMS[id].func,
      speakText:
        L.ITEMS[id].name +
        ". Com’è fatto: " +
        L.ITEMS[id].desc +
        " A cosa serve: " +
        L.ITEMS[id].func,
    })),
    {
      cat: "amici",
      id: "lypo",
      title: "Lypo (tu!)",
      img: L.Icons.portrait("lypo"),
      look: "Un giovane polpo corallo con otto tentacoli che ondeggiano e una borsa da esploratore.",
      use: "Nuota a Lumera, nella Foresta e nella Grotta, raccoglie ingredienti e aiuta gli amici.",
      speakText:
        "Lypo. Un giovane polpo corallo con otto tentacoli e una borsa da esploratore.",
    },
    {
      cat: "amici",
      id: "tarta",
      title: "Nonna Tarta",
      img: L.Icons.portrait("tarta"),
      look: "Una tartaruga verde con un grande guscio a disegni e piccoli occhialini.",
      use: "Conosce le ricette delle miscele frizzanti e ti aiuta a riordinare le sillabe.",
      speakText:
        "Nonna Tarta. Una tartaruga verde con gli occhialini che conosce le ricette.",
    },
    {
      cat: "amici",
      id: "lilla",
      title: "Lilla",
      img: L.Icons.portrait("lilla"),
      look: "Una medusa rosa e lilla che galleggia piano con tentacoli sottili.",
      use: "Ha ricevuto il messaggio nella bottiglia e conosce la ricetta della Miscela Profumata.",
      speakText:
        "Lilla. Una medusa rosa e lilla che ha ricevuto il messaggio nella bottiglia.",
    },
    {
      cat: "amici",
      id: "pino",
      title: "Pino",
      img: L.Icons.portrait("pino"),
      look: "Un granchio rosso con due chele grandi e sopracciglia buffe.",
      use: "Cerca il suo pesciolino Fiocco e ti invita a rimettere in ordine la storia.",
      speakText:
        "Pino. Un granchio rosso con due grandi chele che cerca il suo pesciolino Fiocco.",
    },
    {
      cat: "amici",
      id: "rio",
      title: "Rio",
      img: L.Icons.portrait("rio"),
      look: "Un cavalluccio marino dorato con il corpo a strisce e la coda arricciata.",
      use: "Ha lasciato un messaggio nella bottiglia e una perla nascosta.",
      speakText:
        "Rio. Un cavalluccio marino dorato con la coda arricciata.",
    },
    {
      cat: "amici",
      id: "fiocco",
      title: "Fiocco",
      img: L.Icons.portrait("fiocco"),
      look: "Un pesciolino arancione a strisce bianche, piccolo e un po’ timido.",
      use: "Si nasconde tra le alghe quando ha paura e si fa attirare dai buoni profumi.",
      speakText: "Fiocco. Un pesciolino arancione piccolo e timido.",
    },
    {
      cat: "amici",
      id: "bolla",
      title: "Bolla",
      img: L.Icons.portrait("bolla"),
      look: "Un pesce palla azzurro e rotondo con le guance rosate.",
      use: "Vive nella Grotta dei Cristalli, gioca con le rime e conosce la Miscela Luminosa.",
      speakText:
        "Bolla. Un pesce palla azzurro e rotondo nella Grotta dei Cristalli.",
    },
    {
      cat: "amici",
      id: "onda",
      title: "Onda",
      img: L.Icons.portrait("onda"),
      look: "Una razza azzurra con le pinne larghe come ali morbide.",
      use: "Nuota nella Grotta e propone il gioco delle sillabe marine.",
      speakText:
        "Onda. Una razza azzurra nella Grotta dei Cristalli.",
    },
    {
      cat: "luoghi",
      id: "community",
      title: "Lumera",
      img: L.Icons.place("community"),
      look: "Una piazza luminosa con sabbia chiara, case a forma di conchiglia e l’Officina.",
      use: "È il cuore del villaggio dove incontri Nonna Tarta, Lilla e Pino e prepari le miscele.",
      speakText:
        "Lumera. Una piazza con case a conchiglia e l’Officina dove preparare le miscele.",
    },
    {
      cat: "luoghi",
      id: "forest",
      title: "Foresta delle Alghe",
      img: L.Icons.place("forest"),
      look: "Una zona verde piena di alghe alte che ondeggiano, coralli, rocce e la Strettoia.",
      use: "Qui raccogli alghe, spugne, sabbia, conchiglie e stelle marine, e trovi la perla.",
      speakText:
        "Foresta delle Alghe. Piena di alghe alte, coralli e ingredienti da raccogliere.",
    },
    {
      cat: "luoghi",
      id: "grotto",
      title: "Grotta dei Cristalli",
      img: L.Icons.place("grotto"),
      look: "Una grotta azzurra illuminata da cristalli trasparenti con un vortice al centro.",
      use: "Qui raccogli i cristalli marini, parli con Bolla e Onda e usi la Miscela Luminosa.",
      speakText:
        "Grotta dei Cristalli. Una grotta azzurra con cristalli luminosi e un vortice.",
    },
  ];

  UI.openWiki = (initialCat) => {
    L.Audio.sfx("click");
    let activeCat = initialCat || "all";
    let selected = WIKI_ENTRIES[0];

    const cats = [
      ["all", "Tutto"],
      ["oggetti", "Ingredienti"],
      ["pozioni", "Pozioni"],
      ["amici", "Abitanti"],
      ["luoghi", "Luoghi"],
    ];

    const tabsRow = h("div", { class: "wiki-tabs" });
    const gridEl = h("div", { class: "grid small" });
    const detailEl = h("div", { class: "wiki-box" });

    const speakEntry = (entry) => {
      if (L.Audio.supported) L.Audio.speak(entry.speakText, "narr");
    };

    const renderDetail = () => {
      detailEl.innerHTML = "";
      if (!selected) return;
      detailEl.appendChild(
        h("img", { src: selected.img, alt: selected.title }),
      );
      detailEl.appendChild(
        h(
          "div",
          null,
          h("h3", { text: selected.title }),
          h("p", {
            html: "<strong>Com’è fatto:</strong> " + selected.look,
          }),
          h("p", { html: "<strong>A cosa serve:</strong> " + selected.use }),
        ),
      );
      detailEl.appendChild(
        h(
          "button",
          {
            class: "btn round",
            "aria-label": "Ascolta la scheda",
            on: { click: () => speakEntry(selected) },
          },
          ico("speaker"),
        ),
      );
    };

    const list = () =>
      activeCat === "all"
        ? WIKI_ENTRIES
        : WIKI_ENTRIES.filter((e) => e.cat === activeCat);

    const renderGrid = () => {
      tabsRow.innerHTML = "";
      cats.forEach(([k, lbl]) => {
        tabsRow.appendChild(
          h(
            "button",
            {
              class: "wiki-tab" + (activeCat === k ? " on" : ""),
              on: {
                click: () => {
                  activeCat = k;
                  const filtered = list();
                  if (filtered.length && !filtered.includes(selected))
                    selected = filtered[0];
                  renderGrid();
                  renderDetail();
                },
              },
            },
            lbl,
          ),
        );
      });

      gridEl.innerHTML = "";
      list().forEach((entry) => {
        const b = h(
          "button",
          {
            class: "slot" + (selected === entry ? " sel" : ""),
            on: {
              click: () => {
                selected = entry;
                renderGrid();
                renderDetail();
                if (G().settings.autoRead) speakEntry(entry);
              },
            },
          },
          h("img", { src: entry.img, alt: entry.title }),
          h("span", { class: "sname", text: entry.title }),
        );
        gridEl.appendChild(b);
      });
    };

    const wrap = h(
      "div",
      { class: "dim" },
      h(
        "div",
        {
          class: "card win",
          role: "dialog",
          "aria-label": "Wiki di Lumera",
        },
        h(
          "div",
          { class: "winhead" },
          h("h2", { text: "Wiki di Lumera" }),
          h(
            "button",
            {
              class: "btn round small",
              "aria-label": "Chiudi",
              on: { click: () => UI.closeModal("wiki") },
            },
            ico("close"),
          ),
        ),
        h("p", {
          class: "muted",
          style: "margin-bottom:10px",
          text: "Tocca una scheda per scoprire com’è fatto un oggetto, una pozione, un amico o un luogo.",
        }),
        tabsRow,
        gridEl,
        detailEl,
      ),
    );
    renderGrid();
    renderDetail();
    UI.openModal("wiki", wrap, {
      onClose: () => L.Audio.stopVoice(),
    });
    focusFirst(wrap);
  };

  const invBody = () => {
    const s = G().state;
    const ids = Object.keys(s.inv).filter((id) => s.inv[id] > 0);
    const grid = h("div", { class: "grid" });
    const detail = h("div", {
      class: "itemdetail",
      text: "Tocca un oggetto per vedere a cosa serve.",
    });
    if (!ids.length) {
      grid.appendChild(
        h("p", {
          class: "muted",
          text: "Non hai ancora raccolto nulla. Esplora Lumera, la Foresta o la Grotta!",
        }),
      );
    } else {
      ids.forEach((id) => {
        const it = L.ITEMS[id];
        grid.appendChild(
          h(
            "button",
            {
              class: "slot",
              on: {
                click: () => {
                  detail.textContent = it.name + ": " + it.func;
                  if (G().settings.autoRead)
                    L.Audio.speak(it.name + ". " + it.func, "narr");
                },
              },
            },
            h("img", { src: L.Icons.item(id), alt: it.name }),
            h("span", { class: "sname", text: it.name }),
            h("span", { class: "qty", text: "×" + s.inv[id] }),
          ),
        );
      });
    }
    const recIds = Object.keys(s.recipes || {});
    const recs = h("div");
    if (!recIds.length) {
      recs.appendChild(
        h("p", {
          class: "muted",
          text: "Nessuna ricetta ancora imparata.",
        }),
      );
    } else {
      recIds.forEach((rid) => {
        const r = L.RECIPES[rid];
        const v = G().variant(rid);
        recs.appendChild(
          h(
            "div",
            { class: "recipe" },
            h("img", { src: L.Icons.item(r.result, 48), alt: "" }),
            h(
              "div",
              null,
              h("strong", { text: r.name }),
              h("div", {
                class: "muted",
                text: "Ingredienti: " + L.fmtList(v.ingredients),
              }),
            ),
          ),
        );
      });
    }
    return h(
      "div",
      { class: "winbody" },
      grid,
      detail,
      h("h3", { text: "Ricette" }),
      recs,
      h(
        "div",
        { style: "margin-top:12px" },
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                UI.closeModal("bag");
                UI.openWiki("oggetti");
              },
            },
          },
          ico("book"),
          h("span", { text: "Apri la Wiki degli oggetti" }),
        ),
      ),
    );
  };
  UI.openBag = () => {
    L.Audio.sfx("click");
    const w = h(
      "div",
      { class: "dim" },
      h(
        "div",
        { class: "card win", role: "dialog", "aria-label": "Zaino" },
        h(
          "div",
          { class: "winhead" },
          h("h2", { text: "Zaino" }),
          h(
            "button",
            {
              class: "btn round small",
              "aria-label": "Chiudi",
              on: { click: () => UI.closeModal("bag") },
            },
            ico("close"),
          ),
        ),
        invBody(),
      ),
    );
    UI.openModal("bag", w, { onClose: () => L.Audio.stopVoice() });
    focusFirst(w);
  };

  const diaryBody = () => {
    const s = G().state;
    const box = h("div", { class: "winbody" });
    L.QUESTS.forEach((q) => {
      if (!L.Quests.started(q)) return;
      const done = L.Quests.done(q);
      const cur = L.Quests.currentStep(q);
      const tracked = L.Quests.tracked();
      const isTr = tracked && tracked.id === q.id && !done;
      const ul = h("ul", { class: "steps" });
      q.steps.forEach((st) => {
        const d = G().flag(st.id);
        const now = !d && cur && cur.id === st.id;
        ul.appendChild(
          h(
            "li",
            { class: d ? "done" : now ? "now" : "" },
            ico(d ? "check" : "next"),
            h("span", { text: st.text }),
          ),
        );
      });
      box.appendChild(
        h(
          "div",
          { class: "quest" + (done ? " finished" : "") },
          h(
            "div",
            { class: "winhead" },
            h("h3", {
              text: q.title + (done ? " — Completata" : ""),
            }),
            !done
              ? h(
                  "button",
                  {
                    class: "btn " + (isTr ? "primary" : ""),
                    on: {
                      click: () => {
                        L.Quests.track(q.id);
                        UI.closeModal("diary");
                      },
                    },
                  },
                  isTr ? "In corso" : "Segui questa",
                )
              : null,
          ),
          ul,
        ),
      );
    });
    box.appendChild(h("h3", { text: "Stelle di Lumera e decorazioni" }));
    const accs = h("div", { class: "accs" });
    L.ACCESSORIES.forEach((a, i) => {
      const on = s.stars > i;
      accs.appendChild(
        h(
          "div",
          { class: "acc" + (on ? " on" : "") },
          h("img", { src: L.Icons.item("star", 32), alt: "" }),
          h("span", {
            text: on ? a.name : "Stella " + (i + 1) + " (da trovare)",
          }),
        ),
      );
    });
    box.appendChild(accs);
    return box;
  };
  UI.openDiary = () => {
    L.Audio.sfx("click");
    const w = h(
      "div",
      { class: "dim" },
      h(
        "div",
        { class: "card win", role: "dialog", "aria-label": "Diario" },
        h(
          "div",
          { class: "winhead" },
          h("h2", { text: "Diario" }),
          h(
            "button",
            {
              class: "btn round small",
              "aria-label": "Chiudi",
              on: { click: () => UI.closeModal("diary") },
            },
            ico("close"),
          ),
        ),
        diaryBody(),
      ),
    );
    UI.openModal("diary", w);
    focusFirst(w);
  };

  UI.openSettings = (opts) => {
    opts = opts || {};
    L.Audio.sfx("click");
    const s = G().settings;
    const slider = (label, key, min, max, step, fmt) => {
      const out = h("output", { text: fmt(s[key]) });
      const inp = h("input", {
        type: "range",
        min,
        max,
        step,
        value: s[key],
        on: {
          input: () => {
            const v = parseFloat(inp.value);
            out.textContent = fmt(v);
            G().setSetting(key, v);
          },
        },
      });
      return h(
        "div",
        { class: "row" },
        h("span", { class: "lab", text: label }),
        inp,
        out,
      );
    };
    const check = (label, key, onChange, isChecked) => {
      const inp = h("input", {
        type: "checkbox",
        checked: isChecked ? !!isChecked() : !!s[key],
        on: {
          change: () => {
            if (onChange) onChange(inp.checked);
            else G().setSetting(key, inp.checked);
          },
        },
      });
      return h(
        "label",
        { class: "row check" },
        inp,
        h("span", { class: "lab", text: label }),
      );
    };
    const body = h(
      "div",
      { class: "winbody" },
      h("h3", { text: "Suoni e voce" }),
      slider("Musica", "music", 0, 1, 0.05, (v) =>
        Math.round(v * 100) + "%",
      ),
      slider("Effetti", "sfx", 0, 1, 0.05, (v) =>
        Math.round(v * 100) + "%",
      ),
      slider("Voce", "voice", 0, 1, 0.05, (v) =>
        Math.round(v * 100) + "%",
      ),
      slider("Velocità voce", "speed", 0.7, 1.3, 0.05, (v) =>
        v.toFixed(2) + "×",
      ),
      check("Leggi da solo", "autoRead"),
      h("h3", { text: "Testo e lettura" }),
      check("Sottotitoli", "subtitles"),
      check(
        "Testo grande",
        "size",
        (on) => G().setSetting("size", on ? "large" : "normal"),
        () => s.size === "large",
      ),
      h(
        "div",
        { class: "row" },
        h("span", { class: "lab", text: "Carattere" }),
        h(
          "select",
          {
            on: {
              change: (e) => G().setSetting("font", e.target.value),
            },
          },
          [
            ["lexend", "Lexend"],
            ["atkinson", "Atkinson Hyperlegible"],
            ["andika", "Andika"],
            ["system", "Predefinito"],
          ].map((o) =>
            h(
              "option",
              { value: o[0], selected: s.font === o[0] },
              o[1],
            ),
          ),
        ),
      ),
      opts.inGame ? h("h3", { text: "Difficoltà" }) : null,
      opts.inGame
        ? h("p", { class: "muted", text: L.T.diffNote })
        : null,
      opts.inGame ? diffChooser(() => G().level(), G().setLevel) : null,
      opts.inGame ? h("h3", { text: "Aiuti" }) : null,
      opts.inGame
        ? check("Mostra dove andare", "guide", (on) => {
            G().setSetting("guide", on);
            L.emit("quest");
          })
        : null,
    );
    const w = h(
      "div",
      { class: "dim" },
      h(
        "div",
        {
          class: "card win",
          role: "dialog",
          "aria-label": L.T.settings,
        },
        h(
          "div",
          { class: "winhead" },
          h("h2", { text: L.T.settings }),
          h(
            "button",
            {
              class: "btn round small",
              "aria-label": "Chiudi",
              on: { click: () => UI.closeModal("settings") },
            },
            ico("close"),
          ),
        ),
        body,
      ),
    );
    UI.openModal("settings", w, { onClose: () => L.Audio.stopVoice() });
    focusFirst(w);
  };

  UI.openPause = () => {
    L.Audio.sfx("click");
    const w = h(
      "div",
      { class: "dim" },
      h(
        "div",
        { class: "card small center", role: "dialog", "aria-label": "Pausa" },
        h("h2", { text: "Pausa" }),
        h(
          "button",
          {
            class: "btn primary big",
            on: { click: () => UI.closeModal("pause") },
          },
          h("span", { text: "Riprendi" }),
        ),
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                UI.closeModal("pause");
                UI.openWiki();
              },
            },
          },
          ico("book"),
          h("span", { text: L.T.wiki }),
        ),
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                UI.closeModal("pause");
                UI.openSettings({ inGame: true });
              },
            },
          },
          ico("gear"),
          h("span", { text: L.T.settings }),
        ),
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                G().save();
                UI.closeModal("pause");
                UI.toTitle();
              },
            },
          },
          h("span", { text: "Torna al menu" }),
        ),
      ),
    );
    UI.openModal("pause", w);
    focusFirst(w);
  };

  const diffChooser = (currentFn, pickFn) => {
    const box = h("div", { class: "levels" });
    const paint = () => {
      box.innerHTML = "";
      L.LEVELS.forEach((lv) => {
        const p = L.PROFILES[lv];
        box.appendChild(
          h(
            "button",
            {
              class: "btn choice" + (currentFn() === lv ? " sel" : ""),
              on: {
                click: () => {
                  L.Audio.sfx("click");
                  pickFn(lv);
                  paint();
                },
              },
            },
            h("strong", { text: p.name }),
            h("span", { text: p.desc }),
          ),
        );
      });
    };
    paint();
    return box;
  };

  UI.showTitle = () => {
    UI.closeAll();
    hud.style.display = "none";
    L.World.ready = false;
    L.Audio.music(null);
    const has = G().hasSave();
    const box = h(
      "div",
      { class: "titlebox" },
      h("h1", { text: L.T.title }),
      h("p", { class: "sub", text: L.T.subtitle }),
      h(
        "div",
        { class: "menu" },
        has
          ? h(
              "button",
              {
                class: "btn primary big",
                on: { click: () => UI.continueGame() },
              },
              ico("next"),
              h("span", { text: L.T.cont }),
            )
          : null,
        h(
          "button",
          {
            class: "btn " + (has ? "" : "primary") + " big",
            on: {
              click: () =>
                has ? confirmRestart() : showAge(null),
            },
          },
          h("span", { text: L.T.newGame }),
        ),
        h(
          "button",
          { class: "btn", on: { click: () => UI.openWiki() } },
          ico("book"),
          h("span", { text: L.T.wiki }),
        ),
        h(
          "button",
          { class: "btn", on: { click: () => UI.openSettings() } },
          ico("gear"),
          h("span", { text: L.T.settings }),
        ),
      ),
    );
    const el = h("div", { class: "titlescreen" }, box);
    UI.openModal("title", el, { closable: false });
    focusFirst(el);
  };

  const confirmRestart = () => {
    L.Audio.sfx("click");
    const box = h(
      "div",
      { class: "titlebox" },
      h("h1", { class: "q", text: L.T.confirmRestart }),
      h(
        "div",
        { class: "menu" },
        h(
          "button",
          {
            class: "btn primary big",
            on: { click: () => showAge(null) },
          },
          h("span", { text: L.T.yesRestart }),
        ),
        h(
          "button",
          { class: "btn", on: { click: () => UI.showTitle() } },
          h("span", { text: L.T.noBack }),
        ),
      ),
    );
    const el = h("div", { class: "titlescreen" }, box);
    UI.openModal("title", el, {
      closable: false,
    });
    focusFirst(el);
  };

  const showAge = (back) => {
    L.Audio.sfx("click");
    const box = h(
      "div",
      { class: "titlebox" },
      h("h1", { class: "q", text: L.T.ageQ }),
      h(
        "div",
        { class: "choices" },
        Object.keys(L.AGES).map((k) =>
          h(
            "button",
            {
              class: "btn big",
              on: {
                click: () =>
                  showDiff(L.AGES[k].level, k, () => showAge(back)),
              },
            },
            h("span", { text: L.AGES[k].label }),
          ),
        ),
      ),
      h(
        "button",
        {
          class: "btn",
          on: { click: () => (back ? back() : UI.showTitle()) },
        },
        ico("back"),
        h("span", { text: L.T.back }),
      ),
    );
    const el = h("div", { class: "titlescreen" }, box);
    UI.openModal("title", el, {
      closable: false,
    });
    focusFirst(el);
  };

  const showDiff = (suggested, age, back) => {
    L.Audio.sfx("click");
    let chosen = suggested || "esploratore";
    const box = h(
      "div",
      { class: "titlebox wide" },
      h("h1", { class: "q", text: L.T.diffQ }),
      h("p", { class: "sub", text: L.T.diffNote }),
      diffChooser(
        () => chosen,
        (v) => (chosen = v),
      ),
      h(
        "div",
        { class: "menu" },
        h(
          "button",
          {
            class: "btn primary big",
            on: { click: () => startNew(age, chosen) },
          },
          ico("next"),
          h("span", { text: "Inizia l’avventura" }),
        ),
        h(
          "button",
          { class: "btn", on: () => back() },
          ico("back"),
          h("span", { text: L.T.back }),
        ),
      ),
    );
    const el = h("div", { class: "titlescreen" }, box);
    UI.openModal("title", el, {
      closable: false,
    });
    focusFirst(el);
  };

  const startNew = (age, diff) => {
    L.Audio.init();
    L.Audio.sfx("success");
    G().newGame(age, diff);
    enterGame(true);
  };
  UI.continueGame = () => {
    L.Audio.init();
    L.Audio.sfx("click");
    if (!G().load()) {
      showAge(null);
      return;
    }
    enterGame(false);
  };
  UI.toTitle = () => {
    L.Audio.stopVoice();
    UI.showTitle();
  };

  const enterGame = (isNew) => {
    UI.closeAll();
    hud.style.display = "";
    const s = G().state;
    L.Quests.refresh();
    paintHud();
    UI.fade(() => {
      const areaId = L.World.AREAS[s.area] ? s.area : "community";
      L.World.enter(areaId, s.x, s.y);
      if (isNew && !G().flag("intro_seen")) {
        setTimeout(() => UI.dialogue(L.Talk.intro().lines), 220);
      }
    });
  };

  let bagBtn, diaryBtn, objBtn, actBtn, starImgs;
  const paintHud = () => {
    const s = G().state;
    if (!s) return;
    const total = Object.keys(s.inv).reduce(
      (n, k) => n + (s.inv[k] || 0),
      0,
    );
    bagBtn.querySelector(".badge").textContent = total;
    const ob = L.Quests.objective();
    diaryBtn.querySelector(".badge").textContent = ob ? "!" : "";
    diaryBtn.querySelector(".badge").style.display = ob ? "" : "none";
    objBtn.textContent = ob
      ? ob.step.text
      : "Esplora Lumera — tutte le missioni completate!";
    starImgs.forEach((im, i) =>
      im.classList.toggle("off", i >= s.stars),
    );
  };
  let lastActOn = null;
  let lastActLabel = null;
  const paintAct = () => {
    const near = L.World.near;
    const on = !!(near && !L.World.player.busy && !UI.modalOpen());
    const label = on ? near.label : "";
    if (on === lastActOn && label === lastActLabel) return;
    lastActOn = on;
    lastActLabel = label;
    actBtn.classList.toggle("on", on);
    if (on) {
      actBtn.querySelector(".actlabel").textContent = label;
      const ic = actBtn.querySelector(".actico");
      ic.innerHTML = "";
      ic.appendChild(ico(ACT_ICON[label] || "sparkle"));
    }
  };

  UI.init = (root) => {
    app = root;
    screens = L.$("#screens");
    hud = L.$("#hud");
    hud.innerHTML = "";
    hud.className = "hud";
    const b = (name, label, onClick) =>
      h(
        "button",
        {
          class: "btn round hud-btn",
          "aria-label": label,
          on: { click: onClick },
        },
        ico(name),
        h("span", { class: "badge" }),
      );
    const pauseBtn = b("pause", "Pausa", () => UI.openPause());
    const wikiBtn = h(
      "button",
      {
        class: "btn round hud-btn",
        "aria-label": L.T.wiki,
        on: { click: () => UI.openWiki() },
      },
      ico("book"),
    );
    bagBtn = b("bag", "Zaino", () => UI.openBag());
    diaryBtn = b("book", "Diario", () => UI.openDiary());
    starImgs = [0, 1, 2, 3].map((i) =>
      h("img", {
        class: "off",
        src: L.Icons.item("star", 28),
        alt: "Stella " + (i + 1),
      }),
    );
    objBtn = h(
      "button",
      { class: "objbtn", on: { click: () => UI.openDiary() } },
      "",
    );
    actBtn = h(
      "button",
      {
        class: "actbtn",
        "aria-label": "Azione",
        on: { click: () => L.World.act() },
      },
      h("span", { class: "actico" }),
      h("span", { class: "actlabel", text: "Azione" }),
      h("span", { class: "keyhint", text: "SPAZIO" }),
    );
    hud.append(
      h("div", { class: "hud-tl" }, pauseBtn, wikiBtn, bagBtn, diaryBtn),
      h("div", { class: "objective" }, objBtn),
      h("div", { class: "hud-tr" }, h("div", { class: "stars" }, starImgs)),
      h("div", { class: "hud-br" }, actBtn),
    );
    [
      "inv",
      "flag",
      "quest",
      "star",
      "area",
      "level",
      "recipe",
    ].forEach((ev) => L.on(ev, paintHud));
    L.on("act", () => {
      if (dlg) {
        dlg.advance();
        return;
      }
      L.World.act();
    });
    L.on("escape", () => {
      if (dlg) {
        dlg.advance();
        return;
      }
      const top = stack[stack.length - 1];
      if (top && top.closable) UI.closeModal(top.name);
      else if (!stack.length && L.World.ready) UI.openPause();
    });
    setInterval(paintAct, 80);
  };
})();

/* 85-puzzles.js */
(function () {
  "use strict";
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const UI = L.UI;
  const P = (L.Puzzles = {});
  let active = null;

  const speak = (txt, who) => {
    if (L.Audio.supported && G().settings.voice > 0)
      L.Audio.speak(txt, who || "narr");
  };
  const hearBtn = (getText, who) =>
    h(
      "button",
      {
        class: "btn round small",
        "aria-label": "Ascolta",
        on: { click: () => speak(getText(), who) },
      },
      UI.ico("speaker"),
    );

  const potionButton = (id, label, onUse) => {
    const n = G().count(id);
    if (n <= 0) return null;
    return h(
      "button",
      {
        class: "btn magic",
        on: {
          click: () => {
            L.Audio.sfx("pop");
            onUse();
          },
        },
      },
      h("img", {
        src: L.Icons.item(id, 26),
        alt: "",
        style: "width:22px;height:22px",
      }),
      h("span", { text: label + " (" + n + ")" }),
    );
  };

  P.open = (id) => {
    const def = L.PUZZLES[id];
    if (!def) return;
    L.Audio.music("puzzle");
    L.Audio.sfx("click");
    const content = h("div", { class: "pz-content" });
    const msg = h("div", {
      class: "pz-msg",
      role: "status",
      "aria-live": "polite",
    });
    let attempts = 0;
    let hintLevel = 0;
    const prof = () => G().profile();
    const setMsg = (txt, kind) => {
      msg.textContent = txt || "";
      msg.className = "pz-msg " + (kind || "");
      if (txt && G().settings.autoRead) speak(txt, def.speaker);
    };
    const softMsg = (txt, hintTxt) => {
      attempts++;
      L.Audio.sfx("soft");
      if (
        prof().offerHints &&
        attempts >= prof().offerAfter &&
        hintLevel === 0 &&
        hintTxt
      ) {
        hintLevel = 1;
        setMsg(txt + " — " + hintTxt, "hint");
      } else {
        setMsg(txt, "soft");
      }
    };

    const potionRow = h("div", {
      class: "pz-pool",
    });
    let closed = false;
    let pendingT = 0;
    const defer = (fn, ms) => {
      clearTimeout(pendingT);
      pendingT = setTimeout(() => {
        if (!closed) fn();
      }, ms);
    };
    const st = {
      content,
      msg,
      setMsg,
      softMsg,
      attempts: () => attempts,
      hintLevel: () => hintLevel,
      potionRow,
      solved: false,
      busy: false,
      defer,
      refreshPotions: () => {},
      solve: () => {
        if (st.solved) return;
        st.solved = true;
        st.busy = true;
        L.Audio.sfx("success");
        setMsg("Ben fatto! Enigma completato.", "ok");
        defer(() => {
          close();
          if (def.onSolved) def.onSolved();
          if (def.after) {
            const lines = def.after();
            if (lines && lines.length) UI.dialogue(lines);
          }
        }, 700);
      },
    };
    const close = () => {
      if (closed) return;
      closed = true;
      clearTimeout(pendingT);
      L.Audio.stopVoice();
      UI.closeModal("puzzle");
      active = null;
      if (L.World.ready) L.Audio.music("explore");
    };
    const head = h(
      "div",
      { class: "pz-head" },
      h("img", {
        class: "portrait",
        src: L.Icons.portrait(def.speaker),
        alt: "",
      }),
      h("h2", { text: def.title }),
      h(
        "button",
        {
          class: "btn round small",
          "aria-label": "Chiudi",
          on: { click: close },
        },
        UI.ico("close"),
      ),
    );
    const hintBtn = h(
      "button",
      {
        class: "btn",
        on: {
          click: () => {
            hintLevel = Math.min(prof().hintLevels, hintLevel + 1);
            L.Audio.sfx("click");
            st.onHint();
          },
        },
      },
      UI.ico("lightbulb"),
      h("span", { text: "Aiuto" }),
    );
    const foot = h(
      "div",
      { class: "pz-foot" },
      hintBtn,
      h("div", { class: "pz-foot-right" }, potionRow),
    );
    const card = h(
      "div",
      { class: "card pz", role: "dialog", "aria-label": def.title },
      head,
      h("p", { class: "pz-intro", text: def.context }),
      h("p", { class: "pz-instr", text: def.instruction }),
      content,
      msg,
      foot,
    );
    const wrap = h("div", { class: "dim" }, card);
    active = { def, st, close };

    if (def.type === "syllables") runSyllables(def, st);
    else if (def.type === "orthography") runOrtho(def, st);
    else if (def.type === "narrative") runNarrative(def, st);
    else if (def.type === "rhymes") runRhymes(def, st);
    else if (def.type === "sylpick") runSylpick(def, st);

    st.refreshPotions();
    UI.openModal("puzzle", wrap, { onClose: close });
    if (G().settings.autoRead)
      speak(def.title + ". " + def.context, def.speaker);
  };

  function runSyllables(def, st) {
    const words = def.words().slice(0, G().profile().sylWords);
    let wi = 0;
    let picked = [];
    let pool = [];
    const buildPool = (w) => {
      const dist = L.shuffle(
        Object.keys(L.WORDS)
          .filter((k) => k !== w)
          .flatMap((k) => L.WORDS[k].syl),
      ).slice(0, G().profile().sylDistractors);
      return L.shuffle(
        L.WORDS[w].syl
          .map((s, i) => ({ s, id: i + "_" + s }))
          .concat(dist.map((s, i) => ({ s, id: "d" + i + "_" + s }))),
      );
    };
    const startWord = () => {
      picked = [];
      st.busy = false;
      pool = buildPool(words[wi]);
      st.setMsg("");
      paint();
    };
    const paint = () => {
      const wid = words[wi];
      const info = L.WORDS[wid];
      const slots = h("div", { class: "pz-slots" });
      for (let i = 0; i < info.syl.length; i++) {
        const has = picked[i];
        slots.appendChild(
          h(
            "button",
            {
              class: "slotbox" + (has ? " filled" : ""),
              on: {
                click: () => {
                  if (!has || st.solved) return;
                  L.Audio.sfx("pop");
                  picked.splice(i, 1);
                  paint();
                },
              },
            },
            has ? has.s : "…",
          ),
        );
      }
      const chips = h("div", { class: "pz-pool" });
      const glowId =
        st.hintLevel() >= 1 && picked.length < info.syl.length
          ? (
              pool.find(
                (x) =>
                  x.s === info.syl[picked.length] &&
                  !picked.some((p) => p.id === x.id),
              ) || {}
            ).id
          : null;
      pool.forEach((ch) => {
        const used = picked.some((p) => p.id === ch.id);
        chips.appendChild(
          h(
            "button",
            {
              class:
                "chip" +
                (used ? " used" : "") +
                (ch.id === glowId ? " glow" : ""),
              disabled: used || st.solved || st.busy,
              on: {
                click: () => {
                  if (st.solved || st.busy) return;
                  L.Audio.sfx("pop");
                  picked.push(ch);
                  if (picked.length === info.syl.length) {
                    const got = picked.map((x) => x.s).join("");
                    if (got === info.text) {
                      L.Audio.sfx("collect");
                      if (wi + 1 < words.length) {
                        st.busy = true;
                        st.setMsg(
                          "Bene! Hai formato " + info.text + ".",
                          "ok",
                        );
                        paint();
                        wi++;
                        st.defer(startWord, 650);
                      } else st.solve();
                    } else {
                      st.softMsg(
                        "Hai formato " +
                          got +
                          ". Riprova con le sillabe di " +
                          L.ITEMS[info.item].name +
                          ".",
                        "La prima sillaba è «" + info.syl[0] + "».",
                      );
                      picked = [];
                      paint();
                    }
                  } else paint();
                },
              },
            },
            ch.s,
          ),
        );
      });
      st.content.innerHTML = "";
      st.content.append(
        h(
          "div",
          { class: "pz-clue" },
          h("img", {
            src: L.Icons.item(info.item, 72),
            alt: L.ITEMS[info.item].name,
          }),
          h("div", {
            class: "cluetext",
            text:
              "Ingrediente " +
              (wi + 1) +
              " di " +
              words.length +
              ": " +
              L.ITEMS[info.item].name,
          }),
          hearBtn(
            () => L.ITEMS[info.item].name + ". " + L.ITEMS[info.item].clue,
            def.speaker,
          ),
        ),
        slots,
        chips,
      );
    };
    st.onHint = () => {
      const info = L.WORDS[words[wi]];
      st.setMsg(
        st.hintLevel() === 1
          ? "La prima sillaba è «" + info.syl[0] + "»."
          : "Le sillabe in ordine sono: " + info.syl.join(" - ") + ".",
        "hint",
      );
      paint();
    };
    st.refreshPotions = () => {
      st.potionRow.innerHTML = "";
      const b = potionButton(
        "frizzante",
        "Bollicine magiche",
        () => {
          if (st.solved || st.busy) return;
          const info = L.WORDS[words[wi]];
          if (picked.length < info.syl.length) {
            const targetSyl = info.syl[picked.length];
            const cand = pool.find(
              (x) =>
                x.s === targetSyl && !picked.some((p) => p.id === x.id),
            );
            if (cand) {
              G().remove("frizzante", 1);
              picked.push(cand);
              st.refreshPotions();
              if (picked.length === info.syl.length) {
                if (wi + 1 < words.length) {
                  wi++;
                  startWord();
                } else st.solve();
              } else paint();
            }
          }
        },
      );
      if (b) st.potionRow.appendChild(b);
    };
    startWord();
  }

  function runOrtho(def, st) {
    const gaps = def.gapOrder.slice(0, G().profile().gaps);
    const ans = {};
    const optCache = {};
    gaps.forEach((k) => {
      const g = def.gaps[k];
      optCache[k] = L.shuffle(
        [g.ans].concat(
          g.opts.filter((o) => o !== g.ans).slice(0, G().profile().gapOptions - 1),
        ),
      );
    });
    let cur = gaps[0];
    const doneCount = () =>
      gaps.filter((k) => ans[k] === def.gaps[k].ans).length;
    const paint = () => {
      const letter = h("div", { class: "pz-letter" });
      def.lines.forEach((line) => {
        const p = h("p", { class: "ln" });
        line.forEach((seg) => {
          if (typeof seg === "string") p.appendChild(document.createTextNode(seg));
          else if (seg.g) {
            if (!gaps.includes(seg.g)) {
              const g = def.gaps[seg.g];
              p.appendChild(
                document.createTextNode(g.pre + g.ans + g.post),
              );
              return;
            }
            const g = def.gaps[seg.g];
            const val = ans[seg.g];
            const ok = val === g.ans;
            const btn = h(
              "button",
              {
                class:
                  "gapword" +
                  (cur === seg.g ? " sel" : "") +
                  (ok ? " done" : ""),
                on: {
                  click: () => {
                    cur = seg.g;
                    L.Audio.sfx("click");
                    paint();
                  },
                },
              },
              h("span", { text: g.pre }),
              h("span", { class: "hole", text: val || "___" }),
              h("span", { text: g.post }),
            );
            p.appendChild(btn);
          }
        });
        letter.appendChild(p);
      });
      const g = def.gaps[cur];
      const opts = optCache[cur];
      const optRow = h("div", { class: "optrow" });
      opts.forEach((op) => {
        optRow.appendChild(
          h(
            "button",
            {
              class:
                "chip" +
                (ans[cur] === op ? " sel" : "") +
                (st.hintLevel() >= 1 && op === g.ans ? " glow" : ""),
              on: {
                click: () => {
                  ans[cur] = op;
                  if (op === g.ans) {
                    L.Audio.sfx("collect");
                    const next = gaps.find((k) => ans[k] !== def.gaps[k].ans);
                    if (next) {
                      cur = next;
                      st.setMsg(
                        "Bene! Ora tocca a «" +
                          def.gaps[next].say +
                          "».",
                        "ok",
                      );
                    } else st.solve();
                  } else {
                    st.softMsg(
                      "Prova un’altra opzione per «" + g.say + "».",
                      g.rule,
                    );
                  }
                  paint();
                },
              },
            },
            op,
          ),
        );
      });
      st.content.innerHTML = "";
      st.content.append(
        letter,
        h(
          "div",
          { class: "optlabel" },
          h("span", {
            text: "Parola scelta: «" + g.say + "» (" + doneCount() + "/" + gaps.length + ")",
          }),
          hearBtn(() => g.say + ". " + g.rule, def.speaker),
        ),
        optRow,
      );
    };
    st.onHint = () => {
      const g = def.gaps[cur];
      st.setMsg(g.rule, "hint");
      paint();
    };
    st.refreshPotions = () => {
      st.potionRow.innerHTML = "";
      const b = potionButton("profumata", "Guida profumata", () => {
        const g = def.gaps[cur];
        G().remove("profumata", 1);
        ans[cur] = g.ans;
        st.refreshPotions();
        const next = gaps.find((k) => ans[k] !== def.gaps[k].ans);
        if (next) {
          cur = next;
          paint();
        } else {
          paint();
          st.solve();
        }
      });
      if (b) st.potionRow.appendChild(b);
    };
    paint();
  }

  function runNarrative(def, st) {
    const prof = G().profile();
    const ids = def.byLevel[G().level()] || def.byLevel.esploratore;
    const rightCards = ids.map((id) => def.cards.find((c) => c.id === id));
    const extras = (def.extra || []).slice(0, prof.storyExtra);
    const pool = L.shuffle(rightCards.concat(extras));
    let picked = [];
    const paint = () => {
      const story = h("div", { class: "pz-story" });
      for (let i = 0; i < rightCards.length; i++) {
        const c = picked[i];
        story.appendChild(
          h(
            "div",
            { class: "sslot" },
            h("span", { class: "num", text: String(i + 1) }),
            c
              ? h(
                  "div",
                  {
                    class: "scard",
                    style: "flex:1",
                    on: {
                      click: () => {
                        if (st.solved) return;
                        picked = picked.slice(0, i);
                        L.Audio.sfx("pop");
                        paint();
                      },
                    },
                  },
                  h("img", { src: L.Icons.story(c.icon), alt: "" }),
                  h("span", { class: "ctext", text: c.text }),
                )
              : h("div", {
                  class: "empty",
                  text: "Scegli la carta numero " + (i + 1),
                }),
          ),
        );
      }
      const nextRight = rightCards[picked.length];
      const cardsEl = h("div", { class: "pz-cards" });
      pool.forEach((c) => {
        const used = picked.some((p) => p.id === c.id);
        if (used) return;
        const glow = st.hintLevel() >= 1 && nextRight && nextRight.id === c.id;
        cardsEl.appendChild(
          h(
            "div",
            { class: "scard" + (glow ? " glow" : "") },
            h(
              "button",
              {
                class: "cardbtn",
                disabled: st.solved,
                on: {
                  click: () => {
                    const exp = rightCards[picked.length];
                    if (exp && c.id === exp.id) {
                      L.Audio.sfx("collect");
                      picked.push(c);
                      if (picked.length === rightCards.length) st.solve();
                      else {
                        st.setMsg(
                          "Bene! Ora cerca il passo " +
                            (picked.length + 1) +
                            ".",
                          "ok",
                        );
                        paint();
                      }
                    } else {
                      st.softMsg(
                        "Non è questo il momento giusto. Riprova!",
                        exp ? "Prova a cercare: " + exp.text : "",
                      );
                    }
                  },
                },
              },
              h("img", { src: L.Icons.story(c.icon), alt: "" }),
              h("span", { class: "ctext", text: c.text }),
            ),
            hearBtn(() => c.text, def.speaker),
          ),
        );
      });
      st.content.innerHTML = "";
      st.content.append(story, cardsEl);
    };
    st.onHint = () => {
      const exp = rightCards[picked.length];
      if (exp)
        st.setMsg("Il prossimo passo è: «" + exp.text + "».", "hint");
      paint();
    };
    st.refreshPotions = () => {
      st.potionRow.innerHTML = "";
      const b = potionButton("luminosa", "Luce sulla storia", () => {
        const exp = rightCards[picked.length];
        if (!exp) return;
        G().remove("luminosa", 1);
        picked.push(exp);
        st.refreshPotions();
        if (picked.length === rightCards.length) st.solve();
        else paint();
      });
      if (b) st.potionRow.appendChild(b);
    };
    paint();
  }

  function runRhymes(def, st) {
    const rounds = def.rounds.slice(0, G().profile().rhymeRounds);
    const optCache = rounds.map((r) =>
      L.shuffle(
        [r.ans].concat(
          r.opts.filter((o) => o !== r.ans).slice(0, G().profile().rhymeOptions - 1),
        ),
      ),
    );
    let ri = 0;
    const paint = () => {
      const r = rounds[ri];
      const opts = optCache[ri];
      const pool = h("div", { class: "pz-pool" });
      opts.forEach((w) => {
        pool.appendChild(
          h(
            "button",
            {
              class:
                "chip" + (st.hintLevel() >= 1 && w === r.ans ? " glow" : ""),
              disabled: st.solved || st.busy,
              on: {
                click: () => {
                  if (st.solved || st.busy) return;
                  if (w === r.ans) {
                    L.Audio.sfx("collect");
                    if (ri + 1 < rounds.length) {
                      st.busy = true;
                      st.setMsg(
                        "Bravissimo! «" +
                          r.prompt +
                          "» e «" +
                          w +
                          "» fanno rima!",
                        "ok",
                      );
                      paint();
                      ri++;
                      st.defer(() => {
                        st.busy = false;
                        st.setMsg("");
                        paint();
                      }, 650);
                    } else st.solve();
                  } else {
                    st.softMsg(
                      "«" + w + "» non fa rima con «" + r.prompt + "».",
                      r.hint,
                    );
                    paint();
                  }
                },
              },
            },
            w,
          ),
        );
      });
      st.content.innerHTML = "";
      st.content.append(
        h(
          "div",
          { class: "pz-clue" },
          h("img", { src: L.Icons.story(r.icon), alt: "" }),
          h("div", {
            class: "cluetext",
            text:
              "Turno " + (ri + 1) + "/" + rounds.length + " — " + r.clue,
          }),
          hearBtn(() => r.clue + " " + r.hint, def.speaker),
        ),
        pool,
      );
    };
    st.onHint = () => {
      st.setMsg(rounds[ri].hint, "hint");
      paint();
    };
    st.refreshPotions = () => {
      st.potionRow.innerHTML = "";
      const b = potionButton("luminosa", "Illumina la rima", () => {
        if (st.solved || st.busy) return;
        G().remove("luminosa", 1);
        st.refreshPotions();
        if (ri + 1 < rounds.length) {
          ri++;
          st.setMsg("");
          paint();
        } else st.solve();
      });
      if (b) st.potionRow.appendChild(b);
    };
    paint();
  }

  function runSylpick(def, st) {
    const items = def.items.slice(0, G().profile().sylWords);
    const optCache = items.map((it) =>
      L.shuffle(
        [it.ans].concat(
          it.opts.filter((o) => o !== it.ans).slice(0, G().profile().sylDistractors + 1),
        ),
      ),
    );
    let idx = 0;
    const paint = () => {
      const it = items[idx];
      const opts = optCache[idx];
      const slots = h(
        "div",
        { class: "pz-slots" },
        h("button", { class: "slotbox", text: "___" }),
        h("button", { class: "slotbox filled", text: it.rest }),
      );
      const pool = h("div", { class: "pz-pool" });
      opts.forEach((s) => {
        pool.appendChild(
          h(
            "button",
            {
              class:
                "chip" + (st.hintLevel() >= 1 && s === it.ans ? " glow" : ""),
              disabled: st.solved || st.busy,
              on: {
                click: () => {
                  if (st.solved || st.busy) return;
                  if (s === it.ans) {
                    L.Audio.sfx("collect");
                    if (idx + 1 < items.length) {
                      st.busy = true;
                      st.setMsg(
                        "Perfetto! La parola è «" + it.full + "».",
                        "ok",
                      );
                      paint();
                      idx++;
                      st.defer(() => {
                        st.busy = false;
                        st.setMsg("");
                        paint();
                      }, 650);
                    } else st.solve();
                  } else {
                    st.softMsg(
                      "Prova un’altra sillaba iniziale per formare «" +
                        it.full +
                        "».",
                      "La sillaba giusta è «" + it.ans + "».",
                    );
                    paint();
                  }
                },
              },
            },
            s,
          ),
        );
      });
      st.content.innerHTML = "";
      st.content.append(
        h(
          "div",
          { class: "pz-clue" },
          h("img", { src: L.Icons.item(it.item, 72), alt: "" }),
          h("div", {
            class: "cluetext",
            text:
              "Parola " +
              (idx + 1) +
              " di " +
              items.length +
              ": completa __" +
              it.rest,
          }),
          hearBtn(() => it.full, def.speaker),
        ),
        slots,
        pool,
      );
    };
    st.onHint = () => {
      st.setMsg(
        "La sillaba iniziale è «" + items[idx].ans + "».",
        "hint",
      );
      paint();
    };
    st.refreshPotions = () => {
      st.potionRow.innerHTML = "";
      const b = potionButton("frizzante", "Bollicine magiche", () => {
        if (st.solved || st.busy) return;
        G().remove("frizzante", 1);
        st.refreshPotions();
        if (idx + 1 < items.length) {
          idx++;
          st.setMsg("");
          paint();
        } else st.solve();
      });
      if (b) st.potionRow.appendChild(b);
    };
    paint();
  }
})();

/* 88-workshop.js */
(function () {
  "use strict";
  const L = window.L;
  const h = L.h;
  const G = () => L.Game;
  const UI = L.UI;
  const WS = (L.Workshop = {});

  WS.open = () => {
    L.Audio.sfx("click");
    const known = Object.keys(G().state.recipes || {});
    let chosen = known.includes("frizzante")
      ? "frizzante"
      : known[0] || "frizzante";
    let stepIdx = 0;
    let progress = 0;
    let timer = null;
    let holding = false;

    const stopTimer = () => {
      clearInterval(timer);
      timer = null;
      holding = false;
    };
    const close = () => {
      stopTimer();
      UI.closeModal("workshop");
    };

    const listEl = h("div");
    const reqEl = h("div", { class: "ws-req" });
    const msgEl = h("div", { class: "ws-msg" });
    const startBtn = h(
      "button",
      {
        class: "btn primary big",
        on: {
          click: () => {
            if (!G().ingredientsReady(chosen)) {
              msgEl.textContent =
                "Ti mancano ancora alcuni ingredienti!";
              L.Audio.sfx("soft");
              return;
            }
            const reqs = G().variant(chosen).ingredients;
            Object.keys(reqs).forEach((id) =>
              G().remove(id, reqs[id]),
            );
            stepIdx = 0;
            progress = 0;
            L.Audio.sfx("collect");
            paintStep();
          },
        },
      },
      UI.ico("flask"),
      h("span", { text: "Prepara la miscela" }),
    );

    const dotsEl = h("div", { class: "dots" });
    const stepTextEl = h("div", { class: "ws-steptext" });
    const barFill = h("i");
    let stepBtn = h(
      "button",
      { class: "btn primary big stepbtn" },
      "",
    );

    const prepView = h(
      "div",
      null,
      h("p", {
        class: "muted",
        text: "Scegli una ricetta e raccogli gli ingredienti necessari.",
      }),
      listEl,
      reqEl,
      msgEl,
      h("div", { class: "ws-act" }, startBtn),
    );
    const craftView = h(
      "div",
      null,
      dotsEl,
      stepTextEl,
      h("div", { class: "bar" }, barFill),
      h(
        "div",
        { class: "ws-act" },
        stepBtn,
        h(
          "button",
          {
            class: "btn",
            on: {
              click: () => {
                stopTimer();
                paintPrep();
              },
            },
          },
          "Annulla",
        ),
      ),
    );

    const paintPrep = () => {
      stopTimer();
      prepView.style.display = "";
      craftView.style.display = "none";
      listEl.innerHTML = "";
      Object.keys(L.RECIPES).forEach((rid) => {
        const r = L.RECIPES[rid];
        const unlocked = !!G().state.recipes[rid];
        const ready = unlocked && G().ingredientsReady(rid);
        listEl.appendChild(
          h(
            "button",
            {
              class:
                "btn recipe-btn" + (chosen === rid ? " sel" : ""),
              disabled: !unlocked,
              on: {
                click: () => {
                  chosen = rid;
                  msgEl.textContent = "";
                  L.Audio.sfx("click");
                  paintPrep();
                },
              },
            },
            h("img", {
              src: L.Icons.item(r.result, 42),
              alt: "",
              style: "width:40px;height:40px",
            }),
            h(
              "div",
              { class: "rtxt" },
              h("strong", {
                text: unlocked
                  ? r.name
                  : "Ricetta da scoprire (" + r.name + ")",
              }),
              h("span", {
                class: "muted",
                text: unlocked
                  ? r.desc
                  : "Parla con gli abitanti per impararla.",
              }),
            ),
            ready ? h("span", { class: "tag", text: "Pronta" }) : null,
          ),
        );
      });
      if (!G().state.recipes[chosen]) {
        const first = Object.keys(L.RECIPES).find(
          (k) => G().state.recipes[k],
        );
        if (first) chosen = first;
      }
      const v = G().variant(chosen);
      reqEl.innerHTML = "";
      Object.keys(v.ingredients).forEach((id) => {
        const need = v.ingredients[id];
        const have = G().count(id);
        const ok = have >= need;
        reqEl.appendChild(
          h(
            "div",
            { class: "reqrow" + (ok ? " ok" : "") },
            h("img", {
              src: L.Icons.item(id, 32),
              alt: "",
              style: "width:28px;height:28px",
            }),
            h("span", {
              text: L.ITEMS[id].name + ": " + have + " / " + need,
            }),
          ),
        );
      });
      startBtn.disabled =
        !G().state.recipes[chosen] || !G().ingredientsReady(chosen);
    };

    const advanceStep = () => {
      stopTimer();
      const steps = G().variant(chosen).steps;
      if (stepIdx + 1 < steps.length) {
        stepIdx++;
        progress = 0;
        L.Audio.sfx("collect");
        paintStep();
      } else {
        const res = L.RECIPES[chosen].result;
        G().add(res, 1);
        L.Audio.sfx("success");
        close();
        UI.toast(res, L.RECIPES[chosen].effect);
      }
    };

    const paintStep = () => {
      stopTimer();
      prepView.style.display = "none";
      craftView.style.display = "";
      const steps = G().variant(chosen).steps;
      const st = L.STEPS[steps[stepIdx]];
      dotsEl.innerHTML = "";
      steps.forEach((_, i) =>
        dotsEl.appendChild(
          h("i", { class: i <= stepIdx ? "on" : "" }),
        ),
      );
      stepTextEl.textContent = st.text;
      barFill.style.width = Math.round(progress * 100) + "%";

      const newBtn = stepBtn.cloneNode(false);
      newBtn.textContent = st.name;
      stepBtn.parentNode.replaceChild(newBtn, stepBtn);
      stepBtn = newBtn;

      if (st.taps) {
        let taps = 0;
        newBtn.addEventListener("click", () => {
          taps++;
          progress = taps / st.taps;
          barFill.style.width = Math.round(progress * 100) + "%";
          L.Audio.sfx("pop");
          if (taps >= st.taps) advanceStep();
        });
      } else if (st.hold) {
        const startHold = () => {
          if (holding) return;
          holding = true;
          const t0 = performance.now() - progress * st.hold;
          timer = setInterval(() => {
            progress = L.clamp((performance.now() - t0) / st.hold, 0, 1);
            barFill.style.width = Math.round(progress * 100) + "%";
            if (Math.random() < 0.35) L.Audio.sfx("pop");
            if (progress >= 1) advanceStep();
          }, 50);
        };
        const endHold = () => {
          holding = false;
          clearInterval(timer);
          timer = null;
        };
        newBtn.addEventListener("pointerdown", startHold);
        newBtn.addEventListener("pointerup", endHold);
        newBtn.addEventListener("pointerleave", endHold);
        newBtn.addEventListener("pointercancel", endHold);
      } else if (st.wait) {
        newBtn.disabled = true;
        const t0 = performance.now();
        timer = setInterval(() => {
          progress = L.clamp((performance.now() - t0) / st.wait, 0, 1);
          barFill.style.width = Math.round(progress * 100) + "%";
          if (progress >= 1) advanceStep();
        }, 50);
      }
    };

    const wrap = h(
      "div",
      { class: "dim" },
      h(
        "div",
        {
          class: "card ws-card",
          role: "dialog",
          "aria-label": "Officina delle miscele",
        },
        h(
          "div",
          { class: "winhead" },
          h(
            "div",
            { class: "ws-title" },
            h("img", {
              src: L.Icons.item("frizzante", 36),
              alt: "",
              style: "width:32px;height:32px",
            }),
            h("h2", { text: "Officina delle miscele" }),
          ),
          h(
            "button",
            {
              class: "btn round small",
              "aria-label": "Chiudi",
              on: { click: close },
            },
            UI.ico("close"),
          ),
        ),
        prepView,
        craftView,
      ),
    );
    paintPrep();
    UI.openModal("workshop", wrap, { onClose: stopTimer });
  };
})();

/* 90-main.js */
(function () {
  "use strict";
  const L = window.L;
  const G = L.Game;

  const starCount = () => (G.state ? G.state.stars : 0);
  const starTitles = {
    1: "Prima Stella di Lumera!",
    2: "Seconda Stella di Lumera!",
    3: "Terza Stella di Lumera!",
    4: "Quarta Stella di Lumera!",
  };
  let lastStars = 0;

  const checkStars = () => {
    if (!G.state) return;
    if (G.flag("talked_rio") && !G.flag("star_rio")) {
      G.setFlag("star_rio");
      L.Rewards.star(
        starTitles[starCount() + 1] || "Nuova Stella!",
        "Hai aiutato Rio a tornare a Lumera.",
      );
      return;
    }
    if (
      G.flag("picked_perla") &&
      G.has("profumata", 1) &&
      !G.flag("star_pearl")
    ) {
      G.setFlag("star_pearl");
      L.Rewards.star(
        starTitles[starCount() + 1] || "Nuova Stella!",
        "Hai trovato la perla e preparato la Miscela Profumata.",
      );
      return;
    }
    if (G.flag("fiocco_found") && !G.flag("star_fiocco")) {
      G.setFlag("star_fiocco");
      L.Rewards.star(
        starTitles[starCount() + 1] || "Nuova Stella!",
        "Hai ritrovato Fiocco nella Foresta delle Alghe.",
      );
      return;
    }
    if (G.flag("vortex_calmed") && !G.flag("star_vortex")) {
      G.setFlag("star_vortex");
      L.Rewards.star(
        starTitles[starCount() + 1] || "Nuova Stella!",
        "Hai illuminato e calmato il vortice della Grotta.",
      );
    }
  };

  L.on("flag", checkStars);
  L.on("inv", checkStars);
  L.on("star", () => {
    lastStars = starCount();
  });

  const boot = () => {
    const stage = L.$("#stage");
    const cv = L.$("#cv");
    G.applySettings();
    L.Render.init(cv);
    L.World.init();
    L.Input.init(stage);
    L.UI.init(L.$("#app"));
    L.UI.showTitle();

    let last = performance.now();
    const start = last;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      if (L.World.ready) {
        L.World.update(dt, L.Input);
        L.Render.frame(dt, t);
      } else {
        L.Render.title(dt, t);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
