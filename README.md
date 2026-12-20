# web/

Pyramidev website. Astro 6 (static) + Tailwind 4 + TypeScript strict. Zero framework JS: Astro components plus small inline scripts (menu, theme toggle).

## Commands

| Command | Action |
| --- | --- |
| `npm install` | Install dependencies (Node >= 22.12) |
| `npm run dev` | Dev server |
| `npm run build` | Static build to `dist/` |
| `npm run preview` | Preview the build |
| `npm run check` | `astro check` (types and templates) |
| `npm run build && node --test 'src/**/*.test.mjs'` | FAQ tests (provenance and JSON-LD; run after a build) |

## Brand tokens

`src/styles/global.css` imports `src/styles/brand-tokens.css`, a generated copy of the workspace `brand/tokens.css` (the single source of truth). This site is published from its own public repository, so after changing brand tokens run `scripts/sync-brand.sh` from the private workspace root and commit the result here. Tokens are exposed to Tailwind through `@theme inline` with these utilities: `bg-canvas`, `bg-panel`, `text-fg`, `text-fg-muted`, `border-line`, `border-line-strong`, `bg-brand`, `bg-brand-hover`, `text-on-brand`, `text-link-base`, `bg-ink`. Dark mode follows `[data-theme="dark"]` (toggle) or the system preference.

Fonts: Inter Tight 300/400/500 self-hosted via `@fontsource/inter-tight`.

## Assets

`scripts/generate-assets.py` (Pillow) regenerates `public/logo-*.png`, favicons and the branded `og-image.png` (1200x630: Base Oscura gradient, isotipo watermark, imagotipo and headline in Inter Tight) from `brand/logos/`. The headline needs `pip install fonttools brotli` (to decompress the woff2 into a TTF); without them the OG image falls back to logo-only. TODO(brand): replace PNG logos with SVG once exported from `Logotipo.ai`.

## Dependency notes

`@tailwindcss/vite` is pinned to 4.2.2 and `overrides.vite` to ^7 so a single Vite 7 is used (Astro 6 is on Vite 7; Tailwind 4.3 pulls Vite 8 and breaks the build and `astro check`). Revisit when Astro moves to Vite 8.

## Structure

`src/layouts/BaseLayout.astro` (SEO, OG/Twitter, JSON-LD Organization), `src/components/` (Header, Footer, ThemeToggle, Button, Container, Section, SectionHeader, PageHeader, CtaBand, Watermark, TechMarquee, RiskReducer, `hero/` HeroFabrica and HeroPause, BrowserFrame, PhoneFrame, CaseMockup, `form/` Input, Textarea, Checkbox, Choices, ErrorSummary, BriefFieldInput), `Breadcrumbs`, `ProofBand`, `NotFor`, `src/data/` (services, tech), `src/pages/`. The isotipo watermark uses trimmed copies in `src/assets/brand/`; tech icons come from `simple-icons` (devDependency, inlined at build) plus `src/assets/tech/` (AWS, Azure from the legacy site).

## Site config (`src/data/site.ts`)

One module for contact data and integration hooks. Contact details and the WhatsApp number (floating button, contacto, footer) come from `CONTACT` / `WHATSAPP_URL`.

- `SCHEDULER_URL` (TODO(config)): booking link (Google Calendar appointment page, Cal.com, ...). Empty by default, so every "Agenda una llamada" button goes to `/contacto`. When set, all of them open it in a new tab (`rel="noopener"`).
- `DEMO_URLS` (TODO(config)): demo environments of Ticketax and Livilinq; a «Pruébalo» button appears on the case card and case page only when its URL is set.
- `SAME_AS` (TODO(config)): company profiles for the `sameAs` of the Organization JSON-LD; empty entries are skipped.
- `INDEXNOW_KEY` (TODO(config)): when set, the build publishes `/<key>.txt` (`src/pages/[indexnow].txt.ts`). Steps in `docs/visibilidad-ia.md`.
- `SITE_SCORES` / `PAGESPEED_TARGET`: Lighthouse scores and date shown in «Este sitio es la prueba» (home). Real measurements only; re-measure after each publish.
- `ANALYTICS.cloudflareToken` (TODO(config)): Cloudflare Web Analytics site token, read at build time from `PUBLIC_ANALYTICS_PROVIDER=cloudflare` plus `PUBLIC_ANALYTICS_SITE_ID=<token>` (never committed; set them in the environment of `scripts/publish-web.sh` or the build). Unset by default, so nothing is rendered. When set, `ConsentBanner` writes the cookieless beacon inert and it loads only after the visitor accepts analytics.
- Conversion events (`src/scripts/analytics.ts`): `data-track="<event>"` on a link or button (`track`/`trackLocation` props on `Button`) dispatches a `site:track` DOM event (`schedule_click`, `whatsapp_click`, `call_click`, with `location`) and forwards it to a provider that exposes `track()` (Umami). Cloudflare Web Analytics counts page views only, so with it the events stay local; switching to Umami needs the cookie policy, the privacy notice and the banner updated first.

