// Per-page social image (1200×630 PNG) generated after `astro build` from each page's og:title:
// Base Oscura background, the real logotipo (never redrawn), the isotipo watermark at low opacity
// (letterhead rule) and the title in Inter Tight outlined to paths (no system fonts). Colors come
// from src/styles/brand-tokens.css. Writes dist/og/<slug>.png for every og:image under /og/.
// Run: node scripts/og-images.mjs (part of `npm run build`).
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const require = createRequire(import.meta.url);

const tokens = readFileSync(join(root, 'src/styles/brand-tokens.css'), 'utf8');
const token = (name) => {
  const v = tokens.match(new RegExp(`--pv-${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  if (!v) throw new Error(`token --pv-${name} not found`);
  return v;
};
const C = { ink: token('ink'), white: token('white'), lilac: token('lilac'), sky: token('sky'), line: token('ink-line'), blue: token('blue-tint') };

const fontDir = join(dirname(require.resolve('@fontsource/inter-tight/package.json')), 'files');
const load = (file) => {
  const buf = readFileSync(join(fontDir, file));
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  delete font.tables.gsub; // opentype.js 2.0 cannot apply some GSUB lookups; titles need no ligatures.
  return font;
};
const regular = load('inter-tight-latin-400-normal.woff');
const medium = load('inter-tight-latin-500-normal.woff');

const f2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? '0' : String(v);
};
const pathData = (cmds) =>
  cmds
    .map((c) =>
      c.type === 'M' || c.type === 'L'
        ? `${c.type}${f2(c.x)} ${f2(c.y)}`
        : c.type === 'Q'
          ? `Q${f2(c.x1)} ${f2(c.y1)} ${f2(c.x)} ${f2(c.y)}`
          : c.type === 'C'
            ? `C${f2(c.x1)} ${f2(c.y1)} ${f2(c.x2)} ${f2(c.y2)} ${f2(c.x)} ${f2(c.y)}`
            : 'Z',
    )
    .join('');
const text = (font, s, size, x, y, fill) => `<path d="${pathData(font.getPath(s, x, y, size, { kerning: true }).commands)}" fill="${fill}"/>`;
const width = (font, s, size) => font.getAdvanceWidth(s, size, { kerning: true });

/** Greedy wrap into at most `max` lines; the last line gets an ellipsis when needed. */
export function wrap(font, s, size, maxWidth, max) {
  const lines = [];
  let line = '';
  for (const w of s.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (width(font, next, size) <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (width(font, `${last}…`, size) > maxWidth && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '));
  kept[max - 1] = `${last}…`;
  return kept;
}

/** Kicker above the title, from the first path segment of the page. */
const INTENT = ['desarrollo-de-software-a-la-medida', 'desarrollo-de-aplicaciones-web-y-moviles', 'erp-a-la-medida', 'integracion-facturacion-cfdi', 'impresoras-termicas-y-etiquetas-qr', 'paginas-web-y-landing-pages'];
function kicker(slug) {
  const first = slug.split('-')[0];
  if (slug === 'inicio') return 'Software a la medida · CDMX';
  if (slug === 'servicios' || INTENT.includes(slug)) return 'Servicios';
  if (slug === 'casos' || first === 'casos') return 'Casos de estudio';
  const map = { contacto: 'Contacto', brief: 'Brief del proyecto', nosotros: 'Nosotros', 'preguntas-frecuentes': 'Preguntas frecuentes', 'aviso-de-privacidad': 'Legal', terminos: 'Legal', 'politica-de-cookies': 'Legal' };
  return map[slug] ?? 'Pyramidev';
}

const W = 1200;
const H = 630;
const PAD = 80;

function svg(title, kick) {
  let size = 64;
  let lines = wrap(medium, title, size, W - 2 * PAD - 120, 3);
  if (lines.length === 3) {
    size = 54;
    lines = wrap(medium, title, size, W - 2 * PAD - 120, 3);
  }
  const lineH = size * 1.12;
  const top = 330 - ((lines.length - 1) * lineH) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${C.ink}"/>
  <rect x="${PAD}" y="${top - size - 46}" width="36" height="3" fill="${C.blue}"/>
  ${text(medium, kick, 24, PAD + 50, top - size - 36, C.sky)}
  ${lines.map((l, i) => text(medium, l, size, PAD, top + i * lineH, C.white)).join('\n  ')}
  <rect x="${PAD}" y="520" width="${W - 2 * PAD}" height="1" fill="${C.line}"/>
  ${text(regular, 'Desarrollo de software a la medida en México', 24, PAD, 572, C.lilac)}
  ${text(medium, 'pyramidev.com.mx', 24, W - PAD - width(medium, 'pyramidev.com.mx', 24), 572, C.sky)}
</svg>`;
}

const pages = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) pages.push(p);
  }
};

async function main() {
  walk(dist);
  mkdirSync(join(dist, 'og'), { recursive: true });
  // Real brand files, composited (never recolored or redrawn).
  const logo = await sharp(join(root, 'public/logo-dark.png')).resize({ width: 300 }).toBuffer();
  const mark = await sharp(join(root, 'src/assets/brand/isotipo-dark.png'))
    .resize({ width: 520 })
    .ensureAlpha()
    .linear([1, 1, 1, 0.14], [0, 0, 0, 0])
    .toBuffer();
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const done = new Set();
  for (const file of pages) {
    const html = readFileSync(file, 'utf8');
    const image = html.match(/<meta property="og:image" content="[^"]*?(\/og\/[a-z0-9-]+\.png)"/)?.[1];
    const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
    if (!image || !ogTitle || done.has(image)) continue;
    done.add(image);
    const title = decode(ogTitle).replace(/\s*\|\s*Pyramidev$/, '').trim() || 'Pyramidev';
    const slug = image.slice(4, -4);
    await sharp(Buffer.from(svg(title, kicker(slug))))
      .composite([
        { input: mark, left: W - 400, top: H - 420 },
        { input: logo, left: PAD, top: 64 },
      ])
      .png({ compressionLevel: 9 })
      .toFile(join(dist, image));
  }
  console.log(`og-images: ${done.size} images in dist/og/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
