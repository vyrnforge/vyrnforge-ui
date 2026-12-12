// Decorative state is derived from the actual native editor. No code text is
// copied into attributes or a second rendered value.
export interface OtpPresentation {
  sync(): void;
  dispose(): void;
}

function groupsFor(input: HTMLInputElement, count: number): number[] {
  const layout = input.getAttribute('data-vf-otp-field-layout');
  if (layout === 'connected') return [count];
  if (layout === 'split' || layout === 'grouped') {
    const raw = input.getAttribute('data-vf-otp-field-groups');
    const groups = raw?.split(',').map(Number);
    if (groups?.every((n) => Number.isInteger(n) && n > 0) && groups.reduce((a, b) => a + b, 0) === count) {
      return groups;
    }
    if (count % 2 === 0) return [count / 2, count / 2];
  }
  return Array.from({ length: count }, () => 1);
}

export function connectOtpPresentation(input: HTMLInputElement): OtpPresentation {
  const host = input.parentElement;
  if (!host?.hasAttribute('data-vf-otp-field-presentation')) {
    return { sync() {}, dispose() {} };
  }
  const document = input.ownerDocument;
  const layer = document.createElement('span');
  layer.setAttribute('data-vf-otp-field-slots', '');
  layer.setAttribute('aria-hidden', 'true');
  host.append(layer);
  host.setAttribute('data-vf-otp-field-managed', '');
  let live = true;
  let shape = '';
  let slots: HTMLElement[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  function sync() {
    if (!live) return;
    const count = input.maxLength;
    const eligible =
      count >= 4 &&
      count <= 8 &&
      input.type === 'text' &&
      !input.placeholder &&
      /^[\x20-\x7e]*$/.test(input.value) &&
      input.value.length <= count &&
      input.getAttribute('data-vf-otp-field-layout') !== 'continuous' &&
      input.getAttribute('data-vf-editor-variant') !== 'unstyled';
    host?.toggleAttribute('data-vf-otp-field-enhanced', eligible);
    if (!eligible) return;
    const groups = groupsFor(input, count);
    const key = groups.join(',');
    if (key !== shape) {
      shape = key;
      const nodes: HTMLElement[] = [];
      for (const size of groups) {
        for (let index = 0; index < size; index++) {
          const slot = document.createElement('span');
          slot.setAttribute('data-vf-otp-field-slot', '');
          slot.toggleAttribute('data-vf-group-start', index === 0);
          slot.toggleAttribute('data-vf-group-end', index === size - 1);
          nodes.push(slot);
        }
      }
      slots = nodes;
      layer.replaceChildren(...slots);
    }
    const focused = input.matches(':focus') && !input.matches(':disabled');
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const active = Math.min(start, count - 1);
    for (const [index, slot] of slots.entries()) {
      slot.toggleAttribute('data-vf-filled', index < input.value.length);
      slot.toggleAttribute('data-vf-active', focused && start === end && index === active);
      slot.toggleAttribute('data-vf-selected', focused && start !== end && index >= start && index < end);
    }
  }

  // Defer event reads until controlled adapters have reconciled their value.
  const later = () => queueMicrotask(sync);
  const onReset = (event: Event) => {
    if (event.target !== input.form) return;
    clearTimeout(timer);
    timer = setTimeout(sync, 0);
  };
  const events = ['input', 'change', 'focus', 'blur', 'select', 'keyup', 'pointerup', 'compositionend'];
  for (const event of events) input.addEventListener(event, later);
  document.addEventListener('selectionchange', later);
  document.addEventListener('reset', onReset, true);
  const Observer = document.defaultView?.MutationObserver;
  const observer = Observer ? new Observer(sync) : undefined;
  observer?.observe(input, { attributes: true });
  sync();
  return {
    sync,
    dispose() {
      live = false;
      clearTimeout(timer);
      observer?.disconnect();
      for (const event of events) input.removeEventListener(event, later);
      document.removeEventListener('selectionchange', later);
      document.removeEventListener('reset', onReset, true);
      host?.removeAttribute('data-vf-otp-field-enhanced');
      host?.removeAttribute('data-vf-otp-field-managed');
      layer.remove();
    },
  };
}