## Forms and the brief

Never native browser UI: no `<select>` or date inputs (option cards or chips with `form/Choices.astro`), every `<form>` has `novalidate`, and `src/scripts/form-validation.ts` shows inline es-MX messages, `aria-invalid` and an error summary. The brief (`/brief/`) is adaptive and driven by one module, `src/data/brief.ts` (tests in `brief.test.mjs`): step 1 picks a project type (software, integraciones, app, sitio web, equipo de impresión y etiquetas, orientación), step 2 asks only that type's details (follow-ups appear by answer), step 3 offers only coherent goals, and changing the type drops answers that no longer apply with a notice. «¿Cómo prefieres que te contactemos?» decides the required field (`src/scripts/contact-channel.ts`): WhatsApp or Llamada require a 10-digit Mexican phone, Correo requires the e-mail; without JavaScript nothing is enforced and the form asks for at least one. Brief and contact build a WhatsApp message (primary, a real `wa.me` link to `CONTACT.whatsapp`) and offer e-mail as secondary. Every send also posts the lead to `FORM_ENDPOINT`, the «pyramidev-contacto» Cloudflare Worker of the workspace (`workers/contacto-web/`, runbook in the workspace `docs/infrastructure.md`), which e-mails it to hola@; it replaced Formspree. Intent pages link to `/brief/?grupo=<type>`.

