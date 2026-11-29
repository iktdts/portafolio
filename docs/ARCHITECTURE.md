# Architecture

Three static HTML pages share one stylesheet, one SVG sprite and two small scripts. There is no server code: the browser does everything, including the chatbot. GitHub Actions turns the `site/` folder into a `deploy` branch that the soymxdev server serves at https://iktdts.soymxdev.com.

```mermaid
flowchart LR
  dev[push to main] --> gha[GitHub Actions: deploy.yml]
  gha -->|force-push site/ as single commit| deploy[(branch deploy)]
  gha -->|POST /api/deploy + token| portal[soymxdev portal]
  portal -->|publish branch| server[Coolify + Traefik]
  server --> visitor[visitor browser]
  visitor -->|runs locally| bot[armandogpt.js Markov chain]
  visitor -->|runs locally| game[loteria.js tabla]
```

## Repository layout

```
site/
  index.html          intro: carta 01, "Habla con mi IA" (ArmandoGPT), about, the deck links, contact
  experiencia.html    cartas 02 to 06, one per job
  tecnologias.html    cartas 07 to 22, the playable tabla and the caller panel
  404.html            "La Perdida" card
  styles.css          design tokens, layout, cards, game and chat styles
  cartas.svg          sprite with the 22 card drawings (<symbol> per card)
  loteria.js          tabla game, loaded only by tecnologias.html
  armandogpt.js       ArmandoGPT engine and chat UI, loaded by the three pages
  efectos.js          deal intro, forge sparks, holographic tilt, papel picado and scroll flips
  favicon.svg
  fonts/              inter.woff2 (variable, latin), geist-mono.woff2 (400, latin)
scripts/
  version-assets.py   stamps ?v=<content hash> on CSS/JS/SVG references so Cloudflare's 4-hour cache never serves a stale file
.github/workflows/
  deploy.yml          publishes site/ and notifies the portal
  deploy-node.yml.example   template variant for sites with a build step (unused)
docs/
```

## Components

### Pages and styles

Each page repeats the same header, nav and footer; with three pages, copying the markup was simpler than adding a build step to include it. `styles.css` defines the palette as custom properties on `:root` (canvas `#0a0a0a`, hairline `#212327`, sunset `#ff7a17`, dusk, twilight, breeze) and a single card component, `.carta`, reused at every size: the hero card, the job cards, the fanned decks (`.abanico`), the tabla cells and the caller's card. A card's accent color comes from `--accent`, set by the classes `acc-dusk`, `acc-breeze` and `acc-soft`.

`@view-transition { navigation: auto; }` animates page changes. The header and the two fanned decks carry `view-transition-name`s that also exist on the target page, so the deck on the intro page morphs into the hero of the page it links to. Scroll reveals use `animation-timeline: view()` inside `@supports`, so older browsers just show the content.

### Card drawings

`cartas.svg` holds one `<symbol>` per card on a 64 by 64 grid, drawn as 1.5 px strokes in `currentColor`. Pages reference them with `<svg><use href="cartas.svg#taco"/></svg>`, so the sprite downloads once and is cached. A `<style>` inside the sprite colors elements with class `a` (accent strokes) and `f` (accent fills) from the inherited `--accent` variable.

### Visual effects (`efectos.js`)

- **Papel picado.** Each page ships an empty `.papel-picado` strip with a fixed 52 px height, so filling it never shifts the layout. The script adds one flag per 46 px of width; each flag is a colored span cut out with a CSS mask (an inline SVG path with `fill-rule="evenodd"` holes) and sways with its own animation delay.
- **Forge.** The hero card's drawing is inline SVG (not the sprite) so the hammer group can rotate around the end of its handle. A strike is a 620 ms Web Animations keyframe (raise, slam, settle); at impact a canvas over the drawing spawns 34 to 46 spark streaks with gravity and fade, and the card's glow flares. It strikes on click and every 3.6 s while the card is on screen and the tab is visible; the canvas loop only runs while sparks are alive.
- **Holographic cards.** On devices with a fine pointer, every card except the fanned decks, the caller's copy and chat cards gets class `.tf` and a `.holo` layer. Pointer position sets `--rx`, `--ry` (tilt up to 8 degrees) and the position of a radial highlight plus a pastel band blended with `screen`. Updates are throttled to one per animation frame.
- **Scroll flips.** Job cards get a `.carta-dorso` back face (rotated 180 degrees, `backface-visibility: hidden`) and start with `--flip: 180deg`; an IntersectionObserver removes it at 45% visibility and the card turns over in 0.9 s. Tilt and flip share one transform: `rotateY(calc(var(--flip) + var(--ry)))`.
- **Deal intro.** Once per browser session (`sessionStorage`, guarded with try/catch), on the intro page, 12 card backs animate over the hero card: rise, fan out, gather, the top one turns, and the real card turns in to replace it, followed by a hammer strike. About 1.6 s; it does not cover the headline.

