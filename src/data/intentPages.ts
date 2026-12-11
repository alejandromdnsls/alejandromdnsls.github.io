/**
 * SEO intent pages: one page per real search (keyword research in the workspace
 * `marketing/pyramidev/seo/investigacion-palabras-clave-2026-12.md`). `/servicios` stays the hub;
 * each page goes deeper into one search and links back to its service section.
 *
 * Copy is es-MX in the site's «tú» register and uses only facts the brand kit
 * (`marketing/kits/pyramidev.json`), `src/data/services.ts`, the case studies and
 * `templates/data/terms.json` hold. The validated copy lives in `marketing/pyramidev/landing/<slug>.json`.
 * No figures besides «10 años» (kit claim): the marketing validator rejects any other number.
 * `src/data/intentPages.test.mjs` checks the built pages.
 */
// Type-only import: this module is also loaded by `node --test`, which cannot resolve extensionless runtime imports.
import type { ProcessStep } from './process';
// Explicit .mjs runtime import (resolvable by `node --test` too): website package prices come from the catalog, never typed here.
import { WEB_PACKAGES, cheapestPackage, fromPriceLabel, packagesByPrice } from './webPackages.mjs';

export interface IntentFaq {
  question: string;
  answer: string;
}

export interface IntentCase {
  /** Case study slug (src/content/cases); only published, nameable cases. */
  id: string;
  text: string;
}

export interface IntentPage {
  slug: string;
  /** Service section of /servicios this page deepens (src/data/services.ts slug). */
  service: string;
  /** Brief group preselected from this page (`/brief/?grupo=…`, src/data/brief.ts GROUPS). */
  briefGroup: string;
  /** <title>, at most 60 characters. */
  title: string;
  /** Meta description, 50 to 155 characters. Also the Service JSON-LD description. */
  description: string;
  /** Short label for the footer, the /servicios links and the breadcrumb. */
  breadcrumb: string;
  /** Service JSON-LD name and serviceType. */
  serviceName: string;
  eyebrow: string;
  h1: string;
  lead: string;
  /** Prefilled WhatsApp message for this page. */
  whatsappMessage: string;
  problem: { title: string; paragraphs: string[] };
  solution: { title: string; intro: string; items: string[]; proof: string };
  /** Without `steps`, the page shows the site's development process (src/data/process.ts). */
  process: { title: string; lead: string; steps?: ProcessStep[] };
  cases: { title: string; items: IntentCase[] };
  faqs: IntentFaq[];
  /** Slugs of other intent pages to link at the end. */
  related: string[];
  cta: { title: string; text: string };
  /** Hero proof chips: short labels taken from the page's own copy (no new claims). */
  chips: string[];
  /** Hero art: the home pipeline with one station highlighted, or a page vignette in the same style. */
  visual: { kind: 'pipeline'; station: number } | { kind: 'printer' | 'cfdi'; label: string };
}

const EXPERIENCE = 'Somos un equipo con más de 10 años desarrollando software, en la Ciudad de México.';
const IP_ANSWER =
  'Tuyo: en desarrollos a la medida, el código fuente y los derechos sobre lo que entregamos pasan a ti al liquidar el pago total. Los componentes que ya teníamos se te licencian para usarlos con tu sistema.';
const DEV_PROCESS_LEAD =
  'Cada etapa tiene su alcance, tiempo y costo. Cualquier cambio al alcance se cotiza por escrito con su impacto en costo y en tiempo, y no se ejecuta sin tu aprobación por escrito.';

