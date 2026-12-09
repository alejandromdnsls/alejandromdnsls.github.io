// Owner rule (2026-12-05): the site describes its main market as «sector público», never as
// «aeropuertos … y gobierno». Run from web/: `npm test` (it builds first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
const read = (p) => readFileSync(join(dist, p), 'utf8');
const old = /aeropuertos (de|en) México,? (y )?gobierno/i;

test('home, nosotros and llms.txt say «sector público» instead of airports and government', () => {
  for (const p of ['index.html', 'nosotros/index.html', 'llms.txt']) {
    const text = read(p);
    assert.doesNotMatch(text, old, p);
    assert.match(text, /sector público/, p);
  }
});

test('the printer page offers both QR codes: self-invoicing and WhatsApp', () => {
  const text = read('impresoras-termicas-y-etiquetas-qr/index.html');
  assert.match(text, /QR a la autofacturación y otro a tu WhatsApp/);
});
