// SEO intent pages (odd/tasks/seo-paginas-intencion.md, T2). Run from web/: `npm test` (it builds first).
// 1. Data: 4 to 6 pages with unique slugs, titles (<= 60 chars), descriptions (50-155 chars) and 4 to 6 FAQs.
// 2. Built pages: title, description and canonical are the page's own and unique across the site; one <h1>;
//    BreadcrumbList, FAQPage (equal to the rendered FAQ) and Service JSON-LD; roughly 600-900 words of content.
// 3. Every page is linked from /servicios and from the footer, and is in the sitemap.
// 4. No confidential client name and no forbidden kit pattern in the visible text of the built pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INTENT_PAGES, intentFaqJsonLd } from './intentPages.ts';
import { publishablePrices } from './webPackages.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..', '..');
const distRoot = join(webRoot, 'dist');
const kitPath = join(webRoot, '..', 'marketing', 'kits', 'pyramidev.json');
const SITE = 'https://www.pyramidev.com.mx';
// Always checked, also in the public repository where the kit is absent (workspace CLAUDE.md, client confidentiality).
const CONFIDENTIAL = ['CAME', 'AICM', 'AIFA'];

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27);/g, "'")
    .replace(/&amp;/g, '&');
const stripTags = (s) => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const visibleText = (html) => stripTags(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' '));

const built = (slug) => {
  const path = join(distRoot, slug, 'index.html');
  assert.ok(existsSync(path), `dist/${slug}/index.html missing: run \`npm run build\` first`);
  return readFileSync(path, 'utf8');
};
const meta = (html, attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1];
const title = (html) => decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

const allBuiltPages = () => {
  const out = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f === 'index.html') out.push(p);
    }
  };
  walk(distRoot);
  return out.map((p) => readFileSync(p, 'utf8')).filter((html) => !/http-equiv="refresh"/.test(html));
};

test('there are 4 to 6 intent pages with unique slugs, titles and descriptions within length', () => {
  assert.ok(INTENT_PAGES.length >= 4 && INTENT_PAGES.length <= 6, `${INTENT_PAGES.length} pages`);
  for (const key of ['slug', 'title', 'description', 'h1']) {
    assert.equal(new Set(INTENT_PAGES.map((p) => p[key])).size, INTENT_PAGES.length, `duplicate ${key}`);
  }
  for (const p of INTENT_PAGES) {
    assert.match(p.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `bad slug ${p.slug}`);
    assert.ok(p.title.length <= 60, `${p.slug}: title has ${p.title.length} characters`);
    assert.ok(p.description.length >= 50 && p.description.length <= 155, `${p.slug}: description has ${p.description.length} characters`);
    assert.ok(p.faqs.length >= 4 && p.faqs.length <= 6, `${p.slug}: ${p.faqs.length} FAQs`);
    assert.equal(new Set(p.faqs.map((f) => f.question)).size, p.faqs.length, `${p.slug}: duplicate FAQ question`);
    assert.ok(!/\busted\b/i.test(JSON.stringify(p)), `${p.slug}: usted register`);
  }
});

test('each built page has its own title, description, canonical and Open Graph tags', () => {
  for (const p of INTENT_PAGES) {
    const html = built(p.slug);
    const url = `${SITE}/${p.slug}/`;
    assert.equal(title(html), p.title, `${p.slug}: <title>`);
    assert.equal(decode(meta(html, 'name', 'description') ?? ''), p.description, `${p.slug}: meta description`);
    assert.equal(canonical(html), url, `${p.slug}: canonical`);
    assert.equal(meta(html, 'property', 'og:url'), url, `${p.slug}: og:url`);
    assert.equal(decode(meta(html, 'property', 'og:title') ?? ''), p.title, `${p.slug}: og:title`);
    assert.equal(decode(meta(html, 'property', 'og:description') ?? ''), p.description, `${p.slug}: og:description`);
  }
});

test('titles, descriptions and canonicals are unique across every built page', () => {
  const pages = allBuiltPages();
  for (const [label, get] of [['title', title], ['description', (h) => meta(h, 'name', 'description')], ['canonical', canonical]]) {
    const values = pages.map(get);
    for (const p of INTENT_PAGES) {
      const own = get(built(p.slug));
      assert.equal(values.filter((v) => v === own).length, 1, `${p.slug}: ${label} is shared with another page`);
    }
  }
});

