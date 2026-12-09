#!/usr/bin/env node
// Refreshes the case screenshots in src/assets/cases/ from the newest version
// of each source (product landing preview or authorized client site).
//
// Release order: product -> its landing -> this site last -> publish with the
// owner's OK. Run this script only after the landings show the newest product.
//
// No dependency is added to this package: playwright-core is borrowed
// read-only from another local checkout and drives the installed Google Chrome.
//
//   node scripts/sync-case-shots.mjs                 # every case
//   node scripts/sync-case-shots.mjs ticketax smac   # only these shots
//   node scripts/sync-case-shots.mjs --out /tmp/x    # write elsewhere (dry run)
//   node scripts/sync-case-shots.mjs --list          # print the targets
//   node scripts/sync-case-shots.mjs --compare ~/Pyramidev-Archivo/Marca/capturas-web/casos-YYYY-MM
//                    # also writes <id>-antes-despues.png (current vs new) there
//
// A new capture that differs from the current image in fewer than 0.1 % of its
// pixels (font antialiasing, a counter mid-tick) keeps the current file, so the
// repository only changes when the source really changed.
//
// Environment overrides:
//   PLAYWRIGHT_CORE  path to a playwright-core package
//                    (default ~/congresalia-landing/node_modules/playwright-core)
//   CHROME_PATH      Chrome executable (default: the installed Google Chrome)
//   TICKETAX_URL     Ticketax landing (default http://localhost:4936/, the local
//                    preview of the newest landing; use https://ticketax.com/
//                    once it is published)
//   LIVILINQ_URL     Livilinq landing (default http://localhost:4935/)
//   SMAC_URL         default https://gestoriasmac.com/
//   COBAEMPAK_URL    default https://cobaempak.com/
//
// The Livilinq app screens (livilinq/app-*.png) are not captured here: they come
// from the product's own capture runs with demo data (see web/README.md).

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const defaultOut = resolve(here, '../src/assets/cases');

// Same size and crop as the images already in the cases: desktop viewport,
// 1440x900 CSS px at 1x, top of the home page.
const VIEWPORT = { width: 1440, height: 900 };
// Share of changed pixels below which the current image is kept.
const UNCHANGED_MAX = 0.001;

export const TARGETS = [
  {
    id: 'ticketax',
    file: 'ticketax/sitio-inicio.png',
    url: process.env.TICKETAX_URL ?? 'http://localhost:4936/',
  },
  {
    id: 'livilinq',
    file: 'livilinq/web-inicio.png',
    url: process.env.LIVILINQ_URL ?? 'http://localhost:4935/',
  },
  {
    id: 'smac',
    file: 'smac/sitio-inicio.png',
    url: process.env.SMAC_URL ?? 'https://gestoriasmac.com/',
  },
  {
    id: 'cobaempak',
    file: 'cobaempak/sitio-inicio.png',
    url: process.env.COBAEMPAK_URL ?? 'https://cobaempak.com/',
  },
];

// Cookie banners: decline (essential only) when the site offers it; otherwise
// hide the banner. Never accept, never submit a form.
const DECLINE_LABELS = /^(rechazar|rechazar todo|solo (las )?esenciales|solo necesarias|s[oó]lo necesarias|no aceptar|decline|reject( all)?)$/i;
const BANNER_SELECTORS = [
  '[id*="cookie" i]',
  '[class*="cookie" i]',
  '[id*="consent" i]',
  '[class*="consent" i]',
  '[aria-label*="cookie" i]',
];

function parseArgs(argv) {
  const args = { out: defaultOut, compare: null, only: [], list: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out') args.out = resolve(argv[++i]);
    else if (a === '--compare') args.compare = resolve(argv[++i]);
    else if (a === '--list') args.list = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else args.only.push(a);
  }
  return args;
}

function loadPlaywright() {
  const pkg = process.env.PLAYWRIGHT_CORE ?? join(homedir(), 'congresalia-landing/node_modules/playwright-core');
  if (!existsSync(join(pkg, 'package.json'))) {
    throw new Error(`playwright-core not found at ${pkg}. Set PLAYWRIGHT_CORE to a local playwright-core package.`);
  }
  const require = createRequire(join(pkg, 'package.json'));
  return require(pkg);
}

function chromePath() {
  const p = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (!existsSync(p)) throw new Error(`Chrome not found at ${p}. Set CHROME_PATH.`);
  return p;
}

