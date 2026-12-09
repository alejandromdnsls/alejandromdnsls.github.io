// Unit checks for the adaptive brief (src/data/brief.ts): groups, coherent goals, answers that
// stop applying, and the message sent by WhatsApp (primary) or e-mail. Run from web/: `npm test`.
import { test } from 'node:test';
import { CONTACT } from './site.ts';
import assert from 'node:assert/strict';
import {
  GROUPS, MAX_MESSAGE, contactErrors, contactRequirements, normalizeMxPhone, preferredLine, BRIEF_SUBJECT, composeBrief, composeContact, fieldApplies, goalField, groupOf, mailtoHref, sanitize, whatsappHref,
} from './brief.ts';

const contact = {
  plazo: 'En 1 a 3 meses',
  nombre: 'Ana Pérez',
  empresa: 'Empresa Ficticia',
  correo: 'ana@example.com',
  telefono: '55 0000 0000',
  canal_preferido: 'WhatsApp',
  aviso_version: '0.1.0',
  formulario: 'brief',
  _gotcha: 'bot',
};

test('step 1 offers the six groups, within the two Pyramidev lines', () => {
  assert.deepEqual(
    GROUPS.map((g) => g.label),
    ['Software o sistema a la medida', 'Integraciones', 'App móvil', 'Sitio web', 'Equipo de impresión y etiquetas', 'No sé, necesito orientación'],
  );
  for (const g of GROUPS) assert.ok(['desarrollo', 'equipo'].includes(g.line));
  assert.equal(groupOf('equipo').line, 'equipo');
});

test('field names are unique, every group asks something and offers goals', () => {
  const names = GROUPS.flatMap((g) => g.fields.map((f) => f.name));
  assert.equal(new Set(names).size, names.length);
  for (const g of GROUPS) {
    assert.ok(g.fields.length > 0, `${g.value}: no details`);
    assert.ok(g.goals.length >= 3, `${g.value}: too few goals`);
    for (const f of g.fields) if (f.showIf) assert.ok(g.fields.some((o) => o.name === f.showIf.field), `${f.name}: showIf outside its group`);
  }
});

test('goals are coherent with the group', () => {
  const goals = (v) => groupOf(v).goals.join(' | ');
  for (const v of ['sistema', 'integraciones']) {
    assert.doesNotMatch(goals(v), /contactos|confianza/i, `${v} offers website goals`);
    assert.match(goals(v), /Facturar automáticamente/);
    assert.match(goals(v), /Conectar mis sistemas/);
  }
  assert.doesNotMatch(goals('sitio'), /Facturar|Conectar|etiquet/i);
  assert.match(goals('sitio'), /Conseguir más contactos/);
  assert.match(goals('sitio'), /Dar confianza/);
  assert.doesNotMatch(goals('equipo'), /contactos|Facturar|Cobrar/i);
  assert.match(goals('equipo'), /Etiquetar o imprimir más rápido/);
  assert.match(goals('equipo'), /Cumplir requisitos de etiquetado/);
});

test('integration follow-ups appear only after their integration is chosen', () => {
  const g = groupOf('integraciones');
  const field = (n) => g.fields.find((f) => f.name === n);
  const values = { int_tipo: ['Pasarela de pagos'] };
  assert.ok(fieldApplies(field('int_pasarela'), values));
  assert.ok(!fieldApplies(field('int_timbra'), values));
  assert.ok(!fieldApplies(field('int_erp'), values));
  assert.deepEqual(field('int_pasarela').options, ['Mercado Pago', 'Stripe', 'Openpay', 'Conekta', 'Aún no sé']);
});

test('changing the group drops the answers that no longer apply and reports them', () => {
  const { values, dropped } = sanitize({
    grupo: 'sitio',
    int_tipo: ['Facturación electrónica CFDI'],
    int_volumen: 'Menos de 100',
    sitio_paginas: '2 a 5',
    objetivo_integraciones: 'Facturar automáticamente',
    objetivo_sitio: 'Conseguir más contactos',
    nombre: 'Ana',
  });
  assert.deepEqual(values, { grupo: 'sitio', sitio_paginas: '2 a 5', objetivo_sitio: 'Conseguir más contactos', nombre: 'Ana' });
  assert.deepEqual(dropped.sort(), ['int_tipo', 'int_volumen', 'objetivo_integraciones'].sort());
});

