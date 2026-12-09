/** One breadcrumb after «Inicio». `path` is site-relative with a trailing slash. */
export interface Crumb {
  name: string;
  path: string;
}

/** Full trail, home first. */
export const trail = (items: Crumb[]): Crumb[] => [{ name: 'Inicio', path: '/' }, ...items];

/** BreadcrumbList JSON-LD for the same trail shown on the page. */
export const breadcrumbJsonLd = (items: Crumb[], site: URL | undefined): Record<string, unknown> => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail(items).map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: new URL(item.path, site).href,
  })),
});
