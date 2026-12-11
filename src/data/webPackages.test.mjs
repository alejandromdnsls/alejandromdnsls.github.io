// Website packages on /paginas-web-y-landing-pages (owner decision 2026-12-09). Run from web/: `npm test` (it builds first).
// 1. src/data/web-packages.json equals the workspace source of truth templates/data/web-packages.json (when present;
//    the public repository has only web/).
// 2. The built page shows «Desde <cheapest price> MXN + IVA», every package with its catalog price and every extra with
//    its catalog price label; Landing Express states what it excludes.
// 3. No other page of the site prints a price (kit price_exceptions: website packages, this page only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WEB_PACKAGES, cheapestPackage, fromPriceLabel, mxn0 } from './webPackages.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..', '..');
const dist = join(webRoot, 'dist');
const source = join(webRoot, '..', 'templates', 'data', 'web-packages.json');
const SLUG = 'paginas-web-y-landing-pages';

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&amp;/g, '&');
const visible = (html) =>
  decode(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const page = () => {
  const path = join(dist, SLUG, 'index.html');
  assert.ok(existsSync(path), `dist/${SLUG}/index.html missing: run \`npm run build\` first`);
  return readFileSync(path, 'utf8');
};

test('the site copy of the catalog equals templates/data/web-packages.json', { skip: !existsSync(source) && 'public repository: no templates/' }, () => {
  assert.deepEqual(WEB_PACKAGES, JSON.parse(readFileSync(source, 'utf8')));
});

test('the «desde» price is the cheapest package of the catalog', () => {
  const min = Math.min(...WEB_PACKAGES.packages.map((p) => p.price));
  assert.equal(cheapestPackage().price, min);
  assert.equal(fromPriceLabel(), `Desde ${mxn0(min)} MXN + IVA`);
  assert.equal(mxn0(5000), '$5,000');
  assert.equal(mxn0(15000), '$15,000');
});

test('the built page shows the «desde» price, every package with its price and every extra with its price label', () => {
  const html = page();
  const text = visible(html);
  assert.ok(text.includes(fromPriceLabel()), 'the «desde» price is missing');
  const block = html.match(/<section\b[^>]*data-web-packages[\s\S]*?<\/section>/)?.[0];
  assert.ok(block, 'packages section missing');
  for (const p of WEB_PACKAGES.packages) {
    const card = block.match(new RegExp(`<li\\b[^>]*data-package="${p.id}"[^>]*>([\\s\\S]*?)</li>\\s*(?=<li\\b[^>]*data-package|</ol>)`))?.[1];
    assert.ok(card, `card of ${p.id} missing`);
    assert.match(card, new RegExp(`data-price[^>]*>\\${mxn0(p.price)}<`), `${p.id}: price is not the catalog price`);
    assert.ok(visible(card).includes(p.name), `${p.id}: name`);
  }
  const order = [...block.matchAll(/data-package="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, [...WEB_PACKAGES.packages].sort((a, b) => a.price - b.price).map((p) => p.id), 'cards go from the cheapest');
  const blockText = visible(block);
  for (const e of WEB_PACKAGES.extras) {
    assert.ok(blockText.includes(e.name), `extra ${e.name} missing`);
    assert.ok(blockText.includes(e.price_label), `extra ${e.id}: price label missing`);
  }
  const le = WEB_PACKAGES.packages.find((p) => p.id === 'landing_express');
  assert.match(blockText, new RegExp(`No incluye: ${le.excludes.join(' ni ')}`));
  assert.ok(text.includes('a tu nombre'), 'domain and hosting in the client name');
});

test('the page links the brief for websites and WhatsApp with the site message', () => {
  const html = page();
  assert.ok(html.includes('href="/brief/?grupo=sitio"'), 'brief link');
  assert.ok(html.includes(encodeURIComponent('Hola, vengo de pyramidev.com.mx:')), 'WhatsApp message');
});

test('no other page of the site prints a price', () => {
  const walk = (dir, out = []) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p, out);
      else if (f === 'index.html') out.push(p);
    }
    return out;
  };
  for (const file of walk(dist)) {
    const path = relative(dist, file).split(sep).join('/');
    if (path === `${SLUG}/index.html`) continue;
    const m = visible(readFileSync(file, 'utf8')).match(/\$\s?\d[\d,.]*|\bMXN\b/);
    assert.ok(!m, `${path} prints a price: «${m?.[0]}»`);
  }
});
