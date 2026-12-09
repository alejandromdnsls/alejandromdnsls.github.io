/**
 * Brief («Cuéntanos tu proyecto», /brief/): the adaptive questions and the message the visitor sends.
 *
 * One data module drives everything (owner, 2026-12-08: «no hay congruencia»): step 1 picks one
 * project group; step 2 asks only that group's details (some fields appear only after a related
 * answer, `showIf`); step 3 offers only goals that make sense for that group. Changing the group
 * drops every answer that no longer applies (`sanitize`), and the WhatsApp/e-mail message only
 * carries answers of the chosen group.
 *
 * Pyramidev services only, in its two business lines: `desarrollo` (software development) and
 * `equipo` (printing equipment and labels, quoted apart). Ticketax and Livilinq have their own
 * sites and terms and never appear here. Never asks for a budget (owner rule).
 *
 * The primary action opens WhatsApp with the message (owner, 2026-12-08: WhatsApp converts
 * better than e-mail); e-mail is the secondary option. No backend.
 *
 * Dependency-free so `brief.test.mjs` can import it directly.
 */

export const BRIEF_FORM_ID = 'brief';
export const BRIEF_SUBJECT = 'Brief de proyecto desde pyramidev.com.mx';
/** WhatsApp links stay readable and short: the whole message is capped. */
export const MAX_MESSAGE = 1500;

export type Line = 'desarrollo' | 'equipo';
export const LINE_LABEL: Record<Line, string> = {
  desarrollo: 'Desarrollo de software',
  equipo: 'Equipo de impresión y etiquetas',
};

export interface BriefField {
  /** Form name; unique across groups (prefixed by the group). */
  name: string;
  /** Question shown on the page. */
  label: string;
  /** Short label used in the message. */
  short: string;
  kind: 'radio' | 'checkbox' | 'text' | 'textarea' | 'url';
  options?: string[];
  variant?: 'cards' | 'chips';
  required?: boolean;
  msgRequired?: string;
  hint?: string;
  /** Shown (and asked) only when another field of the group has this value. */
  showIf?: { field: string; value: string };
}

export interface BriefGroup {
  value: string;
  label: string;
  note: string;
  line: Line;
  fields: BriefField[];
  /** Goals that make sense for this group (step 3). */
  goals: string[];
}

const DONT_KNOW = 'Aún no sé';

const AUTOMATION_GOALS = [
  'Automatizar tareas que hoy se hacen a mano',
  'Cobrar en línea',
  'Facturar automáticamente',
  'Conectar mis sistemas',
  'Reducir errores y retrabajos',
];

