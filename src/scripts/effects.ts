/**
 * Site effects (owner, 2026-12-08: the preview effects became the default). Only transform and
 * opacity move and nothing changes layout (no CLS); under prefers-reduced-motion nothing animates
 * and the final state shows. The glass floating header is CSS only (global.css, DESIGN.md §6).
 *
 * TODO(content): the case screenshot scroll on hover (commit 082770c) stays off until
 * scripts/sync-case-shots.mjs can save full-page captures from the product landing previews.
 */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** «Este sitio es la prueba»: the scores count from 0 to their real value when they enter the viewport. */
function countUp() {
  if (reduced() || !('IntersectionObserver' in window)) return;
  const nums = Array.from(document.querySelectorAll<HTMLElement>('[data-countup]'));
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      io.unobserve(el);
      const end = Number(el.dataset.countup);
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / 900);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.6 });
  for (const n of nums) {
    // Start from 0 only while still off screen, so a visible number never jumps back.
    if (n.getBoundingClientRect().top > innerHeight) n.textContent = '0';
    io.observe(n);
  }
}

/** Fallback for the «Cuatro pasos» line where scroll-driven animations are not supported. */
function stepsLine() {
  if (reduced() || CSS.supports('animation-timeline: view()') || !('IntersectionObserver' in window)) return;
  const section = document.querySelector<HTMLElement>('[data-steps]');
  const fill = section?.querySelector<HTMLElement>('[data-steps-fill]');
  if (!section || !fill) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) fill.style.transform = `scaleX(${Math.min(1, Math.max(0, e.intersectionRatio * 1.4))})`;
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  io.observe(section);
}

try { countUp(); } catch (e) { console.error(e); }
try { stepsLine(); } catch (e) { console.error(e); }