test('a goal or option not offered for the group is dropped', () => {
  const { values, dropped } = sanitize({ grupo: 'integraciones', [goalField('integraciones')]: 'Conseguir más contactos', int_tipo: ['ERP', 'Otro'] });
  assert.equal(values.objetivo_integraciones, undefined);
  assert.deepEqual(values.int_tipo, ['ERP']);
  assert.deepEqual(dropped.sort(), ['int_tipo', 'objetivo_integraciones']);
});

test('a follow-up whose trigger was unchecked is dropped', () => {
  const { values, dropped } = sanitize({ grupo: 'integraciones', int_tipo: ['ERP'], int_pasarela: 'Stripe', int_erp: 'Mi ERP' });
  assert.equal(values.int_pasarela, undefined);
  assert.equal(values.int_erp, 'Mi ERP');
  assert.deepEqual(dropped, ['int_pasarela']);
});

test('the message carries only the chosen group, in order, with coherent labels', () => {
  const s = composeBrief({
    ...contact,
    grupo: 'integraciones',
    int_tipo: ['Pasarela de pagos', 'Facturación electrónica CFDI'],
    int_pasarela: 'Openpay',
    int_timbra: 'Sí, con otro sistema',
    int_volumen: '100 a 1,000',
    objetivo_integraciones: 'Facturar automáticamente',
    sitio_paginas: '2 a 5',
    objetivo_sitio: 'Conseguir más contactos',
    descripcion: 'Conciliación diaria.',
  });
  const order = [
    'Hola, Pyramidev.',
    '*Servicio:* Desarrollo de software · Integraciones',
    '*Integraciones:* Pasarela de pagos, Facturación electrónica CFDI',
    '*Pasarela:* Openpay',
    '*Ya factura:* Sí, con otro sistema',
    '*Facturas al mes:* 100 a 1,000',
    '*Objetivo:* Facturar automáticamente',
    '*Para cuándo:* En 1 a 3 meses',
    '*Empresa:* Empresa Ficticia',
    '*Nombre:* Ana Pérez',
    '*Prefiere:* WhatsApp al 55 0000 0000',
    '*Contacto:* ana@example.com · 55 0000 0000',
    '*Comentarios:* Conciliación diaria.',
    'Acepté el aviso de privacidad (versión 0.1.0).',
  ];
  let last = -1;
  for (const part of order) {
    const at = s.indexOf(part);
    assert.ok(at > last, `${part} missing or out of order`);
    last = at;
  }
  assert.doesNotMatch(s, /Páginas|contactos con|bot|formulario/i);
});

test('the hardware line is labeled as such', () => {
  const s = composeBrief({ ...contact, grupo: 'equipo', equipo_tipo: ['Impresora de etiquetas'], equipo_cantidad: '2 a 5', equipo_instalacion: 'Sí', objetivo_equipo: 'Reemplazar equipo que falla' });
  assert.match(s, /\*Servicio:\* Equipo de impresión y etiquetas · Equipo de impresión y etiquetas/);
  assert.match(s, /\*Equipo:\* Impresora de etiquetas\n\*Cantidad aproximada:\* 2 a 5\n\*Instalación:\* Sí\n\*Objetivo:\* Reemplazar equipo que falla/);
});

test('empty answers are left out', () => {
  const s = composeBrief({ ...contact, grupo: 'app', app_plataforma: 'Ambos', app_login: '', empresa: ' ', telefono: '' });
  assert.match(s, /\*Plataformas:\* Ambos/);
  assert.doesNotMatch(s, /Inicio de sesión|Empresa|55 0000/);
});

test('no question asks for a budget or names the products', () => {
  const all = JSON.stringify(GROUPS);
  assert.doesNotMatch(all, /presupuesto|Ticketax|Livilinq/i);
});

