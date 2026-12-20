// Page checks for every built page. Run from web/: `npm test` (it builds first).
// Rules: one H1, a title, a meta description, a canonical URL that matches the path, an
// entry in the sitemap, visible breadcrumbs with BreadcrumbList JSON-LD (every page but the
// home), no native <select>, `novalidate` on every form, custom-styled checkboxes and
// radios, and never `transition: all`. Then the specific checks of the brief, the service
// pages, the proof band, the floating WhatsApp button, the tools marquee and sameAs.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTACT, FORM_ENDPOINT, TURNSTILE_SITE_KEY, HOURS, NEXT_STEPS, RESPONSE_TIME, DEMO_URLS, SAME_AS, SITE_SCORES, PAGESPEED_TARGET, sameAsProfiles } from '../data/site.ts';
import { PRIVACY_NOTICE } from '../data/legal.ts';
import { INTENT_PAGES } from '../data/intentPages.ts';
import { PROJECT_TYPES } from '../data/services.ts';
import { GROUPS, goalField } from '../data/brief.ts';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, '..', '..');
const dist = join(webRoot, 'dist');

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};

assert.ok(existsSync(join(dist, 'index.html')), 'dist/ missing: run `npm run build` first');
const files = walk(dist);
// Pages with the site layout (redirect stubs have no footer); 404 is not a public page.
const pages = files
  .filter((f) => f.endsWith('index.html'))
  .map((f) => {
    const rel = relative(dist, f).split(sep).join('/');
    return { path: '/' + rel.replace(/index\.html$/, ''), html: readFileSync(f, 'utf8') };
  })
  .filter((p) => p.html.includes('<footer'));
const byPath = (path) => {
  const p = pages.find((x) => x.path === path);
  assert.ok(p, `page ${path} missing from the build`);
  return p.html;
};

const sitemap = files
  .filter((f) => /sitemap-\d+\.xml$/.test(f))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
const sitemapPaths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);

const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const decode = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&amp;/g, '&');
const text = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');

