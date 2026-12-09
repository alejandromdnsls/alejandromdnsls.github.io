/**
 * /preguntas-frecuentes/: every FAQ the site already answers, grouped by topic. No new copy: the
 * home FAQ (src/data/faq.ts, checked against templates/data/terms.json) and each intent page's
 * FAQ (src/data/intentPages.ts). A question already shown in an earlier topic is not repeated.
 */
import { FAQ } from './faq';
import { INTENT_PAGES } from './intentPages';

export interface FaqTopic {
  id: string;
  title: string;
  /** Page that holds the source FAQ, for «Ver la página». */
  href?: string;
  items: { question: string; answer: string }[];
}

export function faqTopics(): FaqTopic[] {
  const seen = new Set<string>();
  const keep = (items: { question: string; answer: string }[]) =>
    items.filter((i) => (seen.has(i.question) ? false : (seen.add(i.question), true))).map(({ question, answer }) => ({ question, answer }));
  const topics: FaqTopic[] = [{ id: 'como-trabajamos', title: 'Cómo trabajamos, pagos y garantía', items: keep(FAQ) }];
  for (const p of INTENT_PAGES) topics.push({ id: p.slug, title: p.serviceName, href: `/${p.slug}/`, items: keep(p.faqs) });
  return topics.filter((t) => t.items.length > 0);
}
