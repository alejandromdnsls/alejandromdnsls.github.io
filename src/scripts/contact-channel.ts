/**
 * «¿Cómo prefieres que te contactemos?»: the chosen channel decides which contact field is required
 * (src/data/brief.ts `contactErrors`, owner 2026-12-08). WhatsApp or Llamada → phone required
 * (10 digits, +52 and separators accepted); Correo → e-mail required. The marker «(obligatorio)» /
 * «(opcional)», `required` and `aria-required` follow the choice live; changing the choice
 * re-validates what was typed without clearing it.
 *
 * Without JavaScript nothing is enforced (the forms are `novalidate`); the labels then ask for
 * at least one of the two, and the rule runs only client-side when JavaScript is available.
 */
import { contactErrors, contactRequirements } from '../data/brief';
import { setFieldError, type FieldError } from './form-validation';

export interface ContactChannel {
  /** Validates both fields with the current channel, paints inline errors and returns them. */
  check(): FieldError[];
}

export function wireContactChannel(form: HTMLFormElement, phoneId: string, emailId: string): ContactChannel {
  const phone = form.querySelector<HTMLInputElement>(`#${phoneId}`);
  const email = form.querySelector<HTMLInputElement>(`#${emailId}`);
  const holderOf = (el: HTMLElement | null) => el?.closest<HTMLElement>('[data-field]') ?? null;
  const channel = () => form.querySelector<HTMLInputElement>('input[name="canal_preferido"]:checked')?.value;
  const touched = new Set<HTMLInputElement>();

  const setRequired = (el: HTMLInputElement | null, required: boolean) => {
    if (!el) return;
    el.required = required;
    el.setAttribute('aria-required', String(required));
    const mark = holderOf(el)?.querySelector('[data-req-mark]');
    if (mark) mark.textContent = required ? ' (obligatorio)' : ' (opcional)';
  };

  const errorsFor = () => contactErrors(channel(), phone?.value, email?.value);

  const paint = (only?: Set<HTMLInputElement>) => {
    const errors = errorsFor();
    const out: FieldError[] = [];
    for (const [el, key] of [[phone, 'phone'], [email, 'email']] as const) {
      const holder = holderOf(el);
      if (!el || !holder || (only && !only.has(el))) continue;
      const err = errors.find((e) => e.field === key);
      setFieldError(holder, err ? err.message : null);
      if (err) out.push({ holder, target: el, label: holder.querySelector('label')?.textContent?.replace(/\((obligatorio|opcional)\)/g, '').trim() ?? '', message: err.message });
    }
    return out;
  };

  const apply = () => {
    const need = contactRequirements(channel());
    setRequired(phone, need.phone);
    setRequired(email, need.email);
    // Re-validate only what the person already typed or what already shows an error.
    const recheck = new Set([...touched].filter((el) => el.value || el.getAttribute('aria-invalid') === 'true'));
    for (const el of [phone, email]) if (el?.getAttribute('aria-invalid') === 'true') recheck.add(el);
    if (recheck.size) paint(recheck);
  };

  for (const el of [phone, email]) {
    if (!el) continue;
    el.setAttribute('data-contact', '');
    el.addEventListener('blur', () => {
      if (el.value) touched.add(el);
      if (touched.has(el)) paint(new Set([el]));
    });
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') paint(new Set([el]));
    });
  }
  form.querySelectorAll<HTMLInputElement>('input[name="canal_preferido"]').forEach((r) => r.addEventListener('change', apply));
  apply();

  return {
    check: () => {
      for (const el of [phone, email]) if (el) touched.add(el);
      return paint();
    },
  };
}
