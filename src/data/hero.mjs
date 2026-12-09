// Home hero «La fábrica viva» (owner approval, 2026-12-05): copy lives here once and is validated in
// marketing/pyramidev/landing/hero-variantes.json (check-mkt.mjs); hero.test.mjs keeps both equal.

export const HERO_COPY = {
  eyebrow: 'Desarrollo de software a la medida · CDMX',
  title: 'Software a la medida para operaciones que no pueden detenerse.',
  // Desktop line breaks (owner: «título en 4 líneas»); joined with spaces they are exactly `title`.
  titleLines: ['Software a la medida', 'para operaciones', 'que no pueden', 'detenerse.'],
  sub: 'Diseñamos y construimos sistemas para tu proceso, sobre todo para el sector público, donde cada cifra tiene que cuadrar.',
  ctaPrimary: 'Agenda una llamada',
  ctaSecondary: 'Ver casos de estudio',
  pause: 'Pausar animación',
  fabrica: {
    art: 'Línea de producción de software: una idea pasa por diseño, código y prueba hasta llegar a producción. En cada estación aparece su resultado: una nota con la idea, un boceto, tres líneas de código, una lista de pruebas en verde y un tablero en producción.',
    stations: ['Idea', 'Diseño', 'Código', 'Prueba', 'Producción'],
    live: 'En producción',
    stageLabel: 'Etapa actual',
    statusLabel: 'Estado',
    status: ['En construcción', 'Pruebas en verde', 'Desplegado a producción'],
    proof: ['Pago por etapas aceptadas', 'El código es tuyo al liquidar', 'Más de 10 años desarrollando software'],
    tiles: [
      { title: 'Software a la medida', text: 'Sistemas para tu proceso.' },
      { title: 'Apps web y móviles', text: 'Para tu equipo y tus usuarios.' },
      { title: 'Facturación CFDI', text: 'Timbrado integrado a tu operación.' },
      { title: 'Equipo e impresión', text: 'Impresoras térmicas y etiquetas QR.' },
    ],
  },
};
