/** es-MX number words for small counts shown in copy («seis áreas»); digits above twelve. Dependency-free. */
const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];

/** Feminine form, for nouns such as «áreas». */
export const numberWordEs = (n: number): string => (Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n));
