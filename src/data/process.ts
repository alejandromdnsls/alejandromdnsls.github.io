/**
 * Pyramidev's development process, in four steps. Source for the "Cómo trabajamos"
 * section of the home page.
 */
export interface ProcessStep {
  title: string;
  text: string;
  /** What the client receives at the end of the step (consistent with templates/data/terms.json). */
  deliverable?: string;
}

export const PROCESS_STEPS: ProcessStep[] = [
  { title: 'Entender', text: 'Platicamos con quienes operan el proceso hoy. Vemos cómo se hace, dónde se pierde tiempo y qué no puede fallar.', deliverable: 'Resumen de tu proceso actual y de lo que no puede fallar.' },
  { title: 'Proponer', text: 'Te entregamos un alcance por etapas, con tiempos y costo para cada una. Empezamos por lo que más valor da.', deliverable: 'Propuesta por etapas con alcance, tiempo y costo de cada una.' },
  { title: 'Construir', text: 'Entregamos por etapas, para que puedas probar cada avance con tu equipo y corregir a tiempo.', deliverable: 'Versiones que pruebas con tu equipo y aceptas por escrito en cada hito.' },
  { title: 'Acompañar', text: 'Ponemos el sistema en operación, capacitamos a tu equipo y seguimos disponibles para soporte y mejoras.', deliverable: 'Sistema en operación, capacitación, documentación, 90 días de garantía y el código fuente al liquidar el pago total.' },
];