test('a long comment is trimmed so the message stays under the cap', () => {
  const s = composeBrief({ ...contact, grupo: 'sitio', sitio_paginas: '2 a 5', descripcion: 'x'.repeat(5000) });
  assert.ok(s.length <= MAX_MESSAGE, `message is ${s.length} characters`);
  assert.match(s, /x…/);
  assert.match(s, /Acepté el aviso de privacidad/);
});

test('WhatsApp and e-mail links carry the encoded message', () => {
  const s = composeBrief({ ...contact, grupo: 'sitio', sitio_paginas: '2 a 5' });
  const n = CONTACT.whatsapp.number;
  assert.equal(whatsappHref(n, s), `https://wa.me/${n}?text=${encodeURIComponent(s)}`);
  assert.equal(mailtoHref('hola@pyramidev.com.mx', s), `mailto:hola@pyramidev.com.mx?subject=${encodeURIComponent(BRIEF_SUBJECT)}&body=${encodeURIComponent(s)}`);
});

test('the contact form message carries its fields in the same format', () => {
  const s = composeContact({
    tipo_de_proyecto: 'Otro', nombre: 'Ana', empresa: '', email: 'ana@example.com', telefono: '', mensaje: 'Hola  mundo',
    aviso_version: '0.1.0', _gotcha: 'bot', consentimiento_privacidad: 'si',
  });
  assert.match(s, /^Hola, Pyramidev\. Les escribo desde el formulario de contacto/);
  assert.match(s, /\*Tipo de proyecto:\* Otro\n\*Nombre:\* Ana\n\*Contacto:\* ana@example\.com\n\*Mensaje:\* Hola mundo/);
  const wa = composeContact({ canal_preferido: 'Llamada', telefono: '+52 (33) 1234-5678', nombre: 'Ana' });
  assert.match(wa, /\*Prefiere:\* Llamada al 33 1234 5678/);
  assert.match(s, /Acepté el aviso de privacidad \(versión 0\.1\.0\)\.$/);
  assert.ok(!/bot|Empresa|consentimiento/.test(s));
});

test('Mexican phone numbers: 10 digits, spaces, dashes and +52 accepted and normalized', () => {
  for (const ok of ['5512345678', '55 1234 5678', '55-1234-5678', '+52 55 1234 5678', '52 5512345678', '(55) 1234.5678']) {
    assert.equal(normalizeMxPhone(ok), '5512345678', ok);
  }
  for (const bad of ['', '551234567', '55123456789', '+1 555 123 4567', '55 1234 567a', '+52 1 55 1234 5678']) {
    assert.equal(normalizeMxPhone(bad), null, bad);
  }
});

test('the chosen channel decides which contact field is required', () => {
  assert.deepEqual(contactRequirements('WhatsApp'), { phone: true, email: false });
  assert.deepEqual(contactRequirements('Llamada'), { phone: true, email: false });
  assert.deepEqual(contactRequirements('Correo'), { phone: false, email: true });
  assert.deepEqual(contactRequirements(undefined), { phone: false, email: false });
});

test('WhatsApp or call: the phone is required and checked, e-mail optional', () => {
  assert.deepEqual(contactErrors('WhatsApp', '', ''), [{ field: 'phone', message: 'Escribe tu número a 10 dígitos para contactarte por WhatsApp' }]);
  assert.deepEqual(contactErrors('WhatsApp', '55 1234', ''), [{ field: 'phone', message: 'Escribe tu número a 10 dígitos para contactarte por WhatsApp' }]);
  assert.deepEqual(contactErrors('WhatsApp', '+52 55 1234 5678', ''), []);
  assert.equal(contactErrors('Llamada', '', '')[0].field, 'phone');
  assert.deepEqual(contactErrors('WhatsApp', '5512345678', 'mal'), [{ field: 'email', message: 'Escribe un correo válido, por ejemplo nombre@empresa.com' }]);
});

test('e-mail: the address is required and checked, phone optional (but valid when given)', () => {
  assert.deepEqual(contactErrors('Correo', '', ''), [{ field: 'email', message: 'Escribe tu correo para contactarte por correo' }]);
  assert.deepEqual(contactErrors('Correo', '', 'ana@'), [{ field: 'email', message: 'Escribe un correo válido, por ejemplo nombre@empresa.com' }]);
  assert.deepEqual(contactErrors('Correo', '', 'ana@example.com'), []);
  assert.equal(contactErrors('Correo', '123', 'ana@example.com')[0].field, 'phone');
});

