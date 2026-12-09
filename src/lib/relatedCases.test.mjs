import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { intentPagesForCase, relatedCaseIds } from './relatedCases.ts';
import { INTENT_PAGES } from '../data/intentPages.ts';

const cases = [
  { id: 'smac', kind: 'cliente', services: ['operacion-integral'] },
  { id: 'livilinq', kind: 'producto', services: ['operacion-integral', 'quioscos-acceso'] },
  { id: 'ticketax', kind: 'producto', services: ['pagos'] },
  { id: 'secreto', kind: 'confidencial', services: ['pagos'] },
];
const page = { slug: 'erp', service: 'operacion-integral', cases: { items: [{ id: 'smac', text: '' }] } };

test('the page list comes first, then cases of the same service; confidential never', () => {
  assert.deepEqual(relatedCaseIds(page, cases), ['smac', 'livilinq']);
  assert.deepEqual(relatedCaseIds({ slug: 'cfdi', service: 'pagos', cases: { items: [] } }, cases), ['ticketax']);
});

test('a case knows the intent pages it belongs to', () => {
  const pages = [page, { slug: 'cfdi', service: 'pagos', cases: { items: [] } }];
  assert.deepEqual(intentPagesForCase(cases[2], pages, cases).map((p) => p.slug), ['cfdi']);
  assert.deepEqual(intentPagesForCase(cases[3], pages, cases), []);
});

const dist = new URL('../../dist/', import.meta.url);
const built = (p) => readFileSync(new URL(p, dist), 'utf8');
const caseData = ['cobaempak', 'livilinq', 'smac', 'ticketax', 'grupo-aeroportuario', 'operador-aeropuerto']
  .map((id) => {
    const md = readFileSync(new URL(`../content/cases/${id}.md`, import.meta.url), 'utf8');
    return { id, kind: md.match(/^kind: (\w+)/m)[1], services: md.match(/^services: \[([^\]]*)\]/m)[1].split(',').map((s) => s.trim()) };
  });

test('each intent page shows a case card for every related case', () => {
  for (const p of INTENT_PAGES) {
    const html = built(`${p.slug}/index.html`);
    for (const id of relatedCaseIds(p, caseData)) assert.match(html, new RegExp(`data-case-card="${id}"`), `${p.slug}: card ${id}`);
  }
});

test('each public case page links back to its service pages', () => {
  for (const c of caseData.filter((x) => x.kind !== 'confidencial')) {
    const html = built(`casos/${c.id}/index.html`);
    for (const p of intentPagesForCase(c, INTENT_PAGES, caseData)) assert.ok(html.includes(`href="/${p.slug}/"`), `${c.id} → ${p.slug}`);
  }
});
