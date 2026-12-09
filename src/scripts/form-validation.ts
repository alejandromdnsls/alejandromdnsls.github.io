/**
 * Inline es-MX validation for our forms (every <form> has `novalidate`, so the browser never
 * shows its own bubbles). Each field lives in a `[data-field]` holder with a `[data-error]`
 * slot (FieldShell, Checkbox, Choices). Messages come from `data-msg-required` /
 * `data-msg-type` on the control or the holder, with defaults below. A `[data-error-summary]`
 * box lists every error with a link to its field.
 */

type Control = HTMLInputElement | HTMLTextAreaElement;

export interface FieldError {
  holder: HTMLElement;
  /** Element the summary link points to and focus goes to. */
  target: HTMLElement;
  label: string;
  message: string;
}

const DEFAULT_REQUIRED = 'Este campo es obligatorio.';
const DEFAULT_EMAIL = 'Escribe un correo válido, por ejemplo nombre@empresa.com.';
const DEFAULT_URL = 'Escribe una dirección completa, por ejemplo https://tuempresa.com.';
const DEFAULT_CHOICE = 'Elige una opción para continuar.';

const isVisible = (el: HTMLElement) => !el.closest('[hidden], fieldset:disabled');

function labelOf(holder: HTMLElement): string {
  const raw = holder.querySelector('legend, label')?.textContent ?? '';
  return raw.replace(/\((obligatorio|opcional)\)/g, '').replace(/\s+/g, ' ').trim();
}

/** Fields owned by another rule (data-contact, see contact-channel.ts) are left to that rule. */
const ownedElsewhere = (holder: HTMLElement) => !!holder.querySelector('[data-contact]');

function checkHolder(holder: HTMLElement): FieldError | null {
  if (ownedElsewhere(holder)) return null;
  if (holder.matches('[data-choices]')) {
    const inputs = Array.from(holder.querySelectorAll<HTMLInputElement>('input'));
    if (holder.hasAttribute('data-required') && !inputs.some((i) => i.checked)) {
      return { holder, target: inputs[0], label: labelOf(holder), message: holder.dataset.msgRequired || DEFAULT_CHOICE };
    }
    return null;
  }
  const control = holder.querySelector<Control>('input, textarea');
  if (!control) return null;
  const v = control.validity;
  let message = '';
  if (v.valueMissing) message = control.dataset.msgRequired || DEFAULT_REQUIRED;
  else if (v.typeMismatch && control.type === 'email') message = control.dataset.msgType || DEFAULT_EMAIL;
  else if (v.typeMismatch && control.type === 'url') message = control.dataset.msgType || DEFAULT_URL;
  else if (!v.valid) message = control.dataset.msgType || 'Revisa este campo.';
  if (!message) return null;
  return { holder, target: control, label: labelOf(holder), message };
}

export function setFieldError(holder: HTMLElement, message: string | null): void {
  const box = holder.querySelector<HTMLElement>('[data-error]');
  const text = holder.querySelector<HTMLElement>('[data-error-text]');
  if (box && text) {
    text.textContent = message ?? '';
    box.classList.toggle('hidden', !message);
    box.classList.toggle('flex', !!message);
  }
  const marked = holder.matches('[data-choices]') ? [holder] : Array.from(holder.querySelectorAll<HTMLElement>('input, textarea'));
  for (const el of marked) {
    if (message) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
}

/** Validates every visible field inside `scope`, paints inline errors and returns them. */
export function validate(scope: HTMLElement): FieldError[] {
  const errors: FieldError[] = [];
  scope.querySelectorAll<HTMLElement>('[data-field]').forEach((holder) => {
    if (!isVisible(holder) || ownedElsewhere(holder)) return;
    const err = checkHolder(holder);
    setFieldError(holder, err ? err.message : null);
    if (err) errors.push(err);
  });
  return errors;
}

/** Fills (or hides) the error summary and moves focus to it. */
export function showSummary(summary: HTMLElement | null, errors: FieldError[]): void {
  if (!summary) return;
  const list = summary.querySelector('ul');
  if (!errors.length || !list) {
    summary.hidden = true;
    return;
  }
  // Same order as the fields on the page, whichever rule found the error.
  const ordered = [...errors].sort((a, b) => (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  list.replaceChildren(
    ...ordered.map((e) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${e.target.id}`;
      a.textContent = e.label ? `${e.label}: ${e.message}` : e.message;
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        e.target.focus();
      });
      li.append(a);
      return li;
    }),
  );
  summary.hidden = false;
  summary.focus();
}

/** Clears a field's error as soon as it becomes valid. */
export function clearOnFix(form: HTMLElement): void {
  const handler = (ev: Event) => {
    const holder = (ev.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (!holder || ownedElsewhere(holder)) return;
    const invalid = holder.matches('[aria-invalid="true"]') || holder.querySelector('[aria-invalid="true"]');
    if (invalid && !checkHolder(holder)) setFieldError(holder, null);
  };
  form.addEventListener('input', handler);
  form.addEventListener('change', handler);
  form.addEventListener('focusout', (ev) => {
    const holder = (ev.target as HTMLElement).closest<HTMLElement>('[data-field]');
    const control = ev.target as HTMLInputElement;
    // Validate on blur only once the person typed something (no errors for just tabbing through).
    if (holder && !ownedElsewhere(holder) && !holder.matches('[data-choices]') && control.value) {
      const err = checkHolder(holder);
      setFieldError(holder, err ? err.message : null);
    }
  });
}
