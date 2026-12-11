// Website packages of the software line, read from `src/data/web-packages.json`, a copy of the workspace source of
// truth `templates/data/web-packages.json` (the site is published from `web/` alone, so it cannot read templates/).
// `webPackages.test.mjs` keeps both files equal. Prices are never typed in the site: every price comes from here.
// Owner decision 2026-12-09: website package prices are the only prices the site publishes, and only on
// /paginas-web-y-landing-pages (exception recorded in marketing/kits/pyramidev.json `price_exceptions`).
import catalog from './web-packages.json' with { type: 'json' };

export const WEB_PACKAGES = catalog;

/** $5,000 style, whole pesos (same format as the quotes' `mxn0`). */
export const mxn0 = (n) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

/** Packages from the cheapest to the most complete. */
export const packagesByPrice = () => [...catalog.packages].sort((a, b) => a.price - b.price);

/** The cheapest package: the «desde» price of the site. */
export const cheapestPackage = () => packagesByPrice()[0];

/** «Desde $5,000 MXN + IVA». */
export const fromPriceLabel = () => `Desde ${mxn0(cheapestPackage().price)} MXN + IVA`;

/** Every price string the site may print: package prices and extra price labels. */
export const publishablePrices = () => [
  ...catalog.packages.map((p) => mxn0(p.price)),
  ...catalog.extras.map((e) => e.price_label),
];