Anti-spam (2026-12-14): both forms carry Cloudflare Turnstile (`src/scripts/turnstile.ts`; managed widget, `appearance: interaction-only`, action `contacto`, Spanish, the site's theme) with the public `TURNSTILE_SITE_KEY` of `src/data/site.ts`; the script loads only on `/contacto` and `/brief/`. The token goes with every post as `cf-turnstile-response`; the Worker verifies it (when its secret is set), keeps the honeypot (`_gotcha`) and a per-IP limit, and tags likely spam «[Posible spam]» without dropping it. A rejection shows the Worker's es-MX message. Local check against `wrangler dev`: build with `PUBLIC_FORM_ENDPOINT=http://127.0.0.1:8787/contacto` and Cloudflare's test site key in `PUBLIC_TURNSTILE_SITE_KEY` (`1x00000000000000000000AA` passes, `3x00000000000000000000FF` forces the challenge); never set them for a publish.

## Icons (`scripts/icons.mjs`)

`npm run icons` regenerates `public/favicon.ico` (16 and 32), `favicon.svg` (light and dark isotipo by color scheme), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `site.webmanifest` from the real isotipo in `src/assets/brand/`; commit the results. `apple-touch-icon.png` comes from `scripts/generate-assets.py`.

## Social images (`scripts/og-images.mjs`)

`npm run build` runs `astro build` and then generates one 1200×630 PNG per page in `dist/og/<slug>.png` from its `og:title`: Base Oscura background, the real logotipo and the isotipo watermark (composited, never redrawn), the title in Inter Tight outlined to paths (opentype.js, no system fonts) and colors read from `src/styles/brand-tokens.css`. `BaseLayout` points `og:image` and `twitter:image` to it unless a page passes `ogImage`. The home is the exception: it serves the owner-approved static preview `public/og-inicio-v2.png` (2026-12-20; new file name so WhatsApp's per-URL cache refreshes), outside `/og/`, so the script never regenerates it.

## Effects (`src/scripts/effects.ts`, `src/styles/global.css`)

On by default (owner, 2026-12-08): the «Este sitio es la prueba» scores count up when they enter the viewport (the real value stays in the HTML for screen readers), the «Cuatro pasos» line fills as the section scrolls (scroll-driven animation, IntersectionObserver fallback), and the floating nav is glass (DESIGN.md §6 exception, `--glass-header-*` tokens, solid fallback). Transform and opacity only; nothing animates under reduced motion. TODO(content): the case screenshot scroll on hover (commit 082770c) waits for full-page captures in `scripts/sync-case-shots.mjs`.

## Page checks (`src/checks/pages.test.mjs`)

Every built page: one H1, title, description, canonical, sitemap entry, visible breadcrumbs plus BreadcrumbList (inner pages), no native select or date input, `novalidate`, styled checkboxes and radios, no `transition: all`. Plus the brief, intent pages (brief link), proof band, marquee pause button, «Pruébalo» and `sameAs`.

## AI and search visibility

`docs/visibilidad-ia.md`: Search Console, Bing Webmaster and IndexNow, Google Business Profile and the profiles for `sameAs`.

## Home FAQ and risk reducer (`src/data/faq.ts`)

The home FAQ, its FAQPage JSON-LD, the risk-reducer text (restated by the hero proof chips) and the risk-reducer section (`RISK_ITEMS`, rendered by `RiskReducer.astro`) come from one module. Copy is plain es-MX in the site's «tú» register, two or three short sentences per answer. Each answer declares the facts it uses (figures, named options, legal entity, key commitments), each tied to a key of the workspace `templates/data/terms.json` (source of truth for Pyramidev services) or a repository file. `src/data/faq.test.mjs` checks that every fact equals its source and appears in the answer, that every number in an answer is a declared fact, and that the built JSON-LD matches the rendered FAQ (the source checks are skipped where `terms.json` is absent, as in the public repository). To change an answer, change `terms.json` first. `public/llms.txt` describes Pyramidev with the same facts.

## SEO intent pages (`src/data/intentPages.ts`)

One page per real search, deeper than its `/servicios` section: `/desarrollo-de-software-a-la-medida`, `/desarrollo-de-aplicaciones-web-y-moviles`, `/erp-a-la-medida`, `/integracion-facturacion-cfdi` and `/impresoras-termicas-y-etiquetas-qr`. Each `src/pages/<slug>.astro` renders `IntentPage.astro` with its entry, built from the home's visual system (owner rule: every page keeps the home's design): `hero/IntentHero.astro` is a compact «fábrica viva» band with the breadcrumb inside, WhatsApp first, the page's proof chips (`chips`, short labels from its own copy) and its art (`visual`: the home pipeline with the page's station highlighted and the phone strip, or an `IsoVignette` in the same style: a terminal whose CFDI gets stamped, a thermal printer printing a label with two QR codes); then problem, solution as the home's numbered grid, the dark process band, related cases and pages as the home's service tiles (`ServiceTiles`, light tone), FAQ and the final CTA band. The hero parts (`FabricaScene`, `PipelineStrip`, `ProofChips`, `ServiceTiles`, `HeroPause`, the `iso.ts` kit) are shared with the home, which stays pixel-identical; JSON-LD BreadcrumbList, FAQPage (same text as the rendered FAQ) and Service. `/servicios` («Más a detalle»), the footer («Soluciones») and `public/llms.txt` link every page. Copy uses only brand-kit facts and no figures besides «10 años»; the validated copy and the keyword research live in the private workspace (`marketing/pyramidev/landing/`, `marketing/pyramidev/seo/`). `src/data/intentPages.test.mjs` checks titles, descriptions, canonicals, the single h1, the JSON-LD, word count, the links, the sitemap and that no confidential name or forbidden kit pattern reaches the built pages.

## Navigation and frames