describe('every page', () => {
  test('the build has the expected public pages', () => {
    for (const path of ['/', '/servicios/', '/contacto/', '/brief/', ...INTENT_PAGES.map((p) => `/${p.slug}/`)]) byPath(path);
  });

  for (const { path, html } of pages) {
    test(`${path}: SEO basics, breadcrumbs and form rules`, () => {
      assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, 'exactly one <h1>');
      assert.match(html, /<title>[^<]{10,}<\/title>/, 'title');
      const desc = html.match(/<meta name="description" content="([^"]*)"/);
      assert.ok(desc && desc[1].trim().length >= 50, 'meta description of at least 50 characters');
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
      assert.ok(canonical, 'canonical');
      assert.ok(canonical[1].endsWith(path), `canonical ${canonical[1]} does not match ${path}`);
      assert.ok(sitemapPaths.includes(path), 'listed in the sitemap');
      if (path !== '/') {
        assert.ok(jsonLd(html).some((d) => d['@type'] === 'BreadcrumbList'), 'BreadcrumbList JSON-LD');
        assert.match(html, /<nav[^>]*aria-label="Ruta de navegación"/, 'visible breadcrumbs');
      }
      assert.ok(!/<select\b/.test(html), 'native <select>');
      assert.ok(!/type="date"/.test(html), 'native date input');
      for (const tag of html.match(/<form\b[^>]*>/g) ?? []) assert.match(tag, /\bnovalidate\b/, `form without novalidate: ${tag}`);
      for (const tag of html.match(/<input\b[^>]*type="(?:checkbox|radio)"[^>]*>/g) ?? []) {
        assert.match(tag, /class="[^"]*\b(?:pv-checkbox|choice-input|hv-pause-input)\b/, `unstyled checkbox/radio: ${tag.slice(0, 90)}`);
      }
      assert.ok(!/transition:\s*all/.test(html), 'transition: all');
    });
  }

  test('each page has its own 1200×630 social image, also for Twitter', () => {
    const seen = new Set();
    for (const { path, html } of pages) {
      const og = html.match(/<meta property="og:image" content="https?:\/\/[^/]+(\/og\/[a-z0-9-]+\.png|\/og-inicio-v2\.png)"/)?.[1];
      assert.ok(og, `${path}: og:image under /og/ (or the home's static preview)`);
      assert.ok(!seen.has(og), `${path}: og:image shared with another page`);
      seen.add(og);
      assert.match(html, new RegExp(`<meta name="twitter:image" content="[^"]*${og.replace(/\./g, '\\.')}"`), `${path}: twitter:image`);
      const png = readFileSync(join(dist, og));
      assert.equal(png.readUInt32BE(16), 1200, `${og} width`);
      assert.equal(png.readUInt32BE(20), 630, `${og} height`);
    }
  });

  test('the home serves the approved static preview (byte-identical, under 300 KB); inner pages keep their card', () => {
    const approved = readFileSync(join(webRoot, 'public/og-inicio-v2.png'));
    assert.ok(approved.length < 300 * 1024, 'under 300 KB');
    const home = pages.find((p) => p.path === '/');
    assert.ok(home, 'home page found');
    assert.match(home.html, /<meta property="og:image" content="https:\/\/www\.pyramidev\.com\.mx\/og-inicio-v2\.png"/);
    assert.ok(readFileSync(join(dist, 'og-inicio-v2.png')).equals(approved), 'dist copy identical');
    assert.ok(!existsSync(join(dist, 'og/inicio.png')), 'no generated home card');
    assert.match(pages.find((p) => p.path === '/contacto/').html, /<meta property="og:image" content="https:\/\/www\.pyramidev\.com\.mx\/og\/contacto\.png"/);
  });

  test('the icon set and the web manifest exist and every page links them', () => {
    const ico = readFileSync(join(dist, 'favicon.ico'));
    assert.equal(ico.readUInt16LE(2), 1, 'ICO type');
    assert.deepEqual([ico.readUInt8(6), ico.readUInt8(22)], [16, 32], 'ICO sizes 16 and 32');
    assert.match(readFileSync(join(dist, 'favicon.svg'), 'utf8'), /^<svg/);
    for (const [f, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512], ['apple-touch-icon.png', 180]]) {
      const png = readFileSync(join(dist, f));
      assert.equal(png.readUInt32BE(16), size, `${f} width`);
    }
    const manifest = JSON.parse(readFileSync(join(dist, 'site.webmanifest'), 'utf8'));
    assert.equal(manifest.name, 'Pyramidev');
    assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'), 'maskable icon');
    for (const { path, html } of pages) {
      for (const href of ['/favicon.ico', '/favicon.svg', '/site.webmanifest', '/apple-touch-icon.png']) assert.ok(html.includes(`href="${href}"`), `${path}: ${href}`);
    }
  });

  test('no stylesheet uses transition: all', () => {
    for (const f of files.filter((x) => x.endsWith('.css'))) {
      assert.ok(!/transition:\s*all\b/.test(readFileSync(f, 'utf8')), `transition: all in ${relative(dist, f)}`);
    }
  });

  test('the sitemap lists only pages that exist', () => {
    for (const p of sitemapPaths) assert.ok(pages.some((x) => x.path === p), `sitemap lists ${p} but no page exists`);
  });
});

