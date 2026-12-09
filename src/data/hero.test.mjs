// Home hero rules for «La fábrica viva» (owner approval, 2026-12-05). S7, S9: the hero shows Pyramidev's own
// isometric software factory (an original inline SVG), never a product or case image; projects appear only in
// the cases section. Plus the brand, motion, copy and layout rules of this hero. Run from web/: `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_COPY } from './hero.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..');
const htmlPath = join(here, '..', '..', 'dist', 'index.html');
const page = () => {
  assert.ok(existsSync(htmlPath), 'dist/index.html missing: run `npm run build` first');
  return readFileSync(htmlPath, 'utf8');
};
const hero = () => {
  const m = page().match(/<section id="inicio"[\s\S]*?<\/section>/);
  assert.ok(m, 'hero section (#inicio) missing');
  return m[0];
};
const textOf = (html) => html.replace(/<style\b[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const allCss = () => [...page().matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const scene = () => {
  const svg = hero().match(/<svg\b[^>]*class="[^"]*hf-art[^"]*"[^>]*>[\s\S]*?<\/svg>/);
  assert.ok(svg, 'isometric scene missing from the hero');
  return svg[0];
};

// Walks minified or pretty CSS and yields every rule with the stack of at-rules around it.
function* cssRules(css, stack = []) {
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) return;
    const head = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    const body = css.slice(open + 1, j - 1);
    if (head.startsWith('@')) {
      if (!/^@(keyframes|-webkit-keyframes|font-face)/.test(head)) yield* cssRules(body, [...stack, head]);
    } else if (body.includes('{')) {
      yield* cssRules(body, [...stack, head]);
    } else yield { selector: head, body, stack };
    i = j;
  }
}

test('the home renders one hero, with no product or case image, frame or name', () => {
  const html = page();
  assert.equal((html.match(/<section id="inicio"/g) ?? []).length, 1, 'exactly one hero');
  assert.ok(!/<template\b/.test(html), 'leftover hero templates');
  assert.ok(!/data-hero-switch|data-hero-review/.test(html), 'leftover hero switch or review bar');
  const section = hero();
  assert.ok(!/<picture\b|<img\b/.test(section), 'image in the hero');
  assert.ok(!/frame-browser|frame-phone|assets\/cases/.test(section), 'product frame or case asset in the hero');
  assert.ok(!/livilinq|ticketax|smac|cobaempak/i.test(textOf(section)), 'product or client name in the hero');
});

test('the scene is labelled, md-and-up only, with a labelled phone strip; decorative art is hidden', () => {
  const section = hero();
  const svg = scene();
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="[^"]{40,}"/);
  assert.match(svg, /class="[^"]*hidden md:block/);
  const strip = section.match(/<div\b[^>]*class="[^"]*hf-strip[^"]*"[^>]*>/);
  assert.ok(strip, 'phone strip missing');
  assert.match(strip[0], /md:hidden/);
  assert.match(strip[0], /role="img"/);
  assert.match(strip[0], /aria-label="[^"]{20,}"/);
  for (const tag of section.match(/<svg\b[^>]*>/g) ?? []) assert.ok(/role="img"|aria-hidden="true"/.test(tag), `svg neither labelled nor hidden: ${tag}`);
});

test('one artifact per station, labels as pills, two status cards without counts', () => {
  const section = hero();
  for (const a of ['idea', 'diseno', 'codigo', 'prueba', 'produccion']) assert.match(section, new RegExp(`data-artifact="${a}"`), `artifact ${a} missing`);
  assert.equal((section.match(/class="pill"/g) ?? []).length, 5, 'one label pill per station');
  const cards = section.match(/<div\b[^>]*data-status-card[\s\S]*?<\/div>\s*<\/div>/g) ?? [];
  assert.equal(cards.length, 2, 'two floating status cards');
  for (const c of cards) assert.ok(!/\d/.test(textOf(c)), `status card with a number: ${textOf(c)}`);
});