`Header.astro` is a floating, solid nav (no blur) fixed over the page. Pages that open with an always-dark band (home hero, `PageHeader`) pass `overDark`: the nav starts with the dark tokens and switches to the theme surface with a neutral shadow once the band is behind it; other pages get a spacer. On the home the main links follow the section in view (`data-nav-section`); `/servicios` passes `sections` for a second, scrollable row of in-page links. Case screenshots are shown in `BrowserFrame` (address bar with the site's hostname) and `PhoneFrame` (8px radius, flat ink bezel); `CaseMockup` combines a landscape screen with an app screen beside it.

## Home hero («La fábrica viva»)

`src/components/hero/HeroFabrica.astro` (owner approval, 2026-12-05) is an always-dark band with a large isometric production line (idea → diseño → código → prueba → producción) that bleeds past the container on desktop. It has a floor grid, a rear return lane and a thick conveyor. Each station gets its own artifact that pops up when the packet arrives: a note, a wireframe, three code lines, a checklist that ticks green and a live dashboard «En producción». Solid pill labels sit on the stations, and two solid status cards (no glass, no counts) follow the packet. Under the CTA come three proof chips built from site facts, then four service tiles. Phones get a compact horizontal strip of the five stations; the full scene shows from `md` up. The headline keeps its copy and breaks into exactly four lines from `lg` up (`titleLines`).

One motion language: a 12 s cycle, 300 ms pops, the brand easing. Lights, labels and card text switch instantly, never fade, so contrast holds on every frame. Motion is declared only under `prefers-reduced-motion: no-preference`, so the default is the static final scene, and a pause checkbox (`HeroPause.astro`) works without JavaScript. The scene column is top-aligned so the web font reflowing the headline does not shift it (CLS). Copy lives in `src/data/hero.mjs` and is validated in the workspace `marketing/pyramidev/landing/hero-variantes.json` (`check-mkt.mjs`); `src/data/hero.test.mjs` keeps both equal and checks the hero rules (no product or case image, labelled art, tokens only, no confidential names or counts, motion under no-preference).

## Case imagery

Cases accept an optional `images` array (`src` via Astro's `image()` helper, plus es-MX `alt`) in their frontmatter; files live in `src/assets/cases/<slug>/`. Use only product screens with demo data or captures of public sites of authorized clients. Airport and government cases stay anonymous and have no imagery.

### Refreshing case screenshots

`scripts/sync-case-shots.mjs` recaptures the landing and client-site shots (`ticketax/sitio-inicio.png`, `livilinq/web-inicio.png`, `smac/sitio-inicio.png`, `cobaempak/sitio-inicio.png`) at the same path and size (1440x900 viewport, 1x, top of the home page, light theme, reduced motion so animated heroes show their final scene). Cookie banners are declined or hidden; nothing is accepted or submitted. It adds no dependency: it borrows `playwright-core` read-only from `~/congresalia-landing/node_modules` (override with `PLAYWRIGHT_CORE`) and drives the installed Google Chrome (`CHROME_PATH`).

```sh
node scripts/sync-case-shots.mjs --list                    # targets and URLs
node scripts/sync-case-shots.mjs --compare ~/Pyramidev-Archivo/Marca/capturas-web/casos-YYYY-MM
node scripts/sync-case-shots.mjs ticketax                  # one case
TICKETAX_URL=https://ticketax.com/ node scripts/sync-case-shots.mjs ticketax
```

Sources default to the local previews of the newest landings (Ticketax `http://localhost:4936/`, Livilinq `http://localhost:4935/`) and the live client sites (`https://gestoriasmac.com/`, `https://cobaempak.com/`); `TICKETAX_URL`, `LIVILINQ_URL`, `SMAC_URL` and `COBAEMPAK_URL` override them. A capture that differs from the current file in fewer than 0.1 % of its pixels keeps the current file; `--compare` writes an `<id>-antes-despues.png` per case. The Livilinq app screens (`livilinq/app-*.png`, 780x1688, a 390x844 phone at 2x) are not captured by the script: take them from the product's own capture runs with demo data, at that size, and keep the `alt` text in `src/content/cases/livilinq.md` in step.

Release order: product first, then its landing, then this site last, and publish (`scripts/publish-web.sh`) only with the owner's OK. A shot taken from a local landing preview shows what the landing will look like once it is published, so publish the site after the landing.

## Delivery (GitHub Pages)

- CSS is inlined in every page (`build.inlineStylesheets: 'always'`), so the first paint does not wait for a stylesheet request.
- GitHub Pages sets its own `Cache-Control` (short `max-age` plus `ETag`) and cannot serve custom headers, so there is no `_headers` file and no header-based CSP. Built assets under `/_astro/` carry a content hash, so a new deploy never serves stale CSS, JS or images. Do not add a `<meta>` CSP without allowing the form Worker (`FORM_ENDPOINT`), `https://challenges.cloudflare.com` (Turnstile script and frame), the WhatsApp links and the analytics hook in `src/data/site.ts`.
- `public/llms.txt` summarizes the company for language models and links every page of the sitemap; `src/data/delivery.test.mjs` checks it against the built sitemap and checks that no stylesheet is linked.

## Deploy

The site is published from the public repository that serves `www.pyramidev.com.mx` through GitHub Pages:

- Source lives on the `source` branch.
- `.github/workflows/deploy.yml` runs `npm ci`, `npm run check` and `npm run build` on every push to `source`, then publishes `dist/` to `main` (with `CNAME` and `.nojekyll`), which GitHub Pages serves as-is.
- Never commit to `main` by hand; it is overwritten on each deploy.
