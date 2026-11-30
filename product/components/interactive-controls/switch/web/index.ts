/**
 * Opt-in lock for checkbox-backed switches. Native checked state, focus and
 * form participation remain browser-owned. Call once after mounting, and
 * disconnect on teardown. ARIA attributes describe policy but do not enforce it.
 */
export function connectSwitch(input: HTMLInputElement): () => void {
  if (input.type !== 'checkbox' || input.getAttribute('role') !== 'switch') {
    throw new TypeError('Switch requires a native checkbox with role=switch');
  }
  const preventLockedActivation = (event: MouseEvent) => {
    if (input.disabled || input.getAttribute('aria-readonly') === 'true' ||
        input.getAttribute('aria-busy') === 'true' || input.getAttribute('aria-disabled') === 'true') {
      // Cancel native checkbox pre-activation (also covers label and Space).
      // Prevent framework delegation from treating the transient checked
      // value as a committed change. Native reset and direct writes still work.
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  input.addEventListener('click', preventLockedActivation, true);
  return () => input.removeEventListener('click', preventLockedActivation, true);
}
