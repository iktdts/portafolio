# Installation and operations

The site is a folder of static files (`site/`). Nothing is installed or built: any static file server can serve it, and GitHub Actions publishes it to soymxdev on every push to `main`.

## Prerequisites

| Task | Needs |
|---|---|
| Preview locally | Python 3 (for `http.server` and `scripts/version-assets.py`) or any static file server, and a current browser |
| Deploy | Push access to `iktdts/portafolio` and the `SOYMXDEV_DEPLOY_TOKEN` repository secret |

## Run locally

Serve `site/` over HTTP. Opening `index.html` straight from disk is not enough: the card drawings come from `cartas.svg` through `<use href>`, which browsers block on `file://` URLs.

```bash
cd site
python3 -m http.server 8765
```

Open http://localhost:8765/. Stop the server with Ctrl+C. After renaming or replacing a file, reload with Ctrl+Shift+R so the browser does not keep its cached copy.

## Configuration

There are no environment variables. The few settings live in the code:

| Setting | File | Purpose |
|---|---|---|
| `SITE_DIR`, `DEPLOY_BRANCH` | `.github/workflows/deploy.yml` | Folder that gets published (`site`) and the branch the server serves (`deploy`) |
| `ORDEN` | `site/armandogpt.js` | Markov chain order (2: two words predict the next one) |
| `FIDELIDAD` | `site/armandogpt.js` | Chance per word of following the original line, for the first and second sentence (`[0.93, 0.45]`) |
| `DISPARADORES` | `site/armandogpt.js` | Regex triggers that pick how an answer starts for short or common questions |

## Secrets

| Secret | Used by | Contents / how to get it |
|---|---|---|
| `SOYMXDEV_DEPLOY_TOKEN` | `.github/workflows/deploy.yml`, step "Avisar al portal de soymxdev" | Publishing token shown at https://soymxdev.com/mi-sitio. Set it in the repository under Settings, Secrets and variables, Actions. A new token can be generated on the same page. |

The secret belongs to the GitHub repository, so deleting and recreating the repository loses it. To reset history, force-push to the existing repository instead.

## Deploy

1. If you changed `styles.css`, `armandogpt.js`, `loteria.js`, `efectos.js` or `cartas.svg`, run `python3 scripts/version-assets.py`. soymxdev sits behind Cloudflare, which caches those files for 4 hours while HTML is always fresh; the script stamps `?v=<content hash>` on every reference in `site/*.html`, so a changed file gets a new URL and visitors see it right away.
2. Commit to `main` and push.
3. The "Publicar en soymxdev" workflow copies `site/` into a fresh single-commit `deploy` branch and force-pushes it.
4. It then calls `POST https://soymxdev.com/api/deploy` with the token and the commit SHA; the portal tells the server to publish that branch.
5. Follow the run under the repository's Actions tab and the deploy status at https://soymxdev.com/mi-sitio. The site updates at https://iktdts.soymxdev.com.

The workflow can also be started by hand from the Actions tab (`workflow_dispatch`). `deploy-node.yml.example` is the template's variant for projects with a build step; it is not used here.

## Day to day

- **Change a job or its card:** edit the `<li class="job">` block in `site/experiencia.html`. The card number and year are in `.carta-num`, the drawing is `cartas.svg#<id>`, the verso is the `<figcaption>`.
- **Change a technology card:** the 16 `<button class="carta">` elements in `site/tecnologias.html` carry everything the game reads in `data-num`, `data-icon`, `data-name`, `data-tech` and `data-verso`.
- **Add a drawing:** add a `<symbol id="..." viewBox="0 0 64 64">` to `site/cartas.svg`. Use class `a` for accent strokes and `f` for accent fills. Do not write `--` inside an XML comment there: it makes the whole sprite invalid and every drawing disappears.
- **Teach ArmandoGPT new lines:** add sentences to the `CORPUS` template string in `site/armandogpt.js`, one per line, each ending in `.`, `!` or `?`. Lines that share phrases with existing ones ("en producción", "un viernes", "mi tía") produce the funniest splices. If a common question starts in the wrong place, add a pattern to `DISPARADORES`.
- **Add a function:** append an entry to `FUNCIONES` in `site/armandogpt.js` with `nombre`, `estado` (the joke shown while it runs), `descripcion`, `aplica(q)` and `ejecutar(q)` returning `{ args, resultado, texto, tema }`. `q` arrives lowercased, without accents, keeping digits and `+ - * / ( ) . , $`. Test it from the browser console with `ArmandoGPT.preguntar("...")`.

## Rollback

Revert the commit on `main` and push; the workflow republishes the previous `site/`.
