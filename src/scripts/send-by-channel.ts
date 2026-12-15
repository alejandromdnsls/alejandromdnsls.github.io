/**
 * Send a form by the visitor's preferred channel (owner, 2026-12-09), used by /brief/ and /contacto.
 * - WhatsApp or Llamada: the lead is posted to the form service first (keepalive, ~15 s timeout,
 *   never awaited, never blocking) and the visible link opens wa.me with the message as a plain
 *   link click (app on phones, WhatsApp Web on desktop; no popup blocker involved).
 * - Correo: the lead is posted to the form service only; the page shows the confirmation, or the
 *   summary with «Copiar resumen» when the post fails.
 * Two controls carry the live label: a link for WhatsApp and a button for e-mail; one is shown.
 * The form service is the «pyramidev-contacto» Worker (FORM_ENDPOINT, antispam S6); with a Turnstile widget the
 * token goes with every post (`cf-turnstile-response`, antispam S2) and the widget is reset afterwards.
 */
import type { SendTarget } from '../data/brief';
import { TURNSTILE_FIELD, type TurnstileHandle } from './turnstile.ts';

export type SendResult = 'whatsapp' | 'correo-ok' | 'correo-error';

export interface SendOptions {
  form: HTMLFormElement;
  endpoint: string;
  /** Validates the whole form, painting errors; false stops the send. */
  check: () => boolean;
  target: () => SendTarget;
  fields: (t: SendTarget) => Record<string, string | string[]>;
  /** `message`: the Worker's es-MX reason when it rejected the post (e.g. the Turnstile check). */
  onDone: (result: SendResult, t: SendTarget, message?: string) => void;
  /** Turnstile widget of the form (src/scripts/turnstile.ts); null when the page has none. */
  turnstile?: TurnstileHandle | null;
}

export interface PostResult {
  ok: boolean;
  /** The Worker's es-MX error, when it answered one. */
  message?: string;
}

/** POST to the form service; ok on success, the Worker's message on a rejection, `{ ok: false }` on a network error or after ~15 s (the Worker checks Turnstile and then sends the e-mail, which can take several seconds). Never throws. */
export async function postLead(endpoint: string, fields: Record<string, string | string[]>, timeoutMs = 15000): Promise<PostResult> {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const one of Array.isArray(v) ? v : [v]) body.append(k, one);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, { method: 'POST', body, headers: { Accept: 'application/json' }, keepalive: true, signal: ctrl.signal });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
    return typeof data?.error === 'string' && data.error ? { ok: false, message: data.error } : { ok: false };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export function wireSendByChannel(o: SendOptions) {
  const wa = o.form.querySelector<HTMLAnchorElement>('[data-send-wa]');
  const mail = o.form.querySelector<HTMLButtonElement>('[data-send-mail]');
  const isBot = () => (o.form.querySelector<HTMLInputElement>('[name="_gotcha"]')?.value ?? '') !== '';
  /** The answers plus the Turnstile token (waits briefly for it); the widget is reset after each post. */
  const send = async (t: SendTarget): Promise<PostResult> => {
    const fields = o.fields(t);
    if (o.turnstile) fields[TURNSTILE_FIELD] = await o.turnstile.token();
    const result = await postLead(o.endpoint, fields);
    o.turnstile?.reset();
    return result;
  };

  const refresh = () => {
    const t = o.target();
    if (wa) {
      wa.hidden = t.channel !== 'whatsapp';
      if (t.href) wa.href = t.href;
    }
    if (mail) mail.hidden = t.channel !== 'correo';
  };

  wa?.addEventListener('click', (ev) => {
    if (!o.check()) {
      ev.preventDefault();
      return;
    }
    const t = o.target();
    wa.href = t.href;
    if (isBot()) {
      ev.preventDefault();
      o.onDone('whatsapp', t);
      return;
    }
    // Record the lead first; the link then opens WhatsApp without waiting for the answer.
    void send(t);
    setTimeout(() => o.onDone('whatsapp', t), 0);
  });

  mail?.addEventListener('click', async () => {
    if (!o.check()) return;
    const t = o.target();
    if (isBot()) {
      o.onDone('correo-ok', t);
      return;
    }
    const label = mail.textContent;
    mail.disabled = true;
    mail.textContent = 'Enviando…';
    const result = await send(t);
    mail.disabled = false;
    mail.textContent = label;
    o.onDone(result.ok ? 'correo-ok' : 'correo-error', t, result.message);
  });

  o.form.addEventListener('input', refresh);
  o.form.addEventListener('change', refresh);
  refresh();
  return { refresh };
}

/** «Copiar resumen»: clipboard, or select the text when the clipboard is not available. */
export async function copySummary(text: string, holder: HTMLElement | null, status: HTMLElement | null) {
  try {
    await navigator.clipboard.writeText(text);
    if (status) status.textContent = 'Resumen copiado.';
  } catch {
    if (holder) {
      const range = document.createRange();
      range.selectNodeContents(holder);
      const sel = getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    if (status) status.textContent = 'Selecciona el resumen y cópialo con tu teclado.';
  }
}