test('the headline keeps its copy and breaks into exactly four lines on desktop', () => {
  assert.equal(HERO_COPY.titleLines.join(' '), HERO_COPY.title);
  assert.equal(HERO_COPY.titleLines.length, 4);
  const h1 = hero().match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  assert.ok(h1, 'no h1');
  assert.equal(textOf(h1[1]).trim(), HERO_COPY.title);
  const lines = [...h1[1].matchAll(/<span class="hf-line"[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(lines, HERO_COPY.titleLines);
  assert.match(allCss(), /@media[^{]*(min-width:\s*1024px|width\s*>=\s*1024px)[^{]*\{\s*\.hf-line\s*\{\s*display:\s*block/);
});

test('proof chips replace the small print and use only site facts', () => {
  const section = hero();
  const chips = [...section.matchAll(/<li\b[^>]*class="hf-proof"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1]).trim());
  assert.deepEqual(chips, ['Pago por etapas aceptadas', 'El código es tuyo al liquidar', 'Más de 10 años desarrollando software']);
  assert.deepEqual(HERO_COPY.fabrica.proof, chips);
});

test('no confidential client name and no forbidden kit pattern in the hero', () => {
  const text = textOf(hero());
  assert.ok(!/\b(CAME|AICM|AIFA)\b|aeropuert/i.test(text), 'confidential or airport mention');
  const kitPath = join(repoRoot, 'marketing', 'kits', 'pyramidev.json');
  if (!existsSync(kitPath)) return;
  for (const f of JSON.parse(readFileSync(kitPath, 'utf8')).forbidden) assert.ok(!new RegExp(f.pattern, 'i').test(text), `forbidden kit pattern ${f.pattern}`);
});

test('markup and styles use brand tokens only, with no gradient text, glow or glass', () => {
  const svg = scene();
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(svg), 'hardcoded hex color in the scene');
  assert.ok(!/\b(fill|stroke)="(?!none|url|currentColor")[^"]+"/.test(hero()), 'inline fill/stroke color');
  assert.ok(Buffer.byteLength(svg) < 60 * 1024, `scene markup is ${Buffer.byteLength(svg)} bytes (limit 60 KB)`);
  for (const { selector, body } of cssRules(allCss())) {
    if (!/\.(hv|hf)-/.test(selector)) continue;
    const clean = body.replace(/in (oklab|oklch|srgb)/g, '').replace(/#0000(?![0-9a-f])/gi, 'transparent');
    assert.ok(!/#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/i.test(clean), `literal color in ${selector}`);
    assert.ok(!/background-clip:\s*text|text-shadow|backdrop-filter|transition:\s*all/.test(body), `banned effect in ${selector}`);
  }
});

test('motion lives only under prefers-reduced-motion: no-preference and can be paused', () => {
  let animated = 0;
  for (const { selector, body, stack } of cssRules(allCss())) {
    if (!/\.(hv|hf)-/.test(selector)) continue;
    const anim = body.match(/animation(-name)?:\s*([^;]+)/);
    if (!anim || /^(none|paused)/.test(anim[2].trim())) continue;
    animated++;
    assert.ok(stack.some((s) => /prefers-reduced-motion:\s*no-preference/.test(s)), `${selector} animates outside no-preference`);
  }
  assert.ok(animated >= 10, 'the hero declares its motion');
  assert.match(hero(), /data-hv-pause/, 'no pause control');
});

test('the hero copy is the validated marketing copy', (t) => {
  const copyPath = join(repoRoot, 'marketing', 'pyramidev', 'landing', 'hero-variantes.json');
  if (!existsSync(copyPath)) return t.skip('marketing copy absent (public site repository)');
  const texts = JSON.parse(readFileSync(copyPath, 'utf8')).map((e) => e.text).join('\n');
  const strings = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : Object.values(v).flatMap(strings));
  for (const s of strings(HERO_COPY)) assert.ok(texts.includes(s), `copy not in hero-variantes.json: «${s}»`);
});