export const INTENT_PAGES: IntentPage[] = [
  {
    slug: 'desarrollo-de-software-a-la-medida',
    briefGroup: 'sistema',
    service: 'desarrollo-a-medida',
    title: 'Desarrollo de software a la medida en CDMX | Pyramidev',
    description:
      'Desarrollo de software a la medida para empresas en México: entrega por etapas, cambios por escrito y el código es tuyo al liquidar. Equipo en CDMX.',
    breadcrumb: 'Software a la medida',
    serviceName: 'Desarrollo de software a la medida',
    eyebrow: 'Desarrollo de software a la medida · CDMX',
    h1: 'Desarrollo de software a la medida para tu operación',
    lead: 'Construimos el sistema que tu empresa necesita cuando lo que hay en el mercado no alcanza: partimos de tu proceso real, entregamos por etapas y te dejamos el código.',
    whatsappMessage: 'Hola, vengo de la página de software a la medida de Pyramidev y me gustaría platicar sobre un proyecto.',
    problem: {
      title: 'Cuándo tiene sentido un software a la medida',
      paragraphs: [
        'Muchas empresas operan con una mezcla de hojas de cálculo, chats y un sistema comercial que cubre la mitad del proceso. Funciona mientras el volumen es bajo. Cuando crece, la misma información se captura dos o tres veces, nadie sabe cuál versión es la buena y los errores se descubren tarde, cuando ya costaron dinero.',
        'Un software a la medida conviene cuando tu forma de operar es parte de lo que te distingue y ningún sistema comercial la cubre sin forzarla. También cuando tienes un sistema que ya nadie puede mantener y necesitas reconstruirlo sin detener la operación. Si un producto estándar resuelve tu proceso, te lo decimos: no tiene caso construir lo que ya existe.',
      ],
    },
    solution: {
      title: 'Qué construimos',
      intro: 'Partimos de cómo trabaja tu equipo hoy y diseñamos el sistema alrededor de ese proceso, no al revés. Lo que construimos suele combinar varias de estas piezas:',
      items: [
        'Aplicaciones web y móviles para cada rol de tu operación.',
        'Sistemas internos que reemplazan hojas de cálculo y procesos manuales.',
        'Integración con los sistemas que ya usas: ERP, pagos, facturación y correo.',
        'Automatización de tareas repetitivas y flujos de aprobación.',
        'Código documentado, puesta en operación y soporte posterior a la entrega.',
      ],
      proof: `${EXPERIENCE} Trabajamos con pocos clientes a la vez y en proyectos grandes, para darle a cada uno la atención que su operación necesita.`,
    },
    process: { title: 'Cómo trabajamos', lead: DEV_PROCESS_LEAD },
    cases: {
      title: 'Casos relacionados',
      items: [
        { id: 'smac', text: 'Una gestoría de trámites vehiculares dejó las hojas de cálculo: panel para el equipo, portal de rastreo para el cliente final y sitio público para cotizar.' },
        { id: 'cobaempak', text: 'ERP a la medida para una empresa de empaques: cotizaciones, órdenes de trabajo, inventario, compras, cobranza y CRM en un solo sistema.' },
      ],
    },
    faqs: [
      {
        question: '¿Cuánto cuesta un software a la medida?',
        answer: 'Depende del alcance, de las integraciones y de cuántos roles usarán el sistema. Por eso cotizamos por etapas, cada una con su alcance, tiempo y costo, y empezamos por la que más valor da a tu operación.',
      },
      {
        question: '¿Cuánto tiempo tarda el desarrollo?',
        answer: 'Lo definimos en la propuesta, etapa por etapa. Entregamos avances que puedes probar con tu equipo, así que no esperas al final para ver el sistema funcionando.',
      },
      { question: '¿De quién es el código al terminar?', answer: IP_ANSWER },
      {
        question: '¿Qué pasa si cambian los requisitos a mitad del proyecto?',
        answer: 'Es normal que pase. Cada cambio se cotiza por escrito con su impacto en costo y en tiempo, y no se hace nada sin tu aprobación por escrito.',
      },
      {
        question: '¿Tengo que estar en la Ciudad de México para trabajar con ustedes?',
        answer: 'No. Estamos en la Ciudad de México y el seguimiento puede hacerse en línea, así que la ubicación de tu empresa no es un obstáculo.',
      },
    ],
    related: ['desarrollo-de-aplicaciones-web-y-moviles', 'erp-a-la-medida', 'integracion-facturacion-cfdi'],
    cta: { title: 'Cuéntanos qué proceso quieres resolver', text: 'Escríbenos por WhatsApp, entendemos tu operación y te proponemos un plan de trabajo por etapas, con alcance y tiempos.' },
    chips: ['Entrega por etapas', 'Cambios por escrito', 'El código es tuyo al liquidar'],
    visual: { kind: 'pipeline', station: 2 },
  },
  {
    slug: 'desarrollo-de-aplicaciones-web-y-moviles',
    briefGroup: 'app',
    service: 'desarrollo-a-medida',
    title: 'Desarrollo de aplicaciones web y móviles | Pyramidev',
    description:
      'Aplicaciones web y móviles a la medida para tu empresa: una pantalla para cada rol, conectadas a la misma información y a tus sistemas. Pyramidev, CDMX.',
    breadcrumb: 'Aplicaciones web y móviles',
    serviceName: 'Desarrollo de aplicaciones web y móviles',
    eyebrow: 'Aplicaciones web y móviles',
    h1: 'Desarrollo de aplicaciones web y móviles para empresas',
    lead: 'Diseñamos apps y sistemas web para quienes operan tu negocio todos los días y para tus clientes: cada quien ve lo que necesita, sobre la misma información.',
    whatsappMessage: 'Hola, vengo de la página de aplicaciones web y móviles de Pyramidev y me gustaría platicar sobre un proyecto.',
    problem: {
      title: 'Una app sola no resuelve la operación',
      paragraphs: [
        'Es común empezar por la app y descubrir después que no habla con nada. Los datos se capturan otra vez en el sistema interno, los clientes llaman para preguntar cómo va su pedido y el equipo trabaja con dos versiones de la verdad.',
        'La aplicación que funciona es la que forma parte de un sistema: el panel de la administración, la app de quien está en campo, en caja o en caseta, y el portal del cliente final leen y escriben la misma información. Así, lo que pasa en un lugar se ve en todos, sin llamadas ni capturas dobles.',
      ],
    },
    solution: {
      title: 'Qué desarrollamos',
      intro: 'Pensamos primero en los roles y después en las pantallas. Para cada persona que usará el sistema definimos qué necesita ver, qué puede cambiar y desde qué dispositivo.',
      items: [
        'Paneles web para la administración y la dirección, con permisos por rol.',
        'Apps móviles para quien opera en campo, en caja o en caseta.',
        'Portales para el cliente final: consultar un avance, subir un comprobante o descargar un documento.',
        'Notificaciones por WhatsApp y correo cuando cambia algo importante.',
        'Integración con pagos, facturación y los sistemas que ya usas.',
      ],
      proof: `${EXPERIENCE} Diseñamos las pantallas pensando en quien las usa todos los días, sea cajero, vigilante o cliente final.`,
    },
    process: { title: 'Cómo trabajamos', lead: DEV_PROCESS_LEAD },
    cases: {
      title: 'Casos relacionados',
      items: [
        { id: 'smac', text: 'Portal de rastreo para una gestoría: el cliente consulta el avance de su trámite con su folio y los últimos dígitos de la placa, sin crear una cuenta.' },
        { id: 'livilinq', text: 'Producto propio de Pyramidev para condominios y fraccionamientos: panel web para la administración y app para residentes con pases QR, reservaciones y comunicados.' },
      ],
    },
    faqs: [
      {
        question: '¿Conviene una app instalable o una aplicación web?',
        answer: 'Depende de quién la usa y de si necesita funciones del teléfono, como la cámara o las notificaciones. Lo definimos contigo al inicio, y muchas veces la respuesta combina las dos.',
      },
      {
        question: '¿La aplicación se conecta con los sistemas que ya tengo?',
        answer: 'Sí, cuando el sistema lo permite: la integramos con tu ERP, tus pagos, tu facturación o tu correo para que la información no se capture dos veces.',
      },
      {
        question: '¿Cuánto cuesta desarrollar una aplicación?',
        answer: 'Depende de los roles, las pantallas y las integraciones. Cotizamos por etapas, cada una con su alcance, tiempo y costo, para que empieces por lo indispensable.',
      },
      {
        question: '¿Mis clientes tienen que crear una cuenta?',
        answer: 'No siempre. Para consultas sencillas, como el avance de un trámite, basta un folio y un dato de verificación, como en el portal de rastreo que hicimos para SMAC.',
      },
      {
        question: '¿Quién da mantenimiento a la aplicación después de la entrega?',
        answer: 'Seguimos disponibles para soporte y mejoras después de ponerla en operación. Además, el código es tuyo al liquidar el pago total, así que tú decides quién la mantiene.',
      },
    ],
    related: ['desarrollo-de-software-a-la-medida', 'erp-a-la-medida'],
    cta: { title: 'Cuéntanos quién usará tu aplicación', text: 'Escríbenos por WhatsApp con los roles y el proceso que quieres cubrir; te proponemos qué construir primero.' },
    chips: ['Una pantalla para cada rol', 'La misma información', 'Conectadas a tus sistemas'],
    visual: { kind: 'pipeline', station: 1 },
  },
  {
    slug: 'erp-a-la-medida',
    briefGroup: 'sistema',
    service: 'operacion-integral',
    title: 'ERP a la medida para empresas en México | Pyramidev',
    description:
      'ERP a la medida del tamaño de tu operación: cotizaciones, inventario, compras y cobranza en un solo sistema, sin hojas de cálculo. Pyramidev, CDMX.',
    breadcrumb: 'ERP a la medida',
    serviceName: 'ERP a la medida',
    eyebrow: 'ERP a la medida',
    h1: 'ERP a la medida para empresas que ya no caben en una hoja de cálculo',
    lead: 'Juntamos cotizaciones, inventario, compras y cobranza en un solo sistema construido sobre tu proceso, por módulos y al ritmo de tu operación.',
    whatsappMessage: 'Hola, vengo de la página de ERP a la medida de Pyramidev y me gustaría platicar sobre mi operación.',
    problem: {
      title: 'Señales de que necesitas un ERP',
      paragraphs: [
        'Cada área tiene su propia versión de los datos. Ventas cotiza en un archivo, almacén lleva otro y cobranza reconstruye el estado de cuenta a mano. Cerrar el mes toma días y nadie puede responder rápido cuánto se vendió, qué hay en inventario o qué falta por cobrar.',
        'Un ERP comercial puede ser la respuesta, y si cubre tu operación te lo recomendamos. Un ERP a la medida conviene cuando tu proceso tiene pasos propios, como cotizaciones con revisiones, producción por pedido o reglas de cobranza particulares, que un sistema estándar te obligaría a cambiar o a seguir llevando por fuera.',
      ],
    },
    solution: {
      title: 'Qué incluye un ERP a la medida',
      intro: 'Construimos solo los módulos que tu operación usa y los conectamos entre sí, para que un pedido pase de la cotización a la entrega y al cobro sin capturarlo otra vez.',
      items: [
        'Cotizaciones con revisiones y conversión a pedido.',
        'Órdenes de trabajo, inventario, compras y entregas.',
        'Cobranza, estados de cuenta y CRM.',
        'Permisos por rol y bitácora de cada cambio.',
        'Exportaciones a hoja de cálculo e integración con tu facturación.',
      ],
      proof: `${EXPERIENCE} Cada módulo se entrega funcionando, para que tu equipo lo use y nos diga qué ajustar antes de pasar al siguiente.`,
    },
    process: { title: 'Cómo trabajamos', lead: DEV_PROCESS_LEAD },
    cases: {
      title: 'Casos relacionados',
      items: [
        { id: 'cobaempak', text: 'ERP a la medida para una empresa de empaques que llevaba cotizaciones, producción, inventario y cobranza en herramientas separadas. Hoy todo vive en un solo sistema, con control de flotilla.' },
        { id: 'smac', text: 'Sistema de punta a punta para una gestoría: trámites, plazos, citas y avisos al cliente en un solo lugar, en lugar de hojas de cálculo.' },
      ],
    },
    faqs: [
      {
        question: '¿Qué conviene más, un ERP comercial o uno a la medida?',
        answer: 'Si un ERP comercial cubre tu proceso sin forzarlo, suele ser la opción más rápida. El ERP a la medida conviene cuando tu operación tiene pasos propios que el estándar no cubre o que tendrías que seguir llevando por fuera.',
      },
      {
        question: '¿Se puede empezar por un solo módulo?',
        answer: 'Sí. Proponemos el ERP por etapas y empezamos por el módulo que más tiempo o errores te ahorra; los demás se conectan después a la misma información.',
      },
      {
        question: '¿Qué pasa con la información que hoy tengo en Excel?',
        answer: 'La importamos. Revisamos cada archivo, definimos cómo pasa al sistema y validamos los datos antes de crear registros.',
      },
      {
        question: '¿El ERP puede emitir facturas?',
        answer: 'Sí: lo conectamos con un proveedor autorizado de certificación (PAC) para emitir tus CFDI desde el mismo sistema, sin capturar la venta otra vez.',
      },
      { question: '¿De quién es el sistema al terminar?', answer: IP_ANSWER },
    ],
    related: ['desarrollo-de-software-a-la-medida', 'integracion-facturacion-cfdi', 'desarrollo-de-aplicaciones-web-y-moviles'],
    cta: { title: 'Cuéntanos cómo opera hoy tu empresa', text: 'Escríbenos por WhatsApp y te proponemos por qué módulo empezar, con su alcance y sus tiempos.' },
    chips: ['Un solo sistema', 'Por módulos', 'Sin hojas de cálculo'],
    visual: { kind: 'pipeline', station: 4 },
  },
  {
    slug: 'integracion-facturacion-cfdi',
    briefGroup: 'integraciones',
    service: 'pagos',
    title: 'Integración de facturación electrónica CFDI | Pyramidev',
    description:
      'Conectamos tu sistema con un PAC para timbrar CFDI, conciliar cobros, emitir la factura global y ofrecer autofacturación a tus clientes. Pyramidev, CDMX.',
    breadcrumb: 'Facturación electrónica CFDI',
    serviceName: 'Integración de facturación electrónica CFDI',
    eyebrow: 'Facturación electrónica CFDI',
    h1: 'Integración de facturación electrónica CFDI con tu sistema',
    lead: 'Conectamos tu sistema con un proveedor autorizado de certificación (PAC) para que cada cobro quede registrado, conciliado y, cuando aplica, facturado sin capturarlo otra vez.',
    whatsappMessage: 'Hola, vengo de la página de facturación electrónica CFDI de Pyramidev y me gustaría integrar la facturación con mi sistema.',
    problem: {
      title: 'Facturar por fuera cuesta tiempo y errores',
      paragraphs: [
        'Cuando el sistema de ventas y el de facturación no hablan entre sí, alguien copia los datos de uno a otro. Las facturas salen tarde, los importes no siempre coinciden con lo cobrado y la factura global de fin de mes se arma a mano.',
        'Integrar la facturación no es solo conectarse al PAC. Hay que cuidar los certificados de cada RFC o sucursal, las cancelaciones, la conciliación con los cobros y lo que pasa cuando el cliente pide su factura días después de pagar.',
      ],
    },
    solution: {
      title: 'Qué integramos',
      intro: 'Trabajamos con el PAC que elijas y nos encargamos de la operación alrededor del timbrado, para que la factura salga de la misma información que el cobro.',
      items: [
        'Timbrado de CFDI desde tu sistema, con un PAC autorizado por el SAT.',
        'Facturas globales de lo que no se facturó en el periodo.',
        'Autofacturación para que tu cliente final pida su factura sin pasar por caja.',
        'Conciliación automática de cobros con tarjeta y en línea.',
        'Manejo de certificados por sucursal.',
      ],
      proof: `${EXPERIENCE} Además de integrar la facturación en sistemas de clientes, la operamos en Ticketax, nuestro producto de autofacturación.`,
    },
    process: { title: 'Cómo trabajamos', lead: DEV_PROCESS_LEAD },
    cases: {
      title: 'Caso relacionado',
      items: [
        { id: 'ticketax', text: 'Producto propio de Pyramidev: el cliente de un estacionamiento factura su boleto desde un portal o por WhatsApp, y el operador emite la factura global de lo que nadie facturó.' },
      ],
    },
    faqs: [
      {
        question: '¿Ustedes son un PAC?',
        answer: 'No. Somos desarrolladores: conectamos tu sistema con un PAC autorizado por el SAT, que es quien certifica cada CFDI.',
      },
      {
        question: '¿Puedo seguir usando mi PAC actual?',
        answer: 'En general sí, si ofrece una forma de integración para sistemas. Revisamos su documentación al inicio y, si no conviene, te explicamos por qué.',
      },
      {
        question: '¿Qué es la autofacturación?',
        answer: 'Es un portal, o un canal como WhatsApp, donde tu cliente captura los datos de su compra y recibe su factura sin intervención de tu equipo. Es lo que hace Ticketax para estacionamientos.',
      },
      {
        question: '¿Qué pasa con las ventas que nadie facturó?',
        answer: 'Se incluyen en la factura global del periodo. El sistema la prepara con los cobros que no se facturaron de forma individual.',
      },
      {
        question: '¿Qué necesito para empezar?',
        answer: 'El certificado de sello digital (CSD) de cada RFC que va a facturar, el acceso al PAC que vayas a usar y una explicación de cómo cobras hoy. Con eso revisamos tu sistema y te proponemos la integración por etapas.',
      },
      {
        question: '¿También integran los cobros con tarjeta?',
        answer: 'Sí: conectamos terminales y pagos en línea con adquirentes como Getnet y BBVA, y conciliamos cada cobro con su factura.',
      },
    ],
    related: ['erp-a-la-medida', 'desarrollo-de-software-a-la-medida', 'impresoras-termicas-y-etiquetas-qr'],
    cta: { title: 'Cuéntanos cómo facturas hoy', text: 'Escríbenos por WhatsApp con tu sistema actual y tu PAC; te decimos cómo integrarlos y por dónde empezar.' },
    chips: ['PAC autorizado por el SAT', 'Factura global', 'Autofacturación'],
    visual: { kind: 'cfdi', label: 'Terminal de cobro de la que sale una factura CFDI que queda timbrada.' },
  },
  {
    slug: 'impresoras-termicas-y-etiquetas-qr',
    briefGroup: 'equipo',
    service: 'impresion-etiquetas',
    title: 'Impresoras térmicas y etiquetas con QR | Pyramidev',
    description:
      'Suministro e instalación de impresoras térmicas, etiquetas autoadheribles con el QR de cada sucursal o caja y consumibles, con garantía del fabricante.',
    breadcrumb: 'Impresoras y etiquetas con QR',
    serviceName: 'Suministro de impresoras térmicas y etiquetas con QR',
    eyebrow: 'Equipo de impresión y etiquetas',
    h1: 'Impresoras térmicas y etiquetas con QR, instaladas y listas para usar',
    lead: 'Suministramos el equipo de impresión que tu operación necesita y lo dejamos funcionando: impresoras para tickets y etiquetas, y etiquetas con el QR de cada sucursal o caja.',
    whatsappMessage: 'Hola, vengo de la página de impresoras y etiquetas de Pyramidev y me gustaría cotizar equipo.',
    problem: {
      title: 'Comprar el equipo es la parte fácil',
      paragraphs: [
        'Una impresora térmica se consigue en cualquier tienda en línea. Lo que cuesta trabajo es elegir la que sirve para tu uso, conectarla con tu sistema, calibrarla para el tamaño de tu ticket o de tu etiqueta y que tu equipo sepa resolver lo básico sin llamar a soporte.',
        'Con las etiquetas pasa algo parecido: cada sucursal o caja necesita su propio código QR, impreso con buena calidad, en un material que aguante el uso diario y pegado donde tus clientes lo encuentren. Si el código no se lee, el cliente no llega a donde tenía que llegar.',
      ],
    },
    solution: {
      title: 'Qué incluye',
      intro: 'Es una línea de venta de equipo, independiente del desarrollo de software. Te ayudamos a elegir el equipo según lo que vas a imprimir y el sistema que lo va a usar, y se cotiza según el número de cajas, sucursales y equipos que tengas.',
      items: [
        'Impresoras térmicas para tickets y etiquetas, con conexión USB o Ethernet.',
        'Etiquetas autoadheribles con el QR de cada sucursal o caja, listas para pegar.',
        'Instalación, calibración y capacitación de tu equipo.',
        'Rollos y consumibles para reposición.',
        'Garantía del fabricante en el equipo.',
      ],
      proof: 'Somos un equipo que también desarrolla software, así que dejamos la impresora probada con el sistema que la va a usar, no solo conectada.',
    },
    process: {
      title: 'Cómo lo hacemos',
      lead: 'Cada equipo y cada consumible se cotiza por escrito, con las condiciones del fabricante.',
      steps: [
        { title: 'Revisar', text: 'Vemos cuántas cajas, sucursales y equipos tienes, qué vas a imprimir y con qué sistema.' },
        { title: 'Cotizar', text: 'Te enviamos una cotización por escrito con cada equipo y consumible.' },
        { title: 'Instalar', text: 'Instalamos, calibramos y hacemos pruebas de impresión con tu sistema, junto con tu equipo.' },
        { title: 'Reponer', text: 'Te surtimos rollos y etiquetas cuando los necesites, con el mismo formato.' },
      ],
    },
    cases: {
      title: 'Caso relacionado',
      items: [
        { id: 'ticketax', text: 'En Ticketax, el producto de Pyramidev para facturar boletos de estacionamiento, las etiquetas pueden llevar dos códigos QR: uno al portal de autofacturación y otro al WhatsApp de la sucursal, para que el cliente elija cómo resolver.' },
      ],
    },
    faqs: [
      {
        question: '¿Qué impresora térmica necesito?',
        answer: 'Depende de lo que vas a imprimir, tickets, etiquetas o ambos, y del ancho del rollo. La elegimos contigo según tu uso y la conexión disponible, USB o Ethernet.',
      },
      {
        question: '¿Instalan el equipo?',
        answer: 'Sí. Lo instalamos, lo calibramos para tu ticket o tu etiqueta y capacitamos a tu equipo para el uso diario y el cambio de consumibles.',
      },
      {
        question: '¿Qué garantía tiene el equipo?',
        answer: 'La garantía del fabricante. Las condiciones de cada equipo se indican en la cotización.',
      },
      {
        question: '¿También surten rollos y etiquetas?',
        answer: 'Sí, surtimos rollos y etiquetas para reposición. Cuéntanos qué necesitas reponer y te lo cotizamos.',
      },
      {
        question: '¿A dónde lleva el código QR de las etiquetas?',
        answer: 'A la dirección que tú definas, por ejemplo tu portal de autofacturación, tu WhatsApp, un formulario o una página de tu sitio. Si quieres dar las dos opciones, imprimimos en la misma etiqueta un QR a la autofacturación y otro a tu WhatsApp. Cada sucursal o caja puede llevar sus propios códigos.',
      },
      {
        question: '¿Tengo que contratar un desarrollo para comprar el equipo?',
        answer: 'No. La venta de equipo es una línea independiente, con su propia cotización. Si además necesitas un sistema, se cotiza por separado.',
      },
    ],
    related: ['integracion-facturacion-cfdi', 'desarrollo-de-software-a-la-medida'],
    cta: { title: 'Cuéntanos cuántas cajas y sucursales tienes', text: 'Escríbenos por WhatsApp y te enviamos una cotización por escrito del equipo y los consumibles.' },
    chips: ['Instalación y calibración', 'QR de cada sucursal o caja', 'Garantía del fabricante'],
    visual: { kind: 'printer', label: 'Impresora térmica que imprime una etiqueta con dos códigos QR: uno a la autofacturación y otro a tu WhatsApp.' },
  },
  {
    slug: 'paginas-web-y-landing-pages',
    briefGroup: 'sitio',
    service: 'desarrollo-a-medida',
    title: 'Páginas web y landing pages para negocios | Pyramidev',
    description:
      'Páginas web y landing pages para tu negocio, con formulario, botón de WhatsApp y SEO básico. Paquetes con precio publicado; dominio y hosting a tu nombre.',
    breadcrumb: 'Páginas web y landing pages',
    serviceName: 'Diseño y desarrollo de páginas web y landing pages',
    eyebrow: 'Páginas web y landing pages',
    h1: 'Páginas web y landing pages para negocios',
    lead: `Una página clara que explique lo que haces y te traiga contactos por formulario y WhatsApp. ${fromPriceLabel()}, con el dominio y el hosting a tu nombre.`,
    whatsappMessage: 'Hola, vengo de pyramidev.com.mx: me interesa una página web o landing page para mi negocio.',
    problem: {
      title: 'Una página que no trae contactos no sirve',
      paragraphs: [
        'Muchos sitios se ven bien y aun así no generan mensajes: el visitante no entiende en segundos qué ofreces, no encuentra cómo escribirte o el formulario se pierde entre tanto texto.',
        'Otro problema común es no saber de quién es el sitio. Si el dominio o el hosting están a nombre de quien lo hizo, cambiar de proveedor se vuelve difícil. Por eso los contratas a tu nombre y nosotros los configuramos.',
      ],
    },
    solution: {
      title: 'Qué incluye tu página',
      intro: 'Diseñamos una página enfocada en una sola acción: que te escriban. Elige el paquete según cuánto contenido tienes listo y cuántas páginas necesitas.',
      items: [
        'Propuesta de diseño con tu marca, pensada primero para el teléfono.',
        'Formulario de contacto y botón de WhatsApp en cada página.',
        'SEO básico y alta en Google Search Console con mapa del sitio.',
        'Datos de contacto protegidos contra bots y publicación de tu aviso de privacidad.',
        'Dominio y hosting a tu nombre: los contratas tú y nosotros los configuramos.',
      ],
      proof: 'Somos un equipo con más de 10 años desarrollando software, así que tu página queda lista para crecer: más páginas, un blog o un asistente cuando los necesites.',
    },
    process: {
      title: 'Cómo la hacemos',
      lead: 'El paquete y los extras que elijas quedan por escrito en la cotización, con su precio y su tiempo de entrega.',
      steps: [
        { title: 'Elegir', text: 'Platicamos qué ofreces y a quién, y eliges el paquete que te conviene.' },
        { title: 'Reunir', text: 'Nos compartes tu logotipo, tus fotos y, según el paquete, tus textos o la información para redactarlos.' },
        { title: 'Diseñar', text: 'Te mostramos la propuesta y la ajustamos con tus comentarios, según las rondas de tu paquete.' },
        { title: 'Publicar', text: 'Configuramos tu dominio y tu hosting, publicamos la página y te entregamos los accesos.' },
      ],
    },
    cases: {
      title: 'Caso relacionado',
      items: [
        { id: 'smac', text: 'Además del sistema de operación, la gestoría tiene su sitio público para que sus clientes coticen trámites.' },
      ],
    },
    faqs: [
      {
        question: `¿Qué diferencia hay entre ${cheapestPackage().name} y ${WEB_PACKAGES.packages.find((p) => p.id === 'esencial')!.name}?`,
        answer: `Las dos son una página con hasta seis secciones, formulario y botón de WhatsApp. En ${cheapestPackage().name} tú entregas los textos y las fotos; en ${WEB_PACKAGES.packages.find((p) => p.id === 'esencial')!.name} los redactamos nosotros y además configuramos tu perfil de Google Business Profile.`,
      },
      {
        question: '¿Cuánto tarda en estar lista mi página?',
        answer: `${cheapestPackage().name} se entrega en ${cheapestPackage().delivery_label}. Los demás paquetes tienen su tiempo estimado en la tabla de paquetes y se confirma en la cotización.`,
      },
      {
        question: '¿El dominio y el hosting están incluidos en el precio?',
        answer: 'No. Se contratan a tu nombre y los pagas directamente a cada proveedor; nosotros los configuramos. Así el sitio siempre es tuyo, aunque cambies de proveedor.',
      },
      {
        question: '¿Cuántas rondas de cambios incluye cada paquete?',
        answer: `${packagesByPrice().map((p) => `${p.name}: ${p.design_rounds === 1 ? 'una ronda' : `${p.design_rounds} rondas`}`).join('; ')}. Los cambios adicionales se cotizan por escrito antes de hacerlos.`,
      },
      {
        question: '¿Puedo agregar más páginas o un blog después?',
        answer: 'Sí. Se agregan como extras con el precio de la tabla, o te enviamos una cotización por escrito antes de hacer el cambio.',
      },
      {
        question: '¿Cómo se paga?',
        answer: `${WEB_PACKAGES.billing} La forma de pago queda en la cotización.`,
      },
    ],
    related: ['desarrollo-de-aplicaciones-web-y-moviles', 'desarrollo-de-software-a-la-medida'],
    cta: { title: 'Cuéntanos qué necesita tu página', text: 'Escríbenos por WhatsApp con tu giro y lo que quieres lograr; te decimos qué paquete te conviene.' },
    chips: [fromPriceLabel(), 'Dominio y hosting a tu nombre', 'Formulario y WhatsApp'],
    visual: { kind: 'pipeline', station: 4 },
  },
];

export const intentPage = (slug: string): IntentPage => {
  const page = INTENT_PAGES.find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown intent page: ${slug}`);
  return page;
};

export const intentFaqJsonLd = (page: IntentPage): Record<string, unknown> => ({
  '@type': 'FAQPage',
  mainEntity: page.faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
});
