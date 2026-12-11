/**
 * Conversion events, provider-agnostic.
 *
 * Markup declares what to measure:
 * - `data-track="<event>"` on a link or button counts a click;
 * - `data-track-view="<event>"` on a section counts once, the first time it
 *   is seen;
 * - every other `data-track-<key>="<value>"` attribute on the same element
 *   becomes a property (`data-track-location="hero"` → `{ location: 'hero' }`).
 *
 * `track()` always dispatches a `site:track` CustomEvent on `window` (QA and
 * tests listen to it) and forwards the event only when a provider script is
 * on the page (Umami exposes `window.umami.track`). Without a provider
 * nothing is sent and nothing is stored.
 */
export const TRACK_EVENT = 'site:track';

export type TrackProps = Record<string, string>;

export interface TrackDetail {
  name: string;
  props: TrackProps;
}

interface UmamiLike {
  track: (name: string, data?: TrackProps) => unknown;
}

export function track(name: string, props: TrackProps = {}): void {
  if (!name) return;
  try {
    window.dispatchEvent(new CustomEvent<TrackDetail>(TRACK_EVENT, { detail: { name, props } }));
    const umami = (window as unknown as { umami?: UmamiLike }).umami;
    if (umami && typeof umami.track === 'function') umami.track(name, props);
  } catch {
    // Measurement must never break a click or a page.
  }
}

/** `data-track-<key>` attributes of an element, except the event names themselves. */
export function trackProps(el: Element): TrackProps {
  const props: TrackProps = {};
  for (const attr of Array.from(el.attributes)) {
    if (!attr.name.startsWith('data-track-') || attr.name === 'data-track-view') continue;
    props[attr.name.slice('data-track-'.length)] = attr.value;
  }
  return props;
}

export function initClickTracking(doc: Document = document): void {
  doc.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-track]') : null;
      if (target) track(target.getAttribute('data-track') ?? '', trackProps(target));
    },
    true,
  );
}

/**
 * A section counts as seen once its top reaches the upper 60 % of the viewport.
 * A ratio threshold would never fire for sections taller than the viewport.
 */
export function initViewTracking(doc: Document = document): void {
  const targets = doc.querySelectorAll('[data-track-view]');
  if (!targets.length || typeof IntersectionObserver === 'undefined') return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        track(entry.target.getAttribute('data-track-view') ?? '', trackProps(entry.target));
      }
    },
    { threshold: 0, rootMargin: '0px 0px -40% 0px' },
  );
  targets.forEach((el) => observer.observe(el));
}

/**
 * `form_start` on the first input and `form_abandon` when the page is left
 * after starting without a confirmed submit. Field values are never read:
 * only the name of the last field touched. Call the returned function once
 * the submit succeeded (it also fires `form_submit`).
 */
export function initFormTracking(form: HTMLFormElement, formId: string): () => void {
  let started = false;
  let submitted = false;
  let lastField = '';
  form.addEventListener('input', (event) => {
    const field = event.target as Partial<HTMLInputElement> | null;
    if (field?.name) lastField = field.name;
    if (started) return;
    started = true;
    track('form_start', { form: formId });
  });
  window.addEventListener('pagehide', () => {
    if (!form.isConnected) return;
    if (started && !submitted) track('form_abandon', { form: formId, last_field: lastField });
  });
  return () => {
    submitted = true;
    track('form_submit', { form: formId });
  };
}

export function initTracking(doc: Document = document): void {
  try {
    initClickTracking(doc);
    initViewTracking(doc);
  } catch {
    // Never let measurement break the page.
  }
}