export const GROUPS: BriefGroup[] = [
  {
    value: 'sistema',
    label: 'Software o sistema a la medida',
    note: 'Un sistema interno, un ERP o una plataforma para tu operación.',
    line: 'desarrollo',
    fields: [
      {
        name: 'sistema_proceso',
        label: '¿Qué proceso llevas hoy en Excel, papel o chats?',
        short: 'Proceso actual',
        kind: 'text',
        required: true,
        msgRequired: 'Cuéntanos qué proceso quieres ordenar.',
        hint: 'Por ejemplo: pedidos, inventario, cobranza o citas.',
      },
      {
        name: 'sistema_usuarios',
        label: '¿Cuántas personas lo usarían?',
        short: 'Usuarios aproximados',
        kind: 'radio',
        variant: 'chips',
        options: ['1 a 5', '6 a 20', '21 a 100', 'Más de 100'],
      },
    ],
    goals: AUTOMATION_GOALS,
  },
  {
    value: 'integraciones',
    label: 'Integraciones',
    note: 'Pagos, facturación CFDI, ERP o tienda en línea conectados a tu operación.',
    line: 'desarrollo',
    fields: [
      {
        name: 'int_tipo',
        label: '¿Qué necesitas conectar?',
        short: 'Integraciones',
        kind: 'checkbox',
        options: ['Pasarela de pagos', 'Facturación electrónica CFDI', 'ERP', 'Tienda en línea'],
        required: true,
        msgRequired: 'Elige al menos una integración para continuar.',
        hint: 'Puedes elegir varias.',
      },
      {
        name: 'int_pasarela',
        label: '¿Con qué pasarela de pagos?',
        short: 'Pasarela',
        kind: 'radio',
        variant: 'chips',
        options: ['Mercado Pago', 'Stripe', 'Openpay', 'Conekta', DONT_KNOW],
        showIf: { field: 'int_tipo', value: 'Pasarela de pagos' },
      },
      {
        name: 'int_timbra',
        label: '¿Ya emites facturas electrónicas?',
        short: 'Ya factura',
        kind: 'radio',
        variant: 'chips',
        options: ['Sí, con otro sistema', 'No, empezaríamos con esto'],
        showIf: { field: 'int_tipo', value: 'Facturación electrónica CFDI' },
      },
      {
        name: 'int_volumen',
        label: '¿Cuántas facturas al mes, aproximadamente?',
        short: 'Facturas al mes',
        kind: 'radio',
        variant: 'chips',
        options: ['Menos de 100', '100 a 1,000', 'Más de 1,000', DONT_KNOW],
        showIf: { field: 'int_tipo', value: 'Facturación electrónica CFDI' },
      },
      {
        name: 'int_erp',
        label: '¿Qué ERP usas?',
        short: 'ERP',
        kind: 'text',
        hint: 'El nombre del sistema, si lo sabes.',
        showIf: { field: 'int_tipo', value: 'ERP' },
      },
      {
        name: 'int_tienda',
        label: '¿Qué tienda en línea usas o quieres usar?',
        short: 'Tienda en línea',
        kind: 'text',
        hint: 'Por ejemplo, la plataforma de tu tienda actual.',
        showIf: { field: 'int_tipo', value: 'Tienda en línea' },
      },
    ],
    goals: AUTOMATION_GOALS,
  },
  {
    value: 'app',
    label: 'App móvil',
    note: 'Una app para tus clientes, tu equipo de campo o tu personal.',
    line: 'desarrollo',
    fields: [
      {
        name: 'app_plataforma',
        label: '¿Para qué teléfonos?',
        short: 'Plataformas',
        kind: 'radio',
        variant: 'chips',
        options: ['iPhone (iOS)', 'Android', 'Ambos', DONT_KNOW],
        required: true,
        msgRequired: 'Elige para qué teléfonos es la app.',
      },
      {
        name: 'app_login',
        label: '¿Las personas inician sesión con su cuenta?',
        short: 'Inicio de sesión',
        kind: 'radio',
        variant: 'chips',
        options: ['Sí', 'No', DONT_KNOW],
      },
      {
        name: 'app_pagos',
        label: '¿Se cobra dentro de la app?',
        short: 'Pagos en la app',
        kind: 'radio',
        variant: 'chips',
        options: ['Sí', 'No', DONT_KNOW],
      },
    ],
    goals: [
      'Atender a mis clientes desde su teléfono',
      'Que mi equipo registre desde el teléfono',
      'Cobrar en línea',
      'Reducir errores y retrabajos',
    ],
  },
  {
    value: 'sitio',
    label: 'Sitio web',
    note: 'Un sitio para explicar lo que haces y recibir contactos.',
    line: 'desarrollo',
    fields: [
      {
        name: 'sitio_paginas',
        label: '¿Cuántas páginas, aproximadamente?',
        short: 'Páginas',
        kind: 'radio',
        variant: 'chips',
        options: ['Una sola página', '2 a 5', '6 a 10', 'Más de 10'],
        required: true,
        msgRequired: 'Elige cuántas páginas, aunque sea aproximado.',
      },
      {
        name: 'sitio_contenido',
        label: '¿Ya tienes los textos y las fotos?',
        short: 'Contenido listo',
        kind: 'radio',
        variant: 'chips',
        options: ['Sí', 'Una parte', 'No, necesito ayuda'],
      },
      {
        name: 'sitio_actual',
        label: 'Dirección de tu sitio actual',
        short: 'Sitio actual',
        kind: 'url',
        hint: 'Si ya tienes uno.',
      },
    ],
    goals: ['Conseguir más contactos', 'Dar confianza a mis clientes', 'Mostrar mis productos o servicios'],
  },
  {
    value: 'equipo',
    label: 'Equipo de impresión y etiquetas',
    note: 'Impresoras de etiquetas y térmicas, etiquetas y consumibles. Se cotiza aparte.',
    line: 'equipo',
    fields: [
      {
        name: 'equipo_tipo',
        label: '¿Qué equipo necesitas?',
        short: 'Equipo',
        kind: 'checkbox',
        options: ['Impresora de etiquetas', 'Impresora térmica de tickets', 'Etiquetas y consumibles'],
        required: true,
        msgRequired: 'Elige al menos un tipo de equipo.',
        hint: 'Puedes elegir varios.',
      },
      {
        name: 'equipo_cantidad',
        label: '¿Cuántos equipos o puntos de impresión?',
        short: 'Cantidad aproximada',
        kind: 'radio',
        variant: 'chips',
        options: ['1', '2 a 5', '6 a 20', 'Más de 20'],
      },
      {
        name: 'equipo_instalacion',
        label: '¿Necesitas instalación y configuración?',
        short: 'Instalación',
        kind: 'radio',
        variant: 'chips',
        options: ['Sí', 'No, solo el equipo', DONT_KNOW],
      },
    ],
    goals: ['Etiquetar o imprimir más rápido', 'Reemplazar equipo que falla', 'Cumplir requisitos de etiquetado'],
  },
  {
    value: 'orientacion',
    label: 'No sé, necesito orientación',
    note: 'Cuéntanos qué quieres resolver y te decimos por dónde empezar.',
    line: 'desarrollo',
    fields: [
      {
        name: 'orientacion_problema',
        label: '¿Qué te gustaría resolver?',
        short: 'Lo que quiere resolver',
        kind: 'textarea',
        required: true,
        msgRequired: 'Cuéntanos en pocas palabras qué quieres resolver.',
      },
    ],
    goals: ['Ordenar mi operación', 'Vender o cobrar en línea', 'Conseguir más contactos', DONT_KNOW],
  },
];

