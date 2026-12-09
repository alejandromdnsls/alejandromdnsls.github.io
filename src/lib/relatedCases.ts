/**
 * Links between intent pages (src/data/intentPages.ts) and case studies (src/content/cases).
 * A case relates to an intent page when the page lists it (with its validated sentence) or when
 * the case's services include the page's service. Confidential cases never appear on intent
 * pages (their titles describe the client). Dependency-free for tests.
 */
export interface CaseLite {
  id: string;
  kind: string;
  services: string[];
}
export interface IntentLite {
  slug: string;
  service: string;
  cases: { items: { id: string; text: string }[] };
}

/** Case ids for an intent page: the page's own list first, then the cases of the same service. */
export function relatedCaseIds(page: IntentLite, cases: CaseLite[]): string[] {
  const visible = new Map(cases.filter((c) => c.kind !== 'confidencial').map((c) => [c.id, c]));
  const ids = page.cases.items.map((i) => i.id).filter((id) => visible.has(id));
  for (const c of visible.values()) if (c.services.includes(page.service) && !ids.includes(c.id)) ids.push(c.id);
  return ids;
}

/** Intent pages a case belongs to (the inverse of relatedCaseIds). */
export function intentPagesForCase<P extends IntentLite>(c: CaseLite, pages: P[], cases: CaseLite[]): P[] {
  return pages.filter((p) => relatedCaseIds(p, cases).includes(c.id));
}
