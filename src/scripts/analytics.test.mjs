// Conversion events: the dispatcher (src/scripts/analytics.ts) and the markup that declares
// them. Run from web/: `npm test` (it builds first).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', '..', 'dist');
const html = (route) => readFileSync(join(dist, route, 'index.html'), 'utf8');
const tags = (page, needle) => [...page.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).filter((t) => t.includes(needle));

describe('track()', async () => {
  // Minimal browser globals: the dispatcher only needs window events.
  globalThis.window = new EventTarget();
  const { TRACK_EVENT, track, trackProps } = await import('./analytics.ts');
  const seen = [];
  window.addEventListener(TRACK_EVENT, (e) => seen.push(e.detail));

  test('dispatches a local event and sends nothing without a provider', () => {
    track('schedule_click', { location: 'hero' });
    assert.deepEqual(seen.at(-1), { name: 'schedule_click', props: { location: 'hero' } });
  });

  test('forwards to a provider that exposes track(), and survives its failure', () => {
    const calls = [];
    window.umami = { track: (...args) => calls.push(args) };
    track('call_click', { location: 'footer' });
    assert.deepEqual(calls, [['call_click', { location: 'footer' }]]);
    window.umami = { track: () => { throw new Error('blocked'); } };
    assert.doesNotThrow(() => track('call_click'));
    delete window.umami;
  });

  test('reads data-track-* attributes as properties, not the event names', () => {
    const el = { attributes: [{ name: 'data-track', value: 'x' }, { name: 'data-track-location', value: 'hero' }, { name: 'data-track-view', value: 'v' }, { name: 'class', value: 'c' }] };
    assert.deepEqual(trackProps(el), { location: 'hero' });
  });
});

describe('built markup declares the events', () => {
  test('every «Agenda una llamada» button', () => {
    const home = html('.');
    const schedule = [...home.matchAll(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*Agenda una llamada/g)].map((m) => m[0].match(/<a\b[^>]*>/)[0]);
    assert.ok(schedule.length >= 3, `expected header, menu and hero buttons, got ${schedule.length}`);
    for (const t of schedule) assert.match(t, /data-track="schedule_click"/);
  });

  test('the floating WhatsApp button and every WhatsApp link', () => {
    for (const route of ['.', 'contacto', 'servicios']) {
      const wa = tags(html(route), 'https://wa.me/');
      assert.ok(wa.length >= 2, `${route}: WhatsApp links missing`);
      for (const t of wa) assert.match(t, /data-track="whatsapp_click"/, `${route}: ${t}`);
      assert.ok(wa.some((t) => t.includes('data-track-location="floating_button"')), `${route}: floating button not tracked`);
    }
  });

  test('every tel: link', () => {
    for (const route of ['.', 'contacto']) {
      const tel = tags(html(route), 'href="tel:');
      assert.ok(tel.length >= 1, `${route}: tel links missing`);
      for (const t of tel) assert.match(t, /data-track="call_click"/, `${route}: ${t}`);
    }
  });

  test('no provider script without the PUBLIC_ANALYTICS_* build variables', () => {
    const home = html('.');
    assert.ok(!/cloudflareinsights|umami/i.test(home.replace(/<script type="module"[\s\S]*?<\/script>/g, '')), 'a provider tag is in the default build');
  });
});
