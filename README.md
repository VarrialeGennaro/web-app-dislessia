# Parole in gioco

Landing page educativa ambientata nel mondo marino di Lumylla, pensata per ragazze e ragazzi dagli 8 ai 13 anni con un’attenzione speciale alla dislessia.

## Struttura del progetto

Il progetto usa Vite e React. Per mantenere il codice semplice da aggiornare, la pagina è divisa in tre responsabilità:

- `index.html`: contiene le informazioni di base della pagina e i collegamenti ai font ad alta leggibilità.
- `src/index.css`: contiene palette, layout responsive, animazioni leggere, stati hover e regole di accessibilità visiva.
- `src/App.tsx`: contiene i testi, le sezioni della pagina, l’elenco dei giochi, i controlli di accessibilità, Lypo e il lettore vocale.
- `public/media-generation-concept-landing-pyro-chiara-0-d2fce168-3578-4db7-96e6-3e2cd88dfc25.webp`: immagine concept usata nella sezione principale.
- `public/games/game1/index.html`: gioco principale “Il Regno di Lumylla”, distribuito come pagina autonoma per essere semplice da pubblicare e aprire anche direttamente.

La struttura segue il formato React/Vite del progetto. `src/App.tsx` e `src/index.css` svolgono quindi il ruolo che avrebbero `script.js` e `style.css` in una pagina HTML statica, evitando di duplicare il codice o lasciare file inutilizzati.

## Come aggiungere un gioco

1. Apri `src/App.tsx`.
2. Cerca l’elenco chiamato `games`.
3. Duplica un oggetto esistente e modifica `number`, `title`, `description`, `label`, `href`, `icon`, `accent` e `available`.
4. Usa `available: true` per mostrare “Gioca ora” oppure `available: false` per mostrare “In arrivo”.
5. Sostituisci l’hash di `href` con il percorso della pagina del gioco quando quella pagina sarà pronta. I link hanno già `target="_blank"`, quindi si apriranno in una nuova scheda. Il gioco principale già collegato usa il percorso `/games/game1/index.html`.

<<<<<<< HEAD
Il gioco principale è già collegato al pulsante “Gioca ora” della hero e si trova in `public/games/game1/index.html`. Per aggiungere altri giochi, crea una nuova cartella dentro `public/games/`, inserisci la relativa pagina e usa il suo percorso nell’elenco `games`.
=======
Il gioco principale è già collegato al pulsante “Gioca ora” della hero e si trova in `public/games/game1/index.html`. Per aggiungere altri giochi, crea una nuova cartella dentro `public/games/` con gli stessi tre file (`index.html`, `style.css`, `app.js`) e poi usa il relativo percorso nell’elenco `games`.

> > > > > > > cc15ea789914a06ebdd7a5f86b47e956002e625b

Le icone disponibili arrivano da `lucide-react` e possono essere sostituite con un’altra icona già importata o aggiunta all’inizio di `src/App.tsx`.

## Come modificare i testi

I testi principali sono scritti direttamente in `src/App.tsx`. Cerca il titolo o la frase da modificare e aggiorna solo il testo tra i tag. Per aggiungere una nuova sezione, inserisci un nuovo blocco `<section>` dentro il `<main>` e aggiungi un collegamento nella navigazione se necessario.

## Come cambiare colori e stili

Le variabili principali sono all’inizio di `src/index.css`:

- `--ink`: blu scuro dei titoli.
- `--blue`: azzurro principale.
- `--green`: verde dei pulsanti attivi.
- `--orange` e `--yellow`: colori di supporto.
- `--line` e `--shadow`: bordi e ombre.

Le quattro alternative di sfondo e i due colori del testo sono definite nelle costanti di `src/App.tsx` e nelle classi `background-*` e `text-*` di `src/index.css`. Se modifichi un colore, controlla sempre che il testo resti ben visibile.

## Accessibilità inclusa

- Dimensione del testo A- / A+ con tre livelli.
- Font Predefinito, Lexend, Atkinson Hyperlegible e Andika.
- Sfondi crema, avorio/sabbia, salvia e azzurro polvere.
- Testo grafite o marrone scuro caldo.
- Lettore vocale con avvio, pausa/riprendi e stop tramite Web Speech API.
- Preferenze salvate automaticamente nel `localStorage` del browser.
- Supporto a tastiera, link per saltare al contenuto e rispetto della preferenza di movimento ridotto.

Se il dispositivo non dispone di una voce italiana, il lettore vocale usa la voce predefinita del browser mantenendo la lingua italiana impostata.

