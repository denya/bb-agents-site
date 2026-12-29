# bb-agents-site

Source of [bb-agents.denyamsk.com](https://bb-agents.denyamsk.com), the landing
page for [Agents](https://github.com/denya/bb-plugin-agents), a free plugin for
BB. The plugin itself lives in its own repository; this one holds only the site.

It is a static page: plain HTML, CSS and a little JavaScript, no framework.
Cloudflare Workers serves the built files as static assets.

The films, the chat and the screenshot show a demo workspace with made-up agents and data.

## Layout

| Path | What it is |
|---|---|
| `src/index.html` | The page. `build.mjs` inlines `styles.css` into it. "What is new" holds exactly the three main updates of the latest versions: a new one replaces the oldest, and the build fails on any other number. |
| `src/releases.html` | `/releases`: what a person can newly do since last week, newest first (owner, 2026-12-29). Fixes, quota, recovery and accounting work and older versions stay in the plugin's CHANGELOG. |
| `src/styles.css`, `src/app.js` | Styles and the small script (films, the scripted chat, the team request, copy buttons, search). |
| `src/f/`, `src/fonts/` | Still pictures of the films, one phone screenshot (780×1688, made-up agents only) and the self-hosted font. |
| `src/v/` | The films: `film` (home page) and `row` (`/releases`), each in a wide and a tall cut. Built from `video/`. |
| `video/` | Source of the films, see [video/README.md](video/README.md). Not part of the site. |
| `src/static/` | Files copied to the site root: `_headers`, `404.html`, `robots.txt`, `sitemap.xml`, icons, `og.png`. |
| `og.html` | Source of the social preview image `og.png`. |
| `build.mjs` | Builds `dist/`. |
| `worker.js` | Answers byte-range requests for `/v/*`: Safari needs them to play video. Everything else is a plain static asset. |
| `wrangler.jsonc` | Cloudflare Worker config: assets from `dist/`, custom domain `bb-agents.denyamsk.com`. |

## Work on it

```sh
bun install
bun run build     # writes dist/
bun run preview   # local server through wrangler
bun run lint      # Biome
```

## Deploy

You need a Cloudflare account with the `denyamsk.com` zone and `wrangler login`.

```sh
bun run deploy    # build, then wrangler deploy
```

This deploys the Worker `bb-agents-landing` and attaches the custom domain from
`wrangler.jsonc`. To deploy under another domain, change `routes` there and the
absolute URLs in `src/index.html`, `src/static/robots.txt` and
`src/static/sitemap.xml`.

## Pushing

Every push goes through `scripts/ci-local.sh` (the same script GitHub Actions runs): privacy (commit identities are GitHub noreply only; no owner value from the local denylist outside `.privacy-allow`), lint and build. `bun install` sets `core.hooksPath` to `.githooks`, whose pre-push hook runs it. `git push --no-verify` is forbidden.
