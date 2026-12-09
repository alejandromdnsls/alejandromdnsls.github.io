import type { APIRoute } from 'astro';
import { TECH, techIconId } from '../data/tech';

/**
 * External SVG sprite for the tools marquee (simple-icons paths, CC0). Kept out of the HTML so
 * the home page stays light; the marquee references it with <use href="/tech-icons.svg#id">.
 */
export const GET: APIRoute = () => {
  const symbols = TECH.filter((t) => t.path)
    .map((t) => `<symbol id="${techIconId(t.name)}" viewBox="0 0 24 24"><path d="${t.path}"/></symbol>`)
    .join('');
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`, {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
};
