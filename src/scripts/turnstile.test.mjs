// Turnstile widget on /contacto and /brief/ (antispam S2) and the post to the form Worker (antispam S6):
// src/scripts/turnstile.ts and postLead in src/scripts/send-by-channel.ts. Run from web/: `npm test`.
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const { TURNSTILE_SCRIPT, TURNSTILE_FIELD, mountTurnstile, siteTheme } = await import('./turnstile.ts');
const { postLead } = await import('./send-by-channel.ts');

/** Minimal window: a document with <html> attributes, a head that records scripts, and a fake Turnstile API. */
function fakeWindow({ withApi = false, theme = null, systemDark = false } = {}) {
  const attrs = new Map(theme ? [['data-theme', theme]] : []);
  const appended = [];
  const listeners = {};
  const script = { addEventListener: (ev, fn) => (listeners[ev] = fn), set src(v) { this._src = v; }, get src() { return this._src; } };
  const renders = [];
  const api = {
    render: (el, opts) => (renders.push({ el, opts }), `w${renders.length}`),
    reset: (id) => renders.push({ reset: id }),
    remove: () => {},
  };
  const win = {
    turnstile: withApi ? api : undefined,
    matchMedia: () => ({ matches: systemDark }),
    document: {
      documentElement: { getAttribute: (k) => attrs.get(k) ?? null },
      querySelector: () => null,
      createElement: () => script,
      head: { append: (s) => appended.push(s) },
    },
  };
  return { win, api, renders, appended, listeners, attrs };
}
const container = (sitekey = '1x00000000000000000000AA') => ({ dataset: sitekey ? { sitekey } : {} });

describe('mountTurnstile', () => {
  test('does nothing without a container or a site key', () => {
    const { win, appended } = fakeWindow();
    assert.equal(mountTurnstile(null, { win }), null);
    assert.equal(mountTurnstile(container(''), { win }), null);
    assert.equal(appended.length, 0);
  });

  test('loads the explicit-render script once, then renders interaction-only, action contacto, Spanish, site theme', () => {
    const { win, api, renders, appended, listeners } = fakeWindow({ theme: 'dark' });
    mountTurnstile(container(), { win });
    assert.equal(appended.length, 1);
    assert.equal(appended[0].src, TURNSTILE_SCRIPT);
    assert.equal(TURNSTILE_SCRIPT, 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    win.turnstile = api;
    listeners.load();
    const { opts } = renders[0];
    assert.equal(opts.sitekey, '1x00000000000000000000AA');
    assert.equal(opts.appearance, 'interaction-only');
    assert.equal(opts.action, 'contacto');
    assert.equal(opts.language, 'es');
    assert.equal(opts.theme, 'dark');
    assert.equal(opts['response-field'], false);
  });

  test('returns the token, waits briefly when it is not ready, and resets after a submission', async () => {
    const { win, renders } = fakeWindow({ withApi: true });
    const handle = mountTurnstile(container(), { win });
    assert.equal(await handle.token(150), '', 'no token yet: empty after the wait, the server decides');
    renders[0].opts.callback('tok-1');
    assert.equal(await handle.token(), 'tok-1');
    handle.reset();
    assert.deepEqual(renders.at(-1), { reset: 'w1' });
    assert.equal(await handle.token(50), '', 'a token is single-use');
  });

  test('reports widget errors', () => {
    const { win, renders } = fakeWindow({ withApi: true });
    let errors = 0;
    mountTurnstile(container(), { win, onError: () => errors++ });
    renders[0].opts['error-callback']();
    assert.equal(errors, 1);
  });
});

describe('siteTheme', () => {
  test('follows the toggle (data-theme) and falls back to the system preference', () => {
    assert.equal(siteTheme(fakeWindow({ theme: 'light', systemDark: true }).win), 'light');
    assert.equal(siteTheme(fakeWindow({ theme: 'dark' }).win), 'dark');
    assert.equal(siteTheme(fakeWindow({ systemDark: true }).win), 'dark');
    assert.equal(siteTheme(fakeWindow().win), 'light');
  });
});

describe('postLead', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => (globalThis.fetch = realFetch));

  test('posts the fields as multipart with Accept JSON, the token under cf-turnstile-response', async () => {
    let seen;
    globalThis.fetch = async (url, init) => ((seen = { url, init }), new Response('{"ok":true}', { status: 200 }));
    const r = await postLead('https://w.example/contacto', { nombre: 'Ana', objetivo: ['a', 'b'], [TURNSTILE_FIELD]: 'tok' });
    assert.deepEqual(r, { ok: true });
    assert.equal(seen.url, 'https://w.example/contacto');
    assert.equal(seen.init.headers.Accept, 'application/json');
    assert.deepEqual(seen.init.body.getAll('objetivo'), ['a', 'b']);
    assert.equal(seen.init.body.get('cf-turnstile-response'), 'tok');
  });

  test('returns the Worker message on a rejection (S2 text), and no message on a network error', async () => {
    const s2 = 'No pudimos confirmar tu envío. Recarga la página e inténtalo de nuevo, o escríbenos por WhatsApp.';
    globalThis.fetch = async () => new Response(JSON.stringify({ ok: false, error: s2 }), { status: 403 });
    assert.deepEqual(await postLead('https://w.example/contacto', {}), { ok: false, message: s2 });
    globalThis.fetch = async () => {
      throw new TypeError('network');
    };
    assert.deepEqual(await postLead('https://w.example/contacto', {}), { ok: false });
  });

  test('waits for a Worker that answers after more than 3 s (Turnstile check plus send_email; real case 2026-12-14)', async () => {
    globalThis.fetch = (url, init) =>
      new Promise((resolve, reject) => {
        const t = setTimeout(() => resolve(new Response('{"ok":true}', { status: 200 })), 3500);
        init.signal.addEventListener('abort', () => (clearTimeout(t), reject(new DOMException('aborted', 'AbortError'))));
      });
    assert.deepEqual(await postLead('https://w.example/contacto', {}), { ok: true });
  });
});