test('without a channel (no-JS fallback rule) at least one of phone or e-mail is required', () => {
  assert.equal(contactErrors(undefined, '', '').length, 1);
  assert.deepEqual(contactErrors(undefined, '5512345678', ''), []);
  assert.deepEqual(contactErrors(undefined, '', 'ana@example.com'), []);
});

test('the message says how the person prefers to be contacted', () => {
  assert.equal(preferredLine('WhatsApp', '55-1234-5678', ''), 'WhatsApp al 55 1234 5678');
  assert.equal(preferredLine('Llamada', '9991234567', ''), 'Llamada al 999 123 4567');
  assert.equal(preferredLine('Correo', '', 'ana@example.com'), 'Correo a ana@example.com');
  const s = composeBrief({ ...contact, grupo: 'sitio', sitio_paginas: '2 a 5', canal_preferido: 'Correo', telefono: '' });
  assert.match(s, /\*Prefiere:\* Correo a ana@example\.com/);
});

test('the send action follows the preferred channel; e-mail goes to the form service, never mailto', async () => {
  const { briefSend, contactSend, composeContact } = await import('./brief.ts');
  const base = { ...contact, grupo: 'sitio', sitio_paginas: '2 a 5', telefono: '55-1234-5678', correo: 'ana@example.com' };
  const n = CONTACT.whatsapp.number;

  const wa = briefSend({ ...base, canal_preferido: 'WhatsApp' }, n);
  assert.equal(wa.channel, 'whatsapp');
  assert.equal(wa.label, 'Enviar por WhatsApp');
  assert.ok(wa.href.startsWith(`https://wa.me/${n}?text=`));
  assert.equal(decodeURIComponent(wa.href.split('text=')[1]), wa.text);
  assert.ok(wa.text.startsWith('Hola, Pyramidev.'));

  const call = briefSend({ ...base, canal_preferido: 'Llamada' }, n);
  assert.equal(call.channel, 'whatsapp');
  assert.ok(call.text.startsWith('Prefiero que me llamen al 55 1234 5678.\n\nHola, Pyramidev.'));

  const mail = briefSend({ ...base, canal_preferido: 'Correo' }, n);
  assert.equal(mail.channel, 'correo');
  assert.equal(mail.label, 'Enviar por correo');
  assert.equal(mail.href, '');
  assert.ok(!/^Prefiero que me llamen/.test(mail.text));

  const c = contactSend({ canal_preferido: 'Llamada', telefono: '5512345678', nombre: 'Ana', tipo_de_proyecto: 'Otro', mensaje: 'Hola' }, n);
  assert.equal(c.channel, 'whatsapp');
  assert.ok(c.text.startsWith('Prefiero que me llamen al 55 1234 5678.\n\n' + composeContact({ canal_preferido: 'Llamada', telefono: '5512345678', nombre: 'Ana', tipo_de_proyecto: 'Otro', mensaje: 'Hola' })));
  assert.equal(contactSend({ canal_preferido: 'Correo', email: 'a@b.mx' }, n).channel, 'correo');
});

test('the form service receives only the answers that apply, the summary and the subject', async () => {
  const { leadFields, BRIEF_SUBJECT: subject } = await import('./brief.ts');
  const f = leadFields({ ...contact, grupo: 'sitio', sitio_paginas: '2 a 5', int_tipo: ['ERP'], canal_preferido: 'Correo' }, 'RESUMEN', subject);
  assert.equal(f.resumen, 'RESUMEN');
  assert.equal(f._subject, subject);
  assert.equal(f.sitio_paginas, '2 a 5');
  assert.equal(f.int_tipo, undefined, 'answer of another project type sent');
  assert.equal(f._gotcha, 'bot', 'honeypot kept so the form service can drop bots');
  assert.equal(f.aviso_version, '0.1.0');
});
