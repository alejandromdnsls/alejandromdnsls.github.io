/**
 * Browser side of Cloudflare Turnstile on /contacto and /brief/ (antispam S2), the same widget as the other
 * Pyramidev sites. The form renders a `[data-turnstile]` container with the public site key (TURNSTILE_SITE_KEY in
 * src/data/site.ts); the script loads only on those two pages (explicit render). The widget is managed with
 * `appearance: interaction-only` (most people see nothing), action `contacto`, Spanish and the site's theme. The
 * send script asks for the token right before posting (waiting briefly when it is not ready; the Worker decides
 * without it) and resets the widget after each submission, since a token is single-use.
 */
export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Field the Worker reads the token from. */
export const TURNSTILE_FIELD = 'cf-turnstile-response';

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string | undefined;
  reset: (id?: string) => void;
  remove?: (id?: string) => void;
}
type TurnstileWindow = Pick<Window, 'document' | 'matchMedia'> & { turnstile?: TurnstileApi };

export interface TurnstileHandle {
  /** The current token; waits up to `waitMs` for the widget, then returns ''. */
  token: (waitMs?: number) => Promise<string>;
  reset: () => void;
}

/** The site's active theme: the toggle (`data-theme` on <html>) or, without a choice, the system preference. */
export function siteTheme(win: Pick<TurnstileWindow, 'document' | 'matchMedia'> = window): 'dark' | 'light' {
  const t = win.document.documentElement.getAttribute('data-theme');
  if (t === 'dark' || t === 'light') return t;
  return win.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export interface MountOptions {
  onError?: () => void;
  win?: TurnstileWindow;
}

export function mountTurnstile(container: HTMLElement | null, { onError = () => {}, win = window as unknown as TurnstileWindow }: MountOptions = {}): TurnstileHandle | null {
  const sitekey = container?.dataset.sitekey;
  if (!container || !sitekey) return null;
  let id: string | undefined;
  let current = '';

  const render = (): void => {
    if (!win.turnstile || id !== undefined) return;
    id = win.turnstile.render(container, {
      sitekey,
      action: 'contacto',
      appearance: 'interaction-only',
      language: 'es',
      theme: siteTheme(win),
      // The token travels in the posted fields; no hidden input in the form.
      'response-field': false,
      callback: (t: string) => (current = t),
      'expired-callback': () => (current = ''),
      'error-callback': () => {
        current = '';
        onError();
        return true;
      },
    });
  };

  // The theme toggle changes data-theme on <html>: render again with the new theme.
  let shown = siteTheme(win);
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      if (siteTheme(win) === shown || id === undefined || !win.turnstile?.remove) return;
      shown = siteTheme(win);
      win.turnstile.remove(id);
      id = undefined;
      current = '';
      render();
    }).observe(win.document.documentElement as unknown as Node, { attributes: true, attributeFilter: ['data-theme'] });
  }

  if (win.turnstile) render();
  else {
    const doc = win.document;
    let script = doc.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT}"]`);
    if (!script) {
      script = doc.createElement('script');
      script.src = TURNSTILE_SCRIPT;
      script.async = true;
      doc.head.append(script);
    }
    script.addEventListener('load', render);
    script.addEventListener('error', onError);
  }

  return {
    async token(waitMs = 2500) {
      const end = Date.now() + waitMs;
      while (!current && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
      return current;
    },
    reset() {
      current = '';
      if (id !== undefined) win.turnstile?.reset(id);
    },
  };
}
