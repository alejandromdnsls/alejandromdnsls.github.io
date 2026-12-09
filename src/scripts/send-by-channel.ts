/**
 * Send a form by the visitor's preferred channel (owner, 2026-12-09), used by /brief/ and /contacto.
 * - WhatsApp or Llamada: the lead is posted to the form service first (keepalive, ~3 s timeout,
 *   never awaited, never blocking) and the visible link opens wa.me with the message as a plain
 *   link click (app on phones, WhatsApp Web on desktop; no popup blocker involved).
 * - Correo: the lead is posted to the form service only; the page shows the confirmation, or the
 *   summary with «Copiar resumen» when the post fails.
 * Two controls carry the live label: a link for WhatsApp and a button for e-mail; one is shown.
 */
import type { SendTarget } from '../data/brief';

export type SendResult = 'whatsapp' | 'correo-ok' | 'correo-error';

export interface SendOptions {
  form: HTMLFormElement;
  endpoint: string;
  /** Validates the whole form, painting errors; false stops the send. */
  check: () => boolean;
  target: () => SendTarget;
  fields: (t: SendTarget) => Record<string, string | string[]>;
  onDone: (result: SendResult, t: SendTarget) => void;
}

/** POST to the form service; resolves true on success, false on error or after ~3 s. Never throws. */
export async function postLead(endpoint: string, fields: Record<string, string | string[]>, timeoutMs = 3000): Promise<boolean> {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const one of Array.isArray(v) ? v : [v]) body.append(k, one);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, { method: 'POST', body, headers: { Accept: 'application/json' }, keepalive: true, signal: ctrl.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function wireSendByChannel(o: SendOptions) {
  const wa = o.form.querySelector<HTMLAnchorElement>('[data-send-wa]');
  const mail = o.form.querySelector<HTMLButtonElement>('[data-send-mail]');
  const isBot = () => (o.form.querySelector<HTMLInputElement>('[name="_gotcha"]')?.value ?? '') !== '';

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
    void postLead(o.endpoint, o.fields(t));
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
    const ok = await postLead(o.endpoint, o.fields(t));
    mail.disabled = false;
    mail.textContent = label;
    o.onDone(ok ? 'correo-ok' : 'correo-error', t);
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