test('each built page has exactly one h1, equal to the page heading', () => {
  for (const p of INTENT_PAGES) {
    const h1s = [...built(p.slug).matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    assert.equal(h1s.length, 1, `${p.slug}: ${h1s.length} h1`);
    assert.equal(stripTags(h1s[0][1]), p.h1);
  }
});

test('each built page has BreadcrumbList, FAQPage and Service JSON-LD consistent with the page', () => {
  for (const p of INTENT_PAGES) {
    const html = built(p.slug);
    const url = `${SITE}/${p.slug}/`;
    const ld = jsonLd(html);
    const one = (type) => {
      const found = ld.filter((d) => d['@type'] === type);
      assert.equal(found.length, 1, `${p.slug}: ${found.length} ${type} blocks`);
      return found[0];
    };
    const org = one('Organization');

    const crumbs = one('BreadcrumbList').itemListElement;
    assert.deepEqual(crumbs.map((c) => c.position), [1, 2, 3]);
    assert.deepEqual(crumbs.map((c) => c.item), [`${SITE}/`, `${SITE}/servicios/`, url]);
    assert.equal(crumbs[2].name, p.breadcrumb);

    const faq = one('FAQPage');
    assert.deepEqual(faq, { '@context': 'https://schema.org', ...intentFaqJsonLd(p) });
    const questions = [...html.matchAll(/<[^>]+data-faq-question[^>]*>([\s\S]*?)<\/span>/g)].map((m) => stripTags(m[1]));
    const answers = [...html.matchAll(/<[^>]+data-faq-answer[^>]*>([\s\S]*?)<\/p>/g)].map((m) => stripTags(m[1]));
    assert.deepEqual(questions, p.faqs.map((f) => f.question), `${p.slug}: rendered questions`);
    assert.deepEqual(answers, p.faqs.map((f) => f.answer), `${p.slug}: rendered answers`);
    assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), p.faqs.map((f) => [f.question, f.answer]));

    const service = one('Service');
    assert.equal(service.url, url);
    assert.equal(service.name, p.serviceName);
    assert.equal(service.description, p.description);
    assert.equal(service.provider.name, org.name);
    assert.equal(service.provider.url, org.url);
    assert.equal(service.areaServed.identifier, 'MX');
  }
});

test('each built page carries roughly 600 to 900 words of its own content', () => {
  for (const p of INTENT_PAGES) {
    const main = built(p.slug).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const words = visibleText(main).split(' ').filter((w) => /\p{L}/u.test(w)).length;
    assert.ok(words >= 600 && words <= 1000, `${p.slug}: ${words} words in <main>`);
  }
});

test('every intent page is linked from /servicios, from the footer and is in the sitemap', () => {
  const servicios = readFileSync(join(distRoot, 'servicios', 'index.html'), 'utf8');
  const home = readFileSync(join(distRoot, 'index.html'), 'utf8');
  const footer = home.slice(home.lastIndexOf('<footer'));
  const sitemap = readdirSync(distRoot)
    .filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .map((f) => readFileSync(join(distRoot, f), 'utf8'))
    .join('');
  for (const p of INTENT_PAGES) {
    assert.ok(servicios.includes(`href="/${p.slug}"`), `/servicios does not link /${p.slug}`);
    assert.ok(footer.includes(`href="/${p.slug}"`), `the footer does not link /${p.slug}`);
    assert.ok(sitemap.includes(`<loc>${SITE}/${p.slug}/</loc>`), `the sitemap does not list /${p.slug}/`);
  }
});

const PRICE_PAGE = 'paginas-web-y-landing-pages';
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Removes the catalog prices («$5,000», «+40 % del precio del paquete») and their «MXN» unit; anything left is a typed price.
const stripCatalogPrices = (s) =>
  publishablePrices()
    .sort((a, b) => b.length - a.length)
    .reduce((acc, price) => acc.replace(new RegExp(`${escapeRe(price)}(?!\\d)(\\s*MXN)?`, 'g'), ' '), s);