describe('brief (/brief/)', () => {
  const html = byPath('/brief/');
  const form = html.match(/<form[^>]*id="brief-form"[\s\S]*?<\/form>/)?.[0] ?? '';

  test('has the multi-step form with the consent guarantees', () => {
    assert.ok(form, 'brief form missing');
    assert.ok((form.match(/data-step="/g) ?? []).length >= 4, 'at least four steps');
    const box = form.match(/<input[^>]*name="consentimiento_privacidad"[^>]*>/)?.[0] ?? '';
    assert.match(box, /\srequired/, 'consent is required');
    assert.ok(!/\schecked/.test(box), 'consent is pre-checked');
    assert.match(form, new RegExp(`name="aviso_version" value="${PRIVACY_NOTICE.version.replace(/\./g, '\\.')}"`));
    assert.match(form, /name="formulario" value="brief"/);
    assert.match(form, /name="_gotcha"/, 'honeypot');
    assert.match(text(form), /es responsable de los datos personales que usted proporcione en este formulario/, 'simplified notice');
    assert.ok(form.indexOf('es responsable de los datos personales') < form.indexOf('type="submit"'), 'notice above the submit');
  });

  test('never asks for a budget', () => {
    const t = text(html).replace(/nunca te pedimos tu presupuesto/gi, '');
    assert.ok(!/presupuesto/i.test(t), 'mentions a budget');
  });

  test('posts to the form service (also without JavaScript) and opens the site WhatsApp number', () => {
    assert.match(form, new RegExp(`action="${FORM_ENDPOINT.replace(/[./]/g, '\\$&')}"`), 'no-JS posts to the form service');
    assert.match(form, /method="POST"/);
    assert.match(form, new RegExp(`data-whatsapp="${CONTACT.whatsapp.number}"`));
    assert.ok(!/mailto:[^"]*\?subject=/.test(form), 'mailto send path left');
  });

  test('is adaptive: one group per project type, its own details and goals, a notice for dropped answers', () => {
    for (const g of GROUPS) {
      assert.match(form, new RegExp(`name="grupo" value="${g.value}"`), `step 1 misses ${g.value}`);
      assert.equal((form.match(new RegExp(`data-group="${g.value}"`, 'g')) ?? []).length, 2, `${g.value}: details and goals blocks`);
      for (const f of g.fields) assert.match(form, new RegExp(`name="${f.name}"`), `${g.value}: field ${f.name}`);
      for (const goal of g.goals) assert.ok(form.includes(`name="${goalField(g.value)}" value="${goal}"`), `${g.value}: goal ${goal}`);
    }
    assert.match(form, /data-show-field="int_tipo" data-show-value="Pasarela de pagos"/, 'conditional follow-up');
    assert.match(form, /data-dropped-notice/);
    assert.ok(!/Ticketax|Livilinq/.test(text(form)), 'product names inside the services brief');
  });

  test('intent pages link to the brief with an existing project type', () => {
    for (const p of INTENT_PAGES) {
      assert.ok(GROUPS.some((g) => g.value === p.briefGroup), `${p.slug}: unknown group ${p.briefGroup}`);
      assert.ok(byPath(`/${p.slug}/`).includes(`href="/brief/?grupo=${p.briefGroup}"`), `${p.slug}: brief link`);
    }
  });

  test('the send control follows the preferred channel; e-mail confirms or falls back to «Copiar resumen»', () => {
    assert.match(form, /<a[^>]*data-send-wa[^>]*>Enviar por WhatsApp</, 'WhatsApp link');
    assert.match(form, /<button[^>]*data-send-mail[^>]*>Enviar por correo</, 'e-mail button');
    assert.match(form, /data-done-for="whatsapp"/);
    assert.match(text(form), /Recibimos tu información; te respondemos en 1 día hábil por correo/);
    assert.match(form, /data-done-for="correo-error"[\s\S]*?data-done-summary[\s\S]*?>Copiar resumen</, 'copy fallback');
    assert.match(text(form), /Cloudflare/, 'simplified notice names the form service');
    assert.ok(!/Formspree/.test(html), 'Formspree is retired');
    assert.ok(!/este sitio no lo guarda/.test(text(form)), 'outdated notice sentence');
  });

  test('has an error summary and inline error slots', () => {
    assert.match(form, /data-error-summary/);
    assert.match(form, /data-error-text/);
  });
});

describe('FAQ page (/preguntas-frecuentes/)', () => {
  const html = byPath('/preguntas-frecuentes/');
  test('groups every existing FAQ by topic, with topic navigation and one FAQPage JSON-LD that matches', () => {
    const topics = [...html.matchAll(/<section[^>]*data-faq-topic="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(topics.length >= 2, 'topics');
    for (const id of topics) assert.ok(html.includes(`href="#${id}"`), `topic nav misses ${id}`);
    const shown = [...html.matchAll(/data-faq-question[^>]*>([\s\S]*?)<\/span>/g)].map((m) => text(m[1]).trim());
    assert.equal(new Set(shown).size, shown.length, 'repeated question');
    const faq = jsonLd(html).filter((d) => d['@type'] === 'FAQPage');
    assert.equal(faq.length, 1, 'one FAQPage');
    assert.deepEqual(faq[0].mainEntity.map((q) => q.name), shown);
    for (const p of INTENT_PAGES) for (const f of p.faqs) assert.ok(shown.includes(f.question), `missing ${f.question}`);
  });
  test('the home links to it, and llms.txt lists it', () => {
    assert.match(byPath('/'), /href="\/preguntas-frecuentes\/"/);
    assert.ok(readFileSync(join(dist, 'llms.txt'), 'utf8').includes('/preguntas-frecuentes/'));
  });
});

describe('contact hours and next steps', () => {
  test('contact shows the hours, the three next steps with the response time, and the JSON-LD hours', () => {
    const html = byPath('/contacto/');
    const t = text(html);
    assert.ok(t.includes('Lunes a viernes, de 9:00 a 18:00; sábado, de 9:00 a 14:00 (hora del centro de México)'), 'hours text');
    assert.equal(HOURS.text, 'Lunes a viernes, de 9:00 a 18:00; sábado, de 9:00 a 14:00 (hora del centro de México)');
    assert.match(t, /Qué pasa después de escribirnos/);
    for (const step of NEXT_STEPS) assert.ok(t.includes(step), `step: ${step}`);
    assert.match(t, new RegExp(RESPONSE_TIME));
    const org = jsonLd(html).find((d) => d['@type'] === 'Organization');
    const specs = org?.contactPoint?.hoursAvailable;
    assert.ok(Array.isArray(specs) && specs.length === 2, 'two opening-hours ranges');
    for (const s of specs) assert.equal(s['@type'], 'OpeningHoursSpecification');
    assert.deepEqual(specs.map((s) => [s.dayOfWeek, s.opens, s.closes]), [
      [['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], '09:00', '18:00'],
      [['Saturday'], '09:00', '14:00'],
    ]);
  });
});

describe('contact (/contacto/)', () => {
  test('the project type is a group of option chips, not a native select', () => {
    const html = byPath('/contacto/');
    for (const t of PROJECT_TYPES) assert.ok(html.includes(`value="${t}"`), `missing option ${t}`);
    assert.match(html, /<fieldset[^>]*data-field/);
    assert.match(html, /type="radio"[^>]*name="tipo_de_proyecto"|name="tipo_de_proyecto"[^>]*type="radio"/);
    assert.match(html, /data-error-summary/);
  });
});

describe('form Worker and Turnstile (antispam S2, S6)', () => {
  test('both forms post to the pyramidev-contacto Worker on workers.dev, never to Formspree', () => {
    assert.equal(FORM_ENDPOINT, 'https://pyramidev-contacto.pyramidev.workers.dev/contacto');
    for (const [path, id] of [['/contacto/', 'contact-form'], ['/brief/', 'brief-form']]) {
      const html = byPath(path);
      const form = html.match(new RegExp(`<form[^>]*id="${id}"[\\s\\S]*?</form>`))?.[0] ?? '';
      assert.match(form, new RegExp(`action="${FORM_ENDPOINT.replace(/[./]/g, '\\$&')}"`), `${path}: action`);
      assert.ok(!/formspree/i.test(html), `${path}: Formspree left`);
    }
  });

  test('both forms render the Turnstile container with the public site key, before the send controls', () => {
    assert.equal(TURNSTILE_SITE_KEY, '0x4AAAAAAGvzKD5irvDRPOVl');
    for (const [path, id] of [['/contacto/', 'contact-form'], ['/brief/', 'brief-form']]) {
      const form = byPath(path).match(new RegExp(`<form[^>]*id="${id}"[\\s\\S]*?</form>`))?.[0] ?? '';
      const box = form.match(/<div[^>]*data-turnstile[^>]*>/)?.[0] ?? '';
      assert.ok(box, `${path}: widget container missing`);
      assert.match(box, new RegExp(`data-sitekey="${TURNSTILE_SITE_KEY}"`), `${path}: site key`);
      assert.ok(form.indexOf('data-turnstile') < form.indexOf('data-send-mail'), `${path}: widget after the send controls`);
    }
  });

  test('the Turnstile script is not loaded on pages without a form, and no CSP is added', () => {
    for (const { path, html } of pages) {
      assert.ok(!html.includes('challenges.cloudflare.com/turnstile/v0/api.js"'), `${path}: static Turnstile script`);
      assert.ok(!/http-equiv="Content-Security-Policy"/i.test(html), `${path}: CSP meta`);
    }
  });
});

describe('intent pages (the redesign\'s service pages)', () => {
  test('llms.txt lists every intent page once and the brief', () => {
    const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
    for (const p of INTENT_PAGES) assert.equal(llms.split(`/${p.slug})`).length - 1, 1, `llms.txt lists ${p.slug} once`);
    assert.ok(llms.includes('/brief/'), 'llms.txt misses the brief');
  });
  test('no duplicate service pages under /servicios/<slug>/', () => {
    assert.ok(!pages.some((p) => /^\/servicios\/.+/.test(p.path)), 'a /servicios/<slug>/ page exists');
  });
});

describe('home', () => {
  const html = byPath('/');

  test('«Este sitio es la prueba» shows the configured scores, date and a PageSpeed link', () => {
    const band = html.match(/<section[^>]*data-proof-band[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.ok(band, 'proof band missing');
    assert.match(text(band), /Este sitio es la prueba/);
    for (const v of [SITE_SCORES.performance, SITE_SCORES.accessibility, SITE_SCORES.bestPractices, SITE_SCORES.seo]) {
      assert.ok(text(band).includes(String(v)), `score ${v} missing`);
    }
    assert.ok(text(band).includes(SITE_SCORES.measuredOn), 'measurement date missing');
    assert.ok(band.includes(`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(PAGESPEED_TARGET)}`), 'PageSpeed link');
  });

  test('the services grid holds only service cards, so its last row never ends in an empty cell', () => {
    const grid = html.match(/<ol[^>]*data-services-grid[\s\S]*?<\/ol>/)?.[0] ?? '';
    assert.ok(grid, 'services grid');
    assert.ok(!/<a\b/.test(grid), 'a link cell inside the grid');
    assert.match(html, /data-services-more[^>]*>[\s\S]*?href="\/servicios"/, 'link to /servicios below the grid');
  });

  test('«Lo que no hacemos» and «Para quién no es» share one tabs switch that shows both without JavaScript', () => {
    const block = html.match(/<div[^>]*data-tabs[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.ok(block, 'tabs block');
    const list = block.match(/<div[^>]*role="tablist"[^>]*>/)?.[0] ?? '';
    assert.match(list, /\shidden/, 'tablist hidden until JS runs');
    assert.equal((block.match(/role="tab"/g) ?? []).length, 2, 'two tabs');
    assert.equal((block.match(/data-tab-panel/g) ?? []).length, 2, 'two panels');
    assert.ok(!/data-tab-panel[^>]*\shidden/.test(block), 'a panel is hidden without JS');
  });

  test('experience lives in the cases intro, not in a standalone band', () => {
    const t = text(html);
    assert.ok(!/Experiencia y confidencialidad/.test(t), 'standalone experience band');
    const cases = html.match(/<section[^>]*id="casos"[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.match(text(cases), /más de 10 años desarrollando software/);
    assert.match(text(cases), /no publicamos el nombre de todos nuestros clientes/);
  });

  test('process shows a deliverable per step, plus «Lo que no hacemos» and «Para quién no es»', () => {
    const t = text(html);
    assert.ok((html.match(/data-deliverable/g) ?? []).length >= 4, 'deliverables per step');
    assert.match(t, /Lo que no hacemos/);
    assert.match(t, /Para quién no es/);
  });

  test('effects are on by default: no preview gate, real scores for screen readers, steps line, tokenized glass', () => {
    assert.ok(!/data-fx-bar|efectos=/.test(html), 'preview gate or review bar left behind');
    const counts = [...html.matchAll(/data-countup="(\d+)" aria-hidden="true"[^>]*>(\d+)<\/span><span class="sr-only"[^>]*>(\d+)</g)];
    assert.equal(counts.length, 4, 'four scores with an sr-only value');
    for (const m of counts) assert.ok(m[1] === m[2] && m[2] === m[3], 'score values differ');
    assert.match(html, /data-steps-fill/);
    assert.match(html, /backdrop-filter:blur\(var\(--glass-header-blur\)\)/, 'glass header from tokens');
    assert.match(html, /prefers-reduced-transparency/, 'solid fallback');
  });

  test('the tools marquee can be paused and is static without JavaScript', () => {
    const btn = html.match(/<button[^>]*data-marquee-toggle[^>]*>/)?.[0] ?? '';
    assert.ok(btn, 'pause button');
    assert.match(btn, /\shidden/, 'the button is hidden until JS runs');
    assert.match(btn, /aria-pressed="false"/);
    assert.match(text(html), /Pausar animación/);
  });
});

describe('floating WhatsApp and booking', () => {
  test('the floating WhatsApp button and the final CTA band are on every page', () => {
    for (const { path, html } of pages) {
      assert.match(html, /data-float-whatsapp/, `${path}: floating button`);
    }
    assert.match(byPath('/'), /data-cta-band/);
  });

  test('the final CTA band offers the brief next to the call and WhatsApp, with one primary', () => {
    const band = byPath('/').match(/<section[^>]*data-cta-band[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.match(band, /href="\/brief\/"[^>]*>[\s\S]*?Cuéntanos tu proyecto/);
    assert.match(band, /https:\/\/wa\.me\//);
    assert.match(text(band), /Agenda una llamada/);
  });
});

describe('case studies', () => {
  test('«Pruébalo» shows only for products with a demo URL', () => {
    for (const id of ['ticketax', 'livilinq']) {
      const html = byPath(`/casos/${id}/`);
      if (DEMO_URLS[id]) assert.ok(html.includes(`href="${DEMO_URLS[id]}"`), `${id}: demo link`);
      else assert.ok(!/Pruébalo/.test(html), `${id}: «Pruébalo» without a demo URL`);
    }
  });
});

describe('Organization sameAs', () => {
  test('sameAsProfiles skips empty entries', () => {
    assert.deepEqual(sameAsProfiles(['', ' ', 'https://example.com/a']), ['https://example.com/a']);
  });
  test('the Organization JSON-LD carries only the configured profiles', () => {
    const org = jsonLd(byPath('/')).find((d) => d['@type'] === 'Organization');
    const expected = sameAsProfiles(SAME_AS.map((p) => p.url));
    if (expected.length) assert.deepEqual(org.sameAs, expected);
    else assert.equal(org.sameAs, undefined, 'empty sameAs rendered');
  });
});