With `prefers-reduced-motion: reduce` the script only fills the papel picado (without the sway, which the global reduced-motion rule stops) and nothing else runs, so no card is ever left face down.

### The tabla (`loteria.js`)

1. On load the script reads the 16 card buttons and shuffles them (Fisher-Yates) into a deck.
2. "Cantar carta" takes the next card, marks it `data-cantada` and renders a copy with its verso in the caller panel, an `aria-live` region.
3. Clicking a card toggles `aria-pressed`, which shows the frijolito through CSS. The counter and progress bar update.
4. When all 16 are pressed, 60 frijolito elements fall for about 4 seconds and the `<dialog id="loteria">` opens with `showModal()`. "Otra partida" resets the board and reshuffles.

Without JavaScript the `.js` class is never added to `<html>`, the game controls stay hidden and the board reads as a plain list of technologies.

### ArmandoGPT (`armandogpt.js`)

A JavaScript port of PhantomInsights/comments-generator (MIT, 2019), credited at the top of the file.

1. **Training.** The 802-line `CORPUS` (about 11,900 words, two thirds everyday life and one third work) is joined into one text and split into words. The model maps each pair of consecutive words to the positions of the words that follow it. Storing positions rather than words lets the generator know where in the original text it is.
2. **Choosing the opening sentence.** The question is folded to lowercase without accents. If it matches one of the 41 `DISPARADORES` regexes (who are you, AI, love life, food, advice, money, health, weekends, life and age, neighbors, travel, parties, TV and karaoke, pets, WhatsApp groups, centering a div, sayings, school, interviews, office, startups, freelancing, the boss, frameworks and cloud, meetings, clients, career advice, remote work, recruiters, hobbies, outages, code review, greetings, work, deploys, family, password, weakness, hiring, technologies, "ahorita"), the answer starts from one of that trigger's sentences, preferring one that shares a word with the question. Otherwise the question loses Spanish stop words and words of two letters or fewer, the rest are cut to 5-letter stems, and every corpus sentence is scored by the stems it contains, weighted by rarity (log of sentences over sentences containing the stem). One of the sentences within 75% of the best score is picked at random. With no match, the answer starts from a fallback line such as "No entendí la pregunta...".
3. **Walking the chain.** From the opening pair, each step looks up the possible next words. If the original next word is among them, it is taken with probability `FIDELIDAD` (0.93 in the first sentence, 0.45 in the second). Otherwise a candidate sharing a stem with the question wins, and failing that, a random one. A dead end jumps to the start of a random sentence. Generation stops after 2 sentences or 45 words, and a repeated 4-word sequence ends the answer: at the last complete sentence if there is one, otherwise with "etcétera, etcétera.".
4. **Function calls.** Before improvising, `elegirFuncion` checks the question against the `FUNCIONES` table (19 entries, checked in order, first match wins; `decidir_por_ti`, which catches any "X o Y" question, is last). Each entry has a `nombre`, a `descripcion`, a funny `estado` shown while it "runs", an `aplica(q)` test and an `ejecutar(q)` that returns `{ args, resultado, texto, tema }`. Questions are normalized with `textoFuncion`, which keeps `+ - * / ( ) . , $` so arithmetic and amounts survive. `calcular` uses a small recursive-descent parser, never `eval`. When a function applies, the answer is its `texto` followed by one improvised sentence seeded with its `tema`.
5. **Streaming.** `generarStream` is a generator that yields each word as soon as it is chosen; `responderStream` wraps it and yields events: one `{ tipo: "funcion" }` (when a function ran) and then `{ tipo: "token" }` per word. Cycle protection is done by lookahead (a word that would repeat a 4-word sequence is skipped), so nothing already sent ever has to be taken back. The UI consumes the stream with a short delay per token, after a random "thinking" label ("calentando el comal…"), and shows a fake stats line at the end ("0 tokens · 0 GPUs · 1 tamal"). While streaming, Enviar becomes Detener (Escape also stops). With reduced motion the delays are skipped.
6. **Console API.** `window.ArmandoGPT` exposes `funciones` (names and descriptions), `stream(pregunta)` (the event generator) and `preguntar(pregunta)` (returns `{ llamada, texto }`).

