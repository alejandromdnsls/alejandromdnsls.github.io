# Visibility in search engines and AI assistants

Checklist for www.pyramidev.com.mx. Each item is done once by the owner (accounts are company accounts owned by the Gmail address in the brand kit; 2FA and recovery codes go in the encrypted vault) and then recorded in `src/data/site.ts`.

## On the site (already built)

- `sitemap-index.xml` (generated), `robots.txt` pointing to it, `llms.txt` with every service page and the brief.
- JSON-LD: `Organization` on every page (with `sameAs` once profiles exist), `BreadcrumbList` on every inner page, `Service` and `FAQPage` on each `/servicios/<slug>/` page, `FAQPage` on the home.
- One H1, title, description and canonical per page; `npm test` checks them (`src/checks/pages.test.mjs`).

## To do (owner)

1. **Google Search Console.** Add the domain property `pyramidev.com.mx` (DNS TXT record), submit `https://www.pyramidev.com.mx/sitemap-index.xml`, and request indexing of the five service pages and `/brief/`.
2. **Bing Webmaster Tools.** Import the property from Search Console (fastest) or verify by DNS, and submit the same sitemap. Bing also feeds Copilot and other assistants.
3. **IndexNow.** TODO(config): generate a key in Bing Webmaster Tools (IndexNow section) or any 32-character hexadecimal string, set `INDEXNOW_KEY` in `src/data/site.ts`, publish, and check that `https://www.pyramidev.com.mx/<key>.txt` returns the key. After each publish, notify the changed URLs (`https://api.indexnow.org/indexnow?url=<url>&key=<key>`) or let Bing pick them up from the sitemap. Never invent a key in the repository before it is registered.
4. **Google Business Profile.** Complete the profile (category «Empresa de software», address without interior number, phone and WhatsApp from `CONTACT` in `src/data/site.ts`, hours from the brand kit, website, services matching the service pages). Then add its public URL to `SAME_AS`.
5. **Profiles for `sameAs`.** TODO(config): add the public URLs of the company profiles (LinkedIn company page, Facebook page, YouTube channel, Google Business Profile) to `SAME_AS` in `src/data/site.ts`. Empty entries are skipped. Only company profiles, never personal ones.
6. **Booking link.** TODO(config): create a Google Calendar appointment schedule and set `SCHEDULER_URL`; every «Agenda una llamada» button then opens it in a new tab. While empty, those buttons go to /contacto and WhatsApp stays the first action.
7. **Product demos.** TODO(config): set `DEMO_URLS.ticketax` and `DEMO_URLS.livilinq` to the public demo environments (fictitious data only); the «Pruébalo» buttons appear on their case studies.
8. **Scores.** After each publish, run PageSpeed Insights on `https://pyramidev.com.mx/` and update `SITE_SCORES` (values and date) so «Este sitio es la prueba» shows real numbers.
