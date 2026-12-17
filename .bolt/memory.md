# Project memory

## Product intent & audience

- "Parole in gioco": landing/informative site for an educational video game set in the marine world of Lumilla.
- Target audience: children 8–13 with dyslexia; content must be simple, direct, low-visual-fatigue.
- Site is informational/playable-links only (no backend, no database); games open in new tabs (`target="_blank"`).
- Sections: hero with main game, grid of six minigames, "Come funziona", "Chi siamo" (placeholder text for future updates).
- README documents how to add games, edit texts, and change styles.

## Brand personality & voice

- Friendly, playful, reassuring; child-appropriate Italian copy.
- Mascot: Pyro the octopus; user can recolor Pyro (pink, light blue, yellow).

## Visual design & UX direction

- Underwater theme faithful to a concept image used in the hero.
- Gentle, fluid animations (scroll-reveal, micro-interactions); avoid flashing/distracting effects; respect reduced-motion preferences.
- Clear, well-spaced navbar with section links and the accessibility toolbar.
- Accessibility toolbar (always reachable): font-size A+/A− with good line-height/letter-spacing; font switcher (Predefinito, Lexend, Atkinson Hyperlegible, Andika via Google Fonts); palettes:
  - Backgrounds: warm cream `#F7F3E8` (default), sand `#F3EFE2`, soft sage `#EAF1EB`, dusty blue `#EBF1F6`
  - Text: graphite `#23272A` (default), warm dark brown `#2E2924`
- Text-to-speech via Web Speech API with most natural Italian voice; play/pause/stop controls.
- Responsive; Tailwind classes, lucide-react icons, `@/` path alias for modules.

## Decisions, constraints & rationale

- Framework is vite-react; single React page, with README as the guide for manual edits.
- Each game is a self-contained static bundle in its own folder under `public/games/`, keeping the classic three-file structure (`index.html`, `style.css`, `app.js`).
- Main game confirmed: **Lumera — Lypo e gli Amici del Mare**, located at `public/games/game1/`; the hero's "Gioca ora" button opens it in a new tab.
- The six-minigame grid is intentionally kept ready/empty pending the other games the user will share; each will follow the same folder structure.
- No backend: preferences persisted in browser localStorage; no credentials/tokens involved — keep any future secrets in secure storage only.
- Accessibility features are first-class requirements; any new UI must preserve them.
- Dependencies kept minimal; unused icon imports removed.

## Open questions & assumptions

- URLs for the six minigames are pending; user will share them next to be wired into the grid.
- "Chi siamo" content is placeholder pending client copy.
- TTS voice quality depends on each device's available Italian voices.
- Concept image fidelity is assumed from the attached asset already in the project.