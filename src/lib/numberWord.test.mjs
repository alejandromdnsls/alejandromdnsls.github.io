import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numberWordEs } from './numberWord.ts';
import { SERVICES } from '../data/services.ts';

test('small counts become es-MX words; larger ones stay digits', () => {
  assert.equal(numberWordEs(1), 'una');
  assert.equal(numberWordEs(5), 'cinco');
  assert.equal(numberWordEs(6), 'seis');
  assert.equal(numberWordEs(13), '13');
});

test('the home «Qué hacemos» lead names the real number of specialties', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
  const n = SERVICES.filter((s) => !s.headline).length;
  assert.ok(html.includes(`nos especializamos en ${numberWordEs(n)} áreas`), `lead does not say ${numberWordEs(n)}`);
});
