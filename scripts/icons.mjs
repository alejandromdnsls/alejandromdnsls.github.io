// Icon set from the real isotipo (src/assets/brand/isotipo-*.png; never redrawn or recolored):
// favicon.ico (16 and 32, PNG entries), favicon.svg (light/dark by prefers-color-scheme),
// icon-192.png, icon-512.png, icon-maskable-512.png (isotipo inside the 80% safe zone) and
// site.webmanifest. Colors from src/styles/brand-tokens.css. Run: npm run icons; commit public/.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const tokens = readFileSync(join(root, 'src/styles/brand-tokens.css'), 'utf8');
const token = (name) => tokens.match(new RegExp(`--pv-${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
const WHITE = token('white');
const light = join(root, 'src/assets/brand/isotipo-light.png');
const dark = join(root, 'src/assets/brand/isotipo-dark.png');

/** Isotipo centered on a square canvas; `share` is the part of the side it may use. */
async function square(src, size, share, background) {
  const inner = Math.round(size * share);
  const mark = await sharp(src).resize({ width: inner, height: inner, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: mark, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** ICO container with PNG entries (supported by every current browser). */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
const white = { r: parseInt(WHITE.slice(1, 3), 16), g: parseInt(WHITE.slice(3, 5), 16), b: parseInt(WHITE.slice(5, 7), 16), alpha: 1 };

const fav = await Promise.all([16, 32].map(async (size) => ({ size, data: await square(light, size, 1, transparent) })));
writeFileSync(join(pub, 'favicon.ico'), ico(fav));

const b64 = async (src) => (await square(src, 64, 1, transparent)).toString('base64');
writeFileSync(
  join(pub, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64"><style>.d{display:none}@media (prefers-color-scheme:dark){.l{display:none}.d{display:inline}}</style><image class="l" width="64" height="64" href="data:image/png;base64,${await b64(light)}"/><image class="d" width="64" height="64" href="data:image/png;base64,${await b64(dark)}"/></svg>\n`,
);

writeFileSync(join(pub, 'icon-192.png'), await square(light, 192, 0.76, white));
writeFileSync(join(pub, 'icon-512.png'), await square(light, 512, 0.76, white));
writeFileSync(join(pub, 'icon-maskable-512.png'), await square(light, 512, 0.6, white));

const manifest = {
  name: 'Pyramidev',
  short_name: 'Pyramidev',
  description: 'Desarrollo de software a la medida en México.',
  lang: 'es-MX',
  start_url: '/',
  scope: '/',
  display: 'browser',
  background_color: WHITE,
  theme_color: WHITE,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(join(pub, 'site.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
console.log('icons: favicon.ico, favicon.svg, icon-192, icon-512, icon-maskable-512, site.webmanifest');