export const TIMINGS = ['Lo antes posible', 'En 1 a 3 meses', 'En más de 3 meses', 'Solo estoy explorando'];
export const CHANNELS = ['WhatsApp', 'Llamada', 'Correo'] as const;
export type Channel = (typeof CHANNELS)[number];
/** Option cards of «¿Cómo prefieres que te contactemos?». */
export const CHANNEL_OPTIONS = [
  { value: 'WhatsApp', label: 'WhatsApp', note: 'Te escribimos a tu número.' },
  { value: 'Llamada', label: 'Llamada', note: 'Te llamamos a tu número.' },
  { value: 'Correo', label: 'Correo', note: 'Te respondemos por correo.' },
];

/**
 * Mexican phone number: 10 digits; spaces, dashes, dots, parentheses and a +52 (or 52) prefix are
 * accepted. Returns the 10 digits, or null when it is not a valid number.
 */
export function normalizeMxPhone(raw: string | undefined): string | null {
  const digits = (raw ?? '').replace(/[\s\-.()]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return null;
  const local = digits.length === 12 && digits.startsWith('52') ? digits.slice(2) : digits;
  return /^\d{10}$/.test(local) ? local : null;
}

/** «55 1234 5678» (CDMX, Guadalajara, Monterrey) or «999 123 4567». */
export function formatMxPhone(ten: string): string {
  return /^(55|33|81)/.test(ten) ? `${ten.slice(0, 2)} ${ten.slice(2, 6)} ${ten.slice(6)}` : `${ten.slice(0, 3)} ${ten.slice(3, 6)} ${ten.slice(6)}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Which contact fields the chosen channel makes required (owner, 2026-12-08). */
export function contactRequirements(channel: string | undefined): { phone: boolean; email: boolean } {
  if (channel === 'WhatsApp' || channel === 'Llamada') return { phone: true, email: false };
  if (channel === 'Correo') return { phone: false, email: true };
  return { phone: false, email: false };
}

export const PHONE_MESSAGE: Record<string, string> = {
  WhatsApp: 'Escribe tu número a 10 dígitos para contactarte por WhatsApp',
  Llamada: 'Escribe tu número a 10 dígitos para poder llamarte',
  '': 'Escribe un número a 10 dígitos, por ejemplo 55 1234 5678',
};
export const EMAIL_REQUIRED_MESSAGE = 'Escribe tu correo para contactarte por correo';
export const EMAIL_FORMAT_MESSAGE = 'Escribe un correo válido, por ejemplo nombre@empresa.com';
export const ONE_OF_MESSAGE = 'Déjanos un teléfono o un correo para poder contactarte';

/**
 * Contact errors for the chosen channel: the field it needs is required and checked (phone: 10
 * digits; e-mail: format); the other one is optional but, when filled, must still be valid.
 * Without a channel, at least one of the two is required.
 */
export function contactErrors(channel: string | undefined, phone: string | undefined, email: string | undefined): { field: 'phone' | 'email'; message: string }[] {
  const need = contactRequirements(channel);
  const errors: { field: 'phone' | 'email'; message: string }[] = [];
  const p = (phone ?? '').trim();
  const e = (email ?? '').trim();
  const phoneMsg = PHONE_MESSAGE[channel === 'WhatsApp' || channel === 'Llamada' ? channel : ''];
  if ((need.phone && !p) || (p && !normalizeMxPhone(p))) errors.push({ field: 'phone', message: phoneMsg });
  if (need.email && !e) errors.push({ field: 'email', message: EMAIL_REQUIRED_MESSAGE });
  else if (e && !EMAIL_RE.test(e)) errors.push({ field: 'email', message: EMAIL_FORMAT_MESSAGE });
  if (!channel && !p && !e) errors.push({ field: 'phone', message: ONE_OF_MESSAGE });
  return errors;
}

/** «WhatsApp al 55 1234 5678», «Llamada al …» or «Correo a …». */
export function preferredLine(channel: string | undefined, phone: string | undefined, email: string | undefined): string {
  const ten = normalizeMxPhone(phone);
  if ((channel === 'WhatsApp' || channel === 'Llamada') && ten) return `${channel} al ${formatMxPhone(ten)}`;
  if (channel === 'Correo' && (email ?? '').trim()) return `Correo a ${(email ?? '').trim()}`;
  return channel ?? '';
}
export const STEP_NAMES = ['Qué necesitas', 'Detalles', 'Objetivo y plazo', 'Tus datos', 'Revisa y envía'];

/** Name of the goal field of a group (one per group, so the long no-JS form stays coherent). */
export const goalField = (group: string): string => `objetivo_${group}`;

export const groupOf = (value: string | undefined): BriefGroup | undefined => GROUPS.find((g) => g.value === value);

export type BriefValues = Record<string, string | string[] | undefined>;

const list = (v: BriefValues[string]): string[] => (Array.isArray(v) ? v : v ? [v] : []).map((x) => x.trim()).filter(Boolean);
const one = (v: BriefValues[string]): string => list(v).join(', ');

/** True when a field of the group applies with these answers (its `showIf` is met). */
export function fieldApplies(field: BriefField, values: BriefValues): boolean {
  return !field.showIf || list(values[field.showIf.field]).includes(field.showIf.value);
}

/** Fields of every group, for clearing what no longer applies. */
const ALL_GROUP_FIELDS = new Set(GROUPS.flatMap((g) => [...g.fields.map((f) => f.name), goalField(g.value)]));

/**
 * Answers that make sense for the chosen group: other groups' fields, fields whose `showIf` is not
 * met, and options that are not offered are dropped. Returns the clean values and the names of
 * the fields that had an answer and were dropped.
 */
export function sanitize(values: BriefValues): { values: BriefValues; dropped: string[] } {
  const group = groupOf(one(values.grupo));
  const keep = new Map<string, BriefField | 'goal'>();
  if (group) {
    for (const f of group.fields) if (fieldApplies(f, values)) keep.set(f.name, f);
    keep.set(goalField(group.value), 'goal');
  }
  const out: BriefValues = {};
  const dropped: string[] = [];
  for (const [k, v] of Object.entries(values)) {
    if (!ALL_GROUP_FIELDS.has(k)) {
      out[k] = v;
      continue;
    }
    const spec = keep.get(k);
    const allowed = spec === 'goal' ? group!.goals : spec?.options;
    const answers = list(v).filter((a) => spec && (!allowed || allowed.includes(a)));
    if (answers.length) out[k] = Array.isArray(v) ? answers : answers[0];
    if (list(v).length && answers.length < list(v).length) dropped.push(k);
  }
  return { values: out, dropped };
}

/** The WhatsApp/e-mail message: short labeled lines for the chosen group only; honeypot and internal fields left out. */
export function composeBrief(raw: BriefValues): string {
  const { values } = sanitize(raw);
  const group = groupOf(one(values.grupo));
  const rows: [string, string][] = [];
  if (group) {
    rows.push(['Servicio', `${LINE_LABEL[group.line]} · ${group.label}`]);
    for (const f of group.fields) rows.push([f.short, one(values[f.name])]);
    rows.push(['Objetivo', one(values[goalField(group.value)])]);
  }
  rows.push(
    ['Para cuándo', one(values.plazo)],
    ['Empresa', one(values.empresa)],
    ['Nombre', one(values.nombre)],
    ['Prefiere', preferredLine(one(values.canal_preferido), one(values.telefono), one(values.correo))],
    ['Contacto', contactLine(values.correo, values.telefono)],
  );
  return buildMessage('Hola, Pyramidev. Les comparto mi proyecto (brief de pyramidev.com.mx):', rows, one(values.descripcion), one(values.aviso_version));
}

/** Message of the contact form (/contacto/), same format as the brief. */
export function composeContact(values: BriefValues): string {
  const rows: [string, string][] = [
    ['Tipo de proyecto', one(values.tipo_de_proyecto)],
    ['Nombre', one(values.nombre)],
    ['Empresa', one(values.empresa)],
    ['Prefiere', preferredLine(one(values.canal_preferido), one(values.telefono), one(values.email))],
    ['Contacto', contactLine(values.email, values.telefono)],
  ];
  return buildMessage('Hola, Pyramidev. Les escribo desde el formulario de contacto de pyramidev.com.mx:', rows, one(values.mensaje), one(values.aviso_version), 'Mensaje');
}

/** E-mail and phone (normalized when valid), whatever was given. */
function contactLine(email: BriefValues[string], phone: BriefValues[string]): string {
  const ten = normalizeMxPhone(one(phone));
  return [one(email), ten ? formatMxPhone(ten) : one(phone)].filter(Boolean).join(' · ');
}

/** Greeting, one `*Label:* value` line per answered row, the comments (trimmed to the cap) and the consent line. */
function buildMessage(head: string, rows: [string, string][], rawComments: string, version: string, commentsLabel = 'Comentarios'): string {
  const foot = version ? `Acepté el aviso de privacidad (versión ${version}).` : '';
  const body = rows.filter(([, v]) => v).map(([k, v]) => `*${k}:* ${v}`);
  const build = (c: string) => [head, '', ...body, ...(c ? [`*${commentsLabel}:* ${c}`] : []), '', foot].join('\n').trim();
  let comments = rawComments.replace(/\s+/g, ' ');
  let text = build(comments);
  if (text.length > MAX_MESSAGE && comments) {
    const room = Math.max(0, comments.length - (text.length - MAX_MESSAGE) - 1);
    comments = comments.slice(0, room).trimEnd() + '…';
    text = build(comments);
  }
  return text;
}

export interface SendTarget {
  channel: 'whatsapp' | 'correo';
  label: string;
  /** wa.me link for WhatsApp; empty for e-mail (sent through the form service). */
  href: string;
  /** The message: what WhatsApp opens with, and the summary stored by the form service. */
  text: string;
}

/**
 * Where a message goes, by preferred channel (owner, 2026-12-09: «si pide wa se cree en wa si dice
 * correo sea por correo, si es llamada por wa»): WhatsApp and Llamada open WhatsApp (a call request
 * starts with «Prefiero que me llamen al …»); Correo is sent through the form service only. Every
 * channel also records the lead in the form service first (src/scripts/send-by-channel.ts).
 */
export function sendBy(channel: string, phone: string, message: string, whatsappNumber: string): SendTarget {
  if (channel === 'Correo') return { channel: 'correo', label: 'Enviar por correo', href: '', text: message };
  const ten = normalizeMxPhone(phone);
  const text = channel === 'Llamada' && ten ? `Prefiero que me llamen al ${formatMxPhone(ten)}.\n\n${message}` : message;
  return { channel: 'whatsapp', label: 'Enviar por WhatsApp', href: whatsappHref(whatsappNumber, text), text };
}

export const briefSend = (values: BriefValues, whatsappNumber: string): SendTarget =>
  sendBy(one(values.canal_preferido), one(values.telefono), composeBrief(values), whatsappNumber);

export const contactSend = (values: BriefValues, whatsappNumber: string): SendTarget =>
  sendBy(one(values.canal_preferido), one(values.telefono), composeContact(values), whatsappNumber);

export const CONTACT_SUBJECT = 'Contacto desde pyramidev.com.mx';

/**
 * Fields posted to the form service: the answers that apply (sanitize), the readable summary
 * (`resumen`), the e-mail subject (`_subject`) and the honeypot (`_gotcha`, so bots are dropped).
 */
export function leadFields(values: BriefValues, summary: string, subject: string): Record<string, string | string[]> {
  const { values: clean } = sanitize(values);
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(clean)) if (v !== undefined && (Array.isArray(v) ? v.length : v !== '')) out[k] = v;
  out.resumen = summary;
  out._subject = subject;
  return out;
}

export const whatsappHref = (number: string, text: string): string => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export const mailtoHref = (email: string, text: string): string =>
  `mailto:${email}?subject=${encodeURIComponent(BRIEF_SUBJECT)}&body=${encodeURIComponent(text)}`;
