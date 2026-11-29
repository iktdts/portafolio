# Armando Cadenas Herrera: La Lotería del Dev

Personal portfolio site published at https://iktdts.soymxdev.com, the owner's entry in the MexicoDev Portfolio Challenge. It presents a fictional developer, Armando Cadenas Herrera, as a deck of Lotería cards across three pages: an intro, his work experience and a playable board of the technologies he uses. A small chatbot, ArmandoGPT, answers questions in his voice using Markov chains that run in the browser, with no LLM and no API calls.

## Why

The site doubles as the soymxdev staff test site: it exercises the same template, workflow and portal deploy path that challenge participants use, so problems show up here first. The persona is fictional on purpose. Every job, card and quote is a joke, and the footer says so.

## What it does

- **Three pages, one deck.** `index.html` (carta 01, El Herrero), `experiencia.html` (cartas 02 to 06, one per job) and `tecnologias.html` (cartas 07 to 22). Each card has a line drawing and a rhymed "verso" in the style a Lotería caller would shout.
- **Playable tabla.** On the technologies page, "Cantar carta" calls a random card and its verso; tapping a card drops a frijolito on it. Marking all 16 rains frijolitos and opens a "¡Lotería!" dialog.
- **ArmandoGPT.** An order 2 Markov chain trained on 802 lines (about 11,900 words, 2,480 of them different) written in Armando's voice, two thirds about everyday Mexican life and one third about work. It picks an opening sentence that matches the question (41 regex triggers, then keyword scoring weighted by rarity), follows the original line closely for the first sentence and lets the chain wander in the second, which is where the jokes come from. Answers stream word by word as they are generated, with a Detener button to cut them off. It lives inline on the intro page and as a floating button on the other two.
- **Function calls.** For 19 kinds of question ArmandoGPT calls a local function instead of improvising, and shows the call the way an LLM shows a tool call: `ƒ dias_para_quincena()`, a joke status while it runs ("preguntándole a Recursos Humanos… no contestan…"), the JSON result, then the answer. The functions tell the time and date, count days to the quincena, Navidad or the next Friday, convert pesos to tamales and minutes to ahoritas, do arithmetic, sing a Lotería card, flip a coin, roll a die, recommend a taco, give the weather according to mom, read the horoscope, invent a luchador name, build an excuse, define Mexican slang, crack a fortune cookie, choose between two options and list themselves. Suggestions that trigger a function carry an ƒ badge; after the first question the suggestions fold into an Ideas button, and Nuevo chat starts over.
- **Visual effects.** On a first visit the intro deals a deck of card backs that fans out and flips to reveal El Herrero; the hero's hammer strikes the anvil every few seconds (and on click) with canvas sparks; cards tilt in 3D toward the cursor with a holographic sheen; a papel picado strip sways under the header; on Experiencia each job card flips from its Lotería back as it scrolls into view. All of it lives in `efectos.js`, uses no libraries and stays still with reduced motion.
- **Cross-page view transitions.** The fanned card decks on the intro page morph into the hero of the page they link to, using CSS `@view-transition` only.
- **Accessible by default.** Skip link, labelled navigation, `aria-pressed` cards, a live region for the caller and the chat, visible focus rings, and `prefers-reduced-motion` turns off transitions, scroll reveals and the typing effect.

## Design

The look follows the xAI-inspired `DESIGN.md` from VoltAgent/awesome-design-md: near-black canvas `#0a0a0a`, white outline pill buttons, Inter at weight 400 with negative tracking for display text, uppercase Geist Mono for labels, flat 8 px cards with hairline borders and no shadows. The sunset, dusk and breeze accents from that palette color the card drawings, the frijolitos and the "¡Lotería!" headline.

## Tech stack

- **Frontend:** hand-written HTML, CSS and vanilla JavaScript, no build step and no dependencies. Inter and Geist Mono are self-hosted as WOFF2; all 22 card drawings live in one SVG sprite.
- **Chatbot:** JavaScript port of the method in PhantomInsights/comments-generator (MIT), extended for Spanish.
- **Hosting:** soymxdev member hosting (Coolify behind Traefik), fed by a GitHub Actions workflow that publishes `site/` to a `deploy` branch and notifies the portal.
- **Tests:** none automated; changes are checked in a browser at desktop and phone widths.

## Documentation

- [docs/INSTALLATION.md](docs/INSTALLATION.md): previewing locally, the deploy workflow and its secret, and how to edit cards and the chatbot corpus.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): file layout, how the tabla and ArmandoGPT work, the deploy flow and the design decisions.
