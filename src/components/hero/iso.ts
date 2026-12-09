// Isometric drawing kit shared by the home scene and the intent-page vignettes: x runs down-right, y down-left,
// z up. Each scene creates its own kit, so the extents it collects give that scene's viewBox.
export type V3 = [number, number, number];
export type P2 = [number, number];

export const C = Math.cos(Math.PI / 6);
export const n = (v: number) => Math.round(v * 100) / 100;
export const P = (x: number, y: number, z: number): P2 => [(x - y) * C, (x + y) / 2 - z];

export function createIso() {
  const ext: P2[] = [];
  const poly = (list: V3[], cls: string) => {
    const pts = list.map(([x, y, z]) => {
      const p = P(x, y, z);
      ext.push(p);
      return p.map(n).join(',');
    });
    return `<polygon points="${pts.join(' ')}" class="${cls}"/>`;
  };
  /** A box with its three visible faces: top (t), left (l, the +y face) and right (r, the +x face). */
  const box = (x: number, y: number, z: number, w: number, d: number, h: number, k: string) =>
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], `${k} t`) +
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], `${k} l`) +
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], `${k} r`);
  /** Flat face coordinates (u right, v down, world units) mapped onto the +y face whose top-left corner is (x, y, z). */
  const onFace = (x: number, y: number, z: number, body: string) => {
    const [ox, oy] = P(x, y, z);
    return `<g transform="matrix(${n(C)} 0.5 0 1 ${n(ox)} ${n(oy)})">${body}</g>`;
  };
  const line = (a: P2, b: P2, cls: string) => `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" class="${cls}"/>`;
  /** viewBox of everything drawn so far, plus a margin. */
  const viewBox = (m = 4) => {
    const xs = ext.map((p) => p[0]);
    const ys = ext.map((p) => p[1]);
    const [x0, y0] = [Math.min(...xs) - m, Math.min(...ys) - m];
    return `${n(x0)} ${n(y0)} ${n(Math.max(...xs) + m - x0)} ${n(Math.max(...ys) + m - y0)}`;
  };
  return { ext, poly, box, onFace, line, viewBox };
}

// ── Pipeline motion: one 12 s cycle, the packet reaches station i at i × 20 %, everything resets at 96 %.
export const CYCLE = 12;
export const arrive = (i: number) => i * 20;
export const RESET = 96;
/** Instant on/off window (steps), for lights, labels and card text: never a partial opacity on text. */
export const win = (name: string, s: number, e: number, prop = 'opacity', off = '0', on = '1') =>
  `@keyframes ${name}{0%{${prop}:${s === 0 ? on : off}}${s ? `${s}%{${prop}:${on}}` : ''}${e < 100 ? `${e}%{${prop}:${off}}` : ''}}`;
/** Wraps rules so motion exists only when the visitor allows it. */
export const motionOnly = (rules: string) => `@media (prefers-reduced-motion: no-preference){${rules}}`;