async function settle(page) {
  // Decline cookies if a decline button exists.
  await page.evaluate((source) => {
    const re = new RegExp(source, 'i');
    const button = [...document.querySelectorAll('button, [role="button"]')].find(
      (el) => re.test((el.textContent ?? '').trim()) && el.getClientRects().length > 0,
    );
    if (button) button.click();
  }, DECLINE_LABELS.source);
  // Hide whatever banner is left, plus chat widgets floating over the page.
  await page.addStyleTag({
    content: `${BANNER_SELECTORS.join(',')}{visibility:hidden!important}
      *,*::before,*::after{caret-color:transparent!important}`,
  });
  await page.evaluate(() => document.fonts.ready);
  // Lazy images above the fold.
  await page.evaluate(async () => {
    const imgs = [...document.images].filter((img) => img.getBoundingClientRect().top < window.innerHeight);
    const loads = imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
    // Hidden lazy images never load: cap the wait.
    await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 5000))]);
  });
  // Let entrance motion finish on its last frame.
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollTo(0, 0));
}

// Pixel diff and a labelled side-by-side image, drawn on a canvas in the same
// browser (no image library needed in Node).
async function compareShots(browser, before, after, title) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      async ({ a, b, title }) => {
        const load = (src) => new Promise((ok, ko) => {
          const img = new Image();
          img.onload = () => ok(img);
          img.onerror = ko;
          img.src = src;
        });
        const [ia, ib] = await Promise.all([load(a), load(b)]);
        const pixels = (img) => {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        let changed = 1;
        if (ia.width === ib.width && ia.height === ib.height) {
          const pa = pixels(ia);
          const pb = pixels(ib);
          let n = 0;
          for (let i = 0; i < pa.length; i += 4) {
            if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 48) n += 1;
          }
          changed = n / (ia.width * ia.height);
        }
        const gap = 32;
        const head = 64;
        const c = document.createElement('canvas');
        c.width = ia.width + ib.width + gap * 3;
        c.height = Math.max(ia.height, ib.height) + head + gap;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#f4f5f7';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#1b1b2f';
        ctx.font = '600 24px -apple-system, Helvetica, Arial, sans-serif';
        ctx.fillText(`${title} · Antes`, gap, 42);
        ctx.fillText(`Después · ${(changed * 100).toFixed(2)} % de píxeles distintos`, gap * 2 + ia.width, 42);
        ctx.drawImage(ia, gap, head);
        ctx.drawImage(ib, gap * 2 + ia.width, head);
        return { changed, png: c.toDataURL('image/png').split(',')[1] };
      },
      {
        a: `data:image/png;base64,${before.toString('base64')}`,
        b: `data:image/png;base64,${after.toString('base64')}`,
        title,
      },
    );
  } finally {
    await page.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/sync-case-shots.mjs [--out dir] [--compare dir] [--list] [id ...]');
    console.log(`ids: ${TARGETS.map((t) => t.id).join(', ')}`);
    return;
  }
  const targets = args.only.length ? TARGETS.filter((t) => args.only.includes(t.id)) : TARGETS;
  const unknown = args.only.filter((id) => !TARGETS.some((t) => t.id === id));
  if (unknown.length) throw new Error(`Unknown case id(s): ${unknown.join(', ')}`);
  if (args.list) {
    for (const t of targets) console.log(`${t.id}\t${t.url}\t${t.file}`);
    return;
  }

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
  let failed = 0;
  try {
    for (const t of targets) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: 1,
        bypassCSP: true, // lets the banner-hiding style apply on sites with a strict CSP
        colorScheme: 'light',
        reducedMotion: 'reduce', // heroes render their static final scene
        locale: 'es-MX',
        timezoneId: 'America/Mexico_City',
      });
      const page = await context.newPage();
      const dest = join(args.out, t.file);
      const current = join(defaultOut, t.file);
      try {
        const res = await page.goto(t.url, { waitUntil: 'networkidle', timeout: 60_000 });
        if (!res || !res.ok()) throw new Error(`HTTP ${res?.status() ?? 'no response'}`);
        await settle(page);
        const shot = await page.screenshot({ fullPage: false, animations: 'disabled' });
        let verdict = 'new';
        if (existsSync(current)) {
          const before = readFileSync(current);
          const { changed, png } = await compareShots(browser, before, shot, t.id);
          verdict = changed < UNCHANGED_MAX ? 'unchanged' : 'changed';
          verdict += ` (${(changed * 100).toFixed(2)} % px)`;
          if (args.compare) {
            mkdirSync(args.compare, { recursive: true });
            writeFileSync(join(args.compare, `${t.id}-antes-despues.png`), Buffer.from(png, 'base64'));
          }
          if (changed < UNCHANGED_MAX && dest === current) {
            console.log(`ok   ${t.id}\t${verdict}, kept ${current}`);
            continue;
          }
        }
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, shot);
        console.log(`ok   ${t.id}\t${verdict}: ${t.url} -> ${dest}`);
      } catch (err) {
        failed += 1;
        console.error(`FAIL ${t.id}\t${t.url}: ${err.message}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