If the page has `<div id="armandogpt">` (only `index.html`), the chat mounts there, always open. Otherwise the script appends a floating "Pregúntale a ArmandoGPT" button and a 460 by 720 px panel (full screen below 640 px) that closes with Escape. Suggestions show until the first question, then fold into an Ideas button next to the input. Nuevo chat clears the log and restores the suggestions; a turn counter makes any answer still streaming from before the reset drop silently.

## Deploy flow

`deploy.yml` runs on every push to `main` and on manual dispatch. It fails early with instructions if `SOYMXDEV_DEPLOY_TOKEN` is missing, copies `site/` into a temporary directory, commits it as a new orphan `deploy` branch and force-pushes it, so the `deploy` branch never accumulates history. It then calls `POST https://soymxdev.com/api/deploy` with the token and the commit SHA. The portal owns the server side; see the soymxdev project for how it drives Coolify.

## Caching

soymxdev is fronted by Cloudflare. HTML is not cached (`cf-cache-status: DYNAMIC`), but `.css`, `.js` and `.svg` are cached for 4 hours (`max-age=14400`). Every reference to those files in the HTML carries `?v=<first 8 hex of the file's SHA-256>`, written by `scripts/version-assets.py`, so a deploy that changes a file also changes its URL. `loteria.js` builds the caller's card from the same versioned sprite URL the board uses.

## Security

- No forms, cookies, storage or third-party requests: fonts, drawings and scripts are all same-origin.
- Chat input is only ever written with `textContent` and text nodes, never as HTML, so a question cannot inject markup.
- The only secret is the deploy token, held in GitHub Actions secrets and sent only to `soymxdev.com`.
- Contact links point to `armando@example.com`, a reserved example domain, so the fictional persona has no real inbox.

## Testing

| Suite | Location | Covers |
|---|---|---|
| None automated | | Changes are checked by loading the three pages at 1366 px and 390 px widths, watching the console for errors and checking there is no horizontal scroll, playing the tabla to the "¡Lotería!" dialog and asking ArmandoGPT a fixed list of 20 questions |

## Design decisions

- **Why no build step.** The site is about 225 KB in 11 files. Plain files keep the template's `deploy.yml` unchanged and let anyone edit a verso without installing anything.
- **Why self-hosted fonts.** Loading Inter and Geist Mono from Google Fonts would add a third-party connection and a render-blocking stylesheet; the Portfolio Challenge's technical category is half Lighthouse score.
- **Why no animation library.** The effects add one 10 KB script. Web Animations, CSS custom properties and one small canvas cover deal, tilt, flips and sparks without a dependency or a build step.
- **Why one SVG sprite.** 22 drawings referenced with `<use>` cost one cached request instead of 22, and the drawings inherit color from CSS.
- **Why Markov chains instead of an LLM.** A static site cannot hold an API key, and the joke is that the "AI" is a chain built by someone named Armando Cadenas. The scoring, triggers and fidelity settings were added after a 20-question test where plain prefix matching answered only about 12 on topic; with them all 20 were on topic in that run.
- **Why the persona's name.** "Armando Cadenas" reads as "putting together chains"; Herrera is a common surname that also means blacksmith.

## Limitations

- ArmandoGPT has no memory: each answer depends only on the current question.
- Answers are random, so the same question can land off topic now and then, and with 802 lines long chats still repeat lines now and then.
- View transitions and scroll reveals need a Chromium-based browser or a recent Safari; elsewhere pages change without animation.
- The header, nav and footer are duplicated in the three main HTML files and must be edited in each.
