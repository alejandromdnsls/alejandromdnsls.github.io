import type { APIRoute, GetStaticPaths } from 'astro';
import { INDEXNOW_KEY } from '../data/site';

/**
 * IndexNow key file (/<key>.txt containing the key). Published only when INDEXNOW_KEY is set
 * in src/data/site.ts; while it is empty no file is built. See docs/visibilidad-ia.md.
 */
export const getStaticPaths: GetStaticPaths = () => (INDEXNOW_KEY ? [{ params: { indexnow: INDEXNOW_KEY } }] : []);

export const GET: APIRoute = () => new Response(INDEXNOW_KEY, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
