/**
 * Site-wide contact and integration config. One place, reused everywhere.
 */

export const SITE_URL = 'https://www.pyramidev.com.mx';

export const CONTACT = {
  email: 'hola@pyramidev.com.mx',
  phone: { display: '+52 55 2190 2339', tel: '+525521902339' },
  // Public WhatsApp number (digits only, country code first).
  whatsapp: { display: '+52 55 2190 2339', number: '525521902339' },
  location: 'CDMX, México',
} as const;

/** Build variables (absent in node tests); the PUBLIC_* overrides below are for local checks only. */
const buildEnv: Readonly<Record<string, unknown>> = import.meta.env ?? {};
const fromEnv = (key: string): string => {
  const value = buildEnv[key];
  return typeof value === 'string' ? value.trim() : '';
};

/**
 * Form service: the «pyramidev-contacto» Cloudflare Worker (workspace `workers/contacto-web/`, antispam S6), which
 * checks every lead (Turnstile, honeypot, limits, spam marking) and e-mails it to hola@. Contact and brief post here;
 * without JavaScript the forms post here directly. Named in the privacy notice. Rollback: point it back to the
 * previous form service (docs/infrastructure.md of the workspace). `PUBLIC_FORM_ENDPOINT` overrides it only for a
 * local end-to-end check against `wrangler dev`.
 */
export const FORM_ENDPOINT = fromEnv('PUBLIC_FORM_ENDPOINT') || 'https://pyramidev-contacto.pyramidev.workers.dev/contacto';

/**
 * Cloudflare Turnstile site key (public; widget «Formularios Pyramidev», antispam S2/S5). The secret lives only in
 * the Worker. `PUBLIC_TURNSTILE_SITE_KEY` overrides it only for local checks with Cloudflare's test keys.
 */
export const TURNSTILE_SITE_KEY = fromEnv('PUBLIC_TURNSTILE_SITE_KEY') || '0x4AAAAAAGvzKD5irvDRPOVl';

/**
 * Office hours (brand kit; owner, 2026-12-08: «con sabado esta bien»), shown on /contacto and in
 * the Organization JSON-LD (one OpeningHoursSpecification per range).
 */
export const HOURS = {
  text: 'Lunes a viernes, de 9:00 a 18:00; sábado, de 9:00 a 14:00 (hora del centro de México)',
  ranges: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
    { days: ['Saturday'], opens: '09:00', closes: '14:00' },
  ],
} as const;

/** How long we take to answer a message (owner, 2026-12-08). */
export const RESPONSE_TIME = '1 día hábil';

/** «Qué pasa después de escribirnos», on /contacto and /brief/. */
export const NEXT_STEPS = [
  `Leemos tu mensaje y te respondemos en ${RESPONSE_TIME} por el medio que elegiste.`,
  'Agendamos una llamada con quienes operan el proceso hoy.',
  'Te proponemos un plan de trabajo con alcance y tiempos.',
] as const;

const WHATSAPP_MESSAGE = 'Hola, vengo del sitio de Pyramidev y me gustaría platicar sobre un proyecto.';
export const WHATSAPP_URL = `https://wa.me/${CONTACT.whatsapp.number}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

/** WhatsApp link with a page-specific prefilled message. */
export const whatsappLink = (message: string): string =>
  `https://wa.me/${CONTACT.whatsapp.number}?text=${encodeURIComponent(message)}`;

/**
 * TODO(config): paste the booking link (Google Calendar appointment page, Cal.com, ...).
 * Empty = every "Agenda una llamada" button goes to /contacto; WhatsApp stays the first action.
 */
export const SCHEDULER_URL = '';

/** Destination and link attributes for every "Agenda una llamada" button. */
export const schedulerLink = SCHEDULER_URL
  ? { href: SCHEDULER_URL, target: '_blank', rel: 'noopener' }
  : { href: '/contacto', target: undefined, rel: undefined };

/**
 * TODO(config): analytics, from the build environment (never committed):
 * PUBLIC_ANALYTICS_PROVIDER=cloudflare and PUBLIC_ANALYTICS_SITE_ID=<site token>. Unset = nothing is rendered.
 * `cloudflareToken` is the Cloudflare Web Analytics site token (cookieless). When set, the beacon
 * is written inert and loads only after the visitor accepts analytics in the consent banner
 * (components/legal/ConsentBanner.astro); the cookie policy and the privacy notice then list it.
 * Bump COOKIE_POLICY and PRIVACY_NOTICE in data/legal.ts when this changes.
 */
export const ANALYTICS = {
  cloudflareToken: fromEnv('PUBLIC_ANALYTICS_PROVIDER').toLowerCase() === 'cloudflare' ? fromEnv('PUBLIC_ANALYTICS_SITE_ID') : '',
} as const;

/** True when a non-essential tool is configured: the consent banner and «Configurar cookies» render only then. */
export const HAS_NON_ESSENTIAL: boolean = Boolean(ANALYTICS.cloudflareToken);

/**
 * TODO(config): public demo environments of the products, with fictitious data. Empty = the
 * «Pruébalo» button of that case study is not rendered.
 */
export const DEMO_URLS: Record<string, string> = {
  ticketax: '',
  livilinq: '',
};

/** Demo URL of a case study, or null when none is configured. */
export const demoUrlFor = (caseId: string): string | null => DEMO_URLS[caseId]?.trim() || null;

/**
 * TODO(config): official public profiles of Pyramidev, used as `sameAs` of the Organization
 * JSON-LD. Empty entries are skipped. Only company profiles; never a personal profile.
 */
export const SAME_AS: { network: string; url: string }[] = [
  { network: 'LinkedIn', url: '' },
  { network: 'Facebook', url: '' },
  { network: 'YouTube', url: '' },
  { network: 'Google Business Profile', url: '' },
];

/** Non-empty, trimmed profile URLs. */
export const sameAsProfiles = (urls: string[]): string[] => urls.map((u) => u.trim()).filter(Boolean);

/**
 * TODO(config): IndexNow key. Empty = no key file is published. When set, the build publishes
 * /<key>.txt containing the key (src/pages/[indexnow].txt.ts). See docs/visibilidad-ia.md.
 */
export const INDEXNOW_KEY = '';

/** URL measured by the «Este sitio es la prueba» PageSpeed link. */
export const PAGESPEED_TARGET = 'https://pyramidev.com.mx/';

/**
 * Lighthouse scores shown in «Este sitio es la prueba» (mobile, 0–100). Real measurements only:
 * re-measure with PageSpeed Insights on the live domain after each publish and update the values
 * and the date.
 */
export const SITE_SCORES = {
  performance: 100,
  accessibility: 100,
  bestPractices: 100,
  seo: 100,
  measuredOn: '8 de diciembre de 2026',
  source: 'Lighthouse móvil sobre la versión actual del sitio, antes de publicarla',
} as const;