test('no confidential client name and no forbidden kit pattern in the built pages', () => {
  const kit = existsSync(kitPath) ? JSON.parse(readFileSync(kitPath, 'utf8')) : { forbidden: [] };
  const forbidden = kit.forbidden.map((f) => ({ re: new RegExp(f.pattern, 'iu'), reason: f.reason }));
  for (const p of INTENT_PAGES) {
    const html = built(p.slug);
    const text = visibleText(html);
    // JSON-LD and meta tags are read by search engines, so they are checked too.
    const ldAndMeta = jsonLd(html).map((d) => JSON.stringify(d)).join(' ') + ' ' + title(html) + ' ' + meta(html, 'name', 'description');
    for (const raw of [text, ldAndMeta]) {
      // Kit price_exceptions (owner 2026-12-09): only the web-sites page may print prices, and only the catalog's.
      const haystack = p.slug === PRICE_PAGE ? stripCatalogPrices(raw) : raw;
      for (const name of CONFIDENTIAL) assert.ok(!new RegExp(`(?<![\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, 'u').test(haystack), `${p.slug}: confidential name ${name}`);
      for (const f of forbidden) assert.ok(!f.re.test(haystack), `${p.slug}: forbidden pattern ${f.re} (${f.reason}): «${haystack.match(f.re)?.[0]}»`);
    }
  }
});

// Redesign on the home's visual system (owner rule, 2026-12-05): compact «fábrica viva» hero with the
// breadcrumb inside, the page's proof chips and art, and the home's service tiles for cases and related pages.
test('each page opens with the compact fábrica hero: breadcrumb, chips and its art', () => {
  for (const p of INTENT_PAGES) {
    const html = built(p.slug);
    const hero = html.match(/<header data-nav-dark class="hv hf[\s\S]*?<\/header>/)?.[0];
    assert.ok(hero, `${p.slug}: compact hero missing`);
    assert.match(hero, /<nav aria-label="Ruta de navegación"/, `${p.slug}: breadcrumb not inside the hero`);
    assert.match(hero, new RegExp(`aria-current="page">${p.breadcrumb}<`), `${p.slug}: current crumb`);
    const chips = [...hero.matchAll(/<li\b[^>]*class="hf-proof"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => stripTags(m[1]));
    assert.deepEqual(chips, p.chips, `${p.slug}: chips`);
    const art = hero.match(/<svg\b[^>]*class="hf-art[^"]*"[^>]*>/)?.[0];
    assert.ok(art && /role="img"/.test(art) && /aria-label="[^"]{30,}"/.test(art), `${p.slug}: labelled art missing`);
    if (p.visual.kind === 'pipeline') {
      assert.match(hero, /class="is-on"><rect[^>]*class="pill"/, `${p.slug}: highlighted station missing`);
      assert.match(hero, /class="hf-strip md:hidden"/, `${p.slug}: phone strip missing`);
    } else {
      assert.ok(art.includes(`aria-label="${p.visual.label}"`), `${p.slug}: vignette label`);
    }
    assert.ok(!/<img\b/.test(hero), `${p.slug}: image in the hero`);
  }
  const printer = built('impresoras-termicas-y-etiquetas-qr').match(/<header data-nav-dark[\s\S]*?<\/header>/)[0];
  assert.equal((printer.match(/class="qr"/g) ?? []).length, 2, 'the printer label carries two QR codes');
});

test('cases and related pages use the home service tiles; chips and art labels are validated copy', () => {
  for (const p of INTENT_PAGES) {
    const html = built(p.slug);
    assert.match(html, /class="[^"]*hf-tiles-light"[\s\S]*?class="hf-tile"/, `${p.slug}: service tiles missing`);
    for (const r of p.related) assert.match(html, new RegExp(`<a href="/${r}" class="hf-tile"`), `${p.slug}: related tile to ${r}`);
    const copyPath = join(webRoot, '..', 'marketing', 'pyramidev', 'landing', `${p.slug}.json`);
    if (!existsSync(copyPath)) continue;
    const texts = JSON.parse(readFileSync(copyPath, 'utf8')).map((e) => e.text).join('\n');
    for (const c of p.chips) assert.ok(texts.includes(c), `${p.slug}: chip «${c}» not in the validated copy`);
    if (p.visual.kind !== 'pipeline') assert.ok(texts.includes(p.visual.label), `${p.slug}: art label not in the validated copy`);
  }
});
