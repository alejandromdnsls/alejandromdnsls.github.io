// Performance guards for the home page: the decorative watermark must never be the Largest
// Contentful Paint nor shift layout, and the brand fonts are preloaded. Run from web/: `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
const page = (route) => readFileSync(join(dist, route, 'index.html'), 'utf8');

test('the watermark is CSS decoration, never an <img> (so never the LCP element)', () => {
  for (const route of ['.', 'servicios', 'nosotros', 'contacto']) {
    const html = page(route);
    assert.ok(!/<img[^>]*isotipo-(dark|light)/.test(html), `${route}: watermark rendered as <img>`);
    const marks = [...html.matchAll(/<span aria-hidden="true" data-watermark[^>]*>/g)].map((m) => m[0]);
    assert.ok(marks.length >= 1, `${route}: watermark missing`);
    for (const m of marks) {
      assert.match(m, /aspect-ratio: 1400 \/ 1256/, 'no reserved aspect ratio');
      assert.match(m, /--wm-1x: url\(\/_astro\/isotipo-[^)]+\.webp\); --wm-2x: url\(\/_astro\/isotipo-[^)]+\.webp\)/);
      assert.match(m, /\babsolute\b/);
    }
  }
});

test('the three Inter Tight weights of the first viewport are preloaded with the CSS file names', () => {
  const html = page('.');
  for (const weight of [300, 400, 500]) {
    const m = html.match(new RegExp(`<link rel="preload" href="(/_astro/inter-tight-latin-${weight}-normal\\.[^"]+\\.woff2)" as="font" type="font/woff2" crossorigin>`));
    assert.ok(m, `weight ${weight} not preloaded`);
    assert.ok(html.split(m[1]).length > 2, `preloaded ${m[1]} is not the file the CSS uses`);
  }
});
