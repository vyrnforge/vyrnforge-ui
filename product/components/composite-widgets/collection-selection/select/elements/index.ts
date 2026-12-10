import { resolveNavigationIndex } from '@vyrnforge/core/collection-navigation';
import { findTypeaheadMatch } from '@vyrnforge/core/typeahead-matching';
import { matchingLocale } from '../../internal/matching-locale.js';

const H: typeof HTMLElement = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
const rootSelector = '[data-vf-select-root],vf-select';
let nextSelectId = 0;
const optionSelector = '[data-vf-select-option]';
function optionsFor(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(optionSelector)).filter(
    (option) => option.closest(rootSelector) === root.closest(rootSelector),
  );
}
function optionFromTarget(root: HTMLElement, target: EventTarget | null): HTMLElement | null {
  const option = target instanceof Element ? target.closest<HTMLElement>(optionSelector) : null;
  return option && root.contains(option) && option.closest(rootSelector) === root.closest(rootSelector) ? option : null;
}
function firstInvalid(control: HTMLSelectElement): boolean {
  const first = Array.from(control.form?.elements ?? []).find(
    (candidate) => candidate.matches(':invalid') && !candidate.matches('fieldset'),
  );
  return !first || first === control;
}
function optionDisabled(option: HTMLElement): boolean {
  return option.matches(':disabled,[disabled],[aria-disabled="true"]');
}
function optionValue(option: HTMLElement): string {
  return option.dataset.vfValue ?? option.getAttribute('value') ?? '';
}

export class VfSelectElement extends H {
  static observedAttributes = ['open', 'value', 'disabled', 'readonly'];
  private readonly generatedListboxId = `vf-select-${++nextSelectId}-listbox`;
  private formControl: HTMLSelectElement | null = null;
  private initialSelection: string | null = null;
  private formError = '';
  private generatedErrorId = `${this.generatedListboxId}-error`;
  private disabledTrigger: HTMLButtonElement | null = null;
  private priorTriggerDisabled = false;
  private readOnlyTrigger: HTMLElement | null = null;
  private priorTriggerAriaDisabled: string | null = null;
  private priorInvalid: string | null | undefined;
  private surface: HTMLElement | null = null;
  private restoreFocus = false;
  private observer: MutationObserver | null = null;
  private query = '';
  private timer: ReturnType<typeof setTimeout> | null = null;

  connectedCallback(): void {
    this.setAttribute('data-vf-select-root', '');
    this.addEventListener('click', this.onClick);
    this.addEventListener('keydown', this.onKeydown);
    this.ownerDocument.addEventListener('reset', this.onReset, true);
    this.addEventListener('invalid', this.onInvalid, true);
    this.addEventListener('change', this.onFormChange);
    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => this.sync());
      this.observer.observe(this, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['id', 'open', 'disabled', 'aria-disabled', 'data-vf-select-option', 'data-vf-value', 'value'],
      });
    }
    this.sync();
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('keydown', this.onKeydown);
    this.ownerDocument.removeEventListener('reset', this.onReset, true);
    this.removeEventListener('invalid', this.onInvalid, true);
    this.removeEventListener('change', this.onFormChange);
    this.observer?.disconnect();
    this.observer = null;
    this.releaseReadOnlyTrigger();
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.query = '';
    this.surface?.removeEventListener('toggle', this.onToggle);
    this.surface?.removeEventListener('beforetoggle', this.onBeforeToggle);
    this.surface = null;
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.sync();
  }

  private ownedPart(selector: string): HTMLElement | null {
    return (
      Array.from(this.querySelectorAll<HTMLElement>(selector)).find((node) => node.closest(rootSelector) === this) ??
      null
    );
  }

  private get trigger(): HTMLElement | null {
    return this.ownedPart('[data-vf-select-trigger]');
  }

  private get content(): HTMLElement | null {
    return this.ownedPart('[data-vf-select-content]');
  }

  private get blocked(): boolean {
    return this.hasAttribute('disabled') || this.hasAttribute('readonly');
  }

  private sync(): void {
    if (this.blocked && this.hasAttribute('open')) this.removeAttribute('open');
    const open = this.hasAttribute('open') && !this.blocked;
    if (!open) {
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      this.query = '';
    }
    const selectedValue = this.getAttribute('value') ?? '';
    const trigger = this.trigger;
    if (trigger instanceof HTMLButtonElement) trigger.type = 'button';
    this.syncReadOnlyTrigger(trigger);
    const content = this.content;
    if (content !== this.surface) {
      this.surface?.removeEventListener('toggle', this.onToggle);
      this.surface?.removeEventListener('beforetoggle', this.onBeforeToggle);
      if (this.surface?.matches(':popover-open')) this.surface.hidePopover();
      this.surface = content;
      content?.addEventListener('toggle', this.onToggle);
      content?.addEventListener('beforetoggle', this.onBeforeToggle);
    }
    trigger?.setAttribute('aria-haspopup', 'listbox');
    trigger?.setAttribute('aria-expanded', String(open));
    if (content) {
      content.id ||= this.id ? `${this.id}-listbox` : this.generatedListboxId;
      trigger?.setAttribute('aria-controls', content.id);
      content.setAttribute('role', 'listbox');
      content.tabIndex = -1;
      content.setAttribute('popover', 'auto');
      content.removeAttribute('hidden');
      content.toggleAttribute('data-vf-open', open);
    } else trigger?.removeAttribute('aria-controls');
    for (const option of optionsFor(this)) {
      if (option instanceof HTMLButtonElement) option.type = 'button';
      option.setAttribute('role', 'option');
      option.tabIndex = -1;
      option.setAttribute('aria-selected', String(optionValue(option) === selectedValue));
    }
    this.syncFormControl();
    if (!content || !trigger) return;
    if (open && !content.matches(':popover-open')) content.showPopover({ source: trigger });
    if (!open && content.matches(':popover-open')) content.hidePopover();
  }

  private releaseReadOnlyTrigger(): void {
    const trigger = this.readOnlyTrigger;
    if (!trigger) return;
    if (this.priorTriggerAriaDisabled === null) trigger.removeAttribute('aria-disabled');
    else trigger.setAttribute('aria-disabled', this.priorTriggerAriaDisabled);
    trigger.removeAttribute('data-vf-select-readonly');
    this.readOnlyTrigger = null;
    this.priorTriggerAriaDisabled = null;
  }

  private syncReadOnlyTrigger(trigger: HTMLElement | null): void {
    const readOnly = this.hasAttribute('readonly');
    if (this.readOnlyTrigger && (this.readOnlyTrigger !== trigger || !readOnly)) this.releaseReadOnlyTrigger();
    if (!trigger || !readOnly) return;
    if (!this.readOnlyTrigger) {
      this.readOnlyTrigger = trigger;
      this.priorTriggerAriaDisabled = trigger.getAttribute('aria-disabled');
    }
    if (trigger.getAttribute('aria-disabled') !== 'true') trigger.setAttribute('aria-disabled', 'true');
    trigger.toggleAttribute('data-vf-select-readonly', true);
  }

  private syncFormControl(): void {
    const trigger = this.trigger;
    if (this.disabledTrigger && (this.disabledTrigger !== trigger || !this.hasAttribute('disabled'))) {
      this.disabledTrigger.disabled = this.priorTriggerDisabled;
      this.disabledTrigger = null;
    }
    if (trigger instanceof HTMLButtonElement && this.hasAttribute('disabled') && !this.disabledTrigger) {
      this.disabledTrigger = trigger;
      this.priorTriggerDisabled = trigger.disabled;
      trigger.disabled = true;
    }
    const candidate = this.ownedPart('select[data-vf-select-form-control]');
    const control = candidate instanceof HTMLSelectElement ? candidate : null;
    if (control !== this.formControl) {
      this.formControl = control;
      this.initialSelection = control ? (this.getAttribute('value') ?? '') : null;
      this.formError = '';
    }
    if (!control || this.initialSelection === null) return;
    control.hidden = true;
    control.tabIndex = -1;
    control.setAttribute('aria-hidden', 'true');
    control.multiple = false;
    const disabled = this.hasAttribute('disabled');
    if (control.disabled !== disabled) control.disabled = disabled;
    const values = this.getAttribute('value') ?? '';
    const defaults = this.initialSelection;
    for (const option of control.options) {
      const selected = defaults === option.value;
      if (option.defaultSelected !== selected) option.defaultSelected = selected;
    }
    control.value = values;
    if (control.validity.valid || control.matches(':disabled')) this.formError = '';
    this.syncFormError();
  }
  private syncFormError(): void {
    const trigger = this.trigger;
    const control = this.formControl;
    if (!trigger || !control) return;
    let error = this.ownedPart('[data-vf-select-form-error]');
    if (!error) {
      error = this.ownerDocument.createElement('span');
      error.setAttribute('data-vf-select-form-error', '');
      control.after(error);
    }
    error.id ||= this.generatedErrorId;
    error.setAttribute('role', 'status');
    if (error.textContent !== this.formError) error.textContent = this.formError;
    const descriptions = (trigger.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== error.id);
    if (this.formError) {
      if (this.priorInvalid === undefined) this.priorInvalid = trigger.getAttribute('aria-invalid');
      trigger.setAttribute('aria-invalid', 'true');
      descriptions.push(error.id);
    } else if (this.priorInvalid !== undefined) {
      if (this.priorInvalid === null) trigger.removeAttribute('aria-invalid');
      else trigger.setAttribute('aria-invalid', this.priorInvalid);
      this.priorInvalid = undefined;
    }
    if (descriptions.length) trigger.setAttribute('aria-describedby', descriptions.join(' '));
    else trigger.removeAttribute('aria-describedby');
  }
  private onFormChange = (event: Event): void => {
    if (event.target === this.formControl) this.syncFormControl();
  };
  private onInvalid = (event: Event): void => {
    if (event.target !== this.formControl || !this.formControl) return;
    event.preventDefault();
    this.formError = this.formControl.validationMessage;
    this.syncFormError();
    if (firstInvalid(this.formControl)) this.trigger?.focus();
  };
  private onReset = (event: Event): void => {
    const control = this.formControl;
    if (!control?.form || control.form !== event.target) return;
    setTimeout(() => {
      if (
        !this.isConnected ||
        event.defaultPrevented ||
        this.formControl !== control ||
        control.form !== event.target ||
        this.initialSelection === null
      )
        return;
      this.setAttribute('value', this.initialSelection);
      this.formError = '';
      this.sync();
    }, 0);
  };

  private onBeforeToggle = (event: Event): void => {
    const surface = this.surface;
    if (!surface || event.target !== surface) return;
    this.restoreFocus = surface.matches(':popover-open') && surface.contains(this.ownerDocument.activeElement);
  };

  private onToggle = (event: Event): void => {
    const surface = this.surface;
    if (!surface || event.target !== surface) return;
    const actual = surface.matches(':popover-open');
    if (!actual && this.restoreFocus) {
      this.restoreFocus = false;
      const active = this.ownerDocument.activeElement;
      if (!active || active === this.ownerDocument.body || surface.contains(active)) this.trigger?.focus();
    }
    if (actual !== this.hasAttribute('open')) this.setOpen(actual);
  };

  private setOpen(open: boolean): void {
    this.toggleAttribute('open', open && !this.blocked);
  }

  private focusOptions(edge: 'first' | 'last'): void {
    queueMicrotask(() => {
      const content = this.content;
      if (!this.isConnected || !content?.matches(':popover-open')) return;
      const options = optionsFor(content);
      const states = options.map((option) => ({ eligible: !optionDisabled(option) }));
      const selected = options.findIndex(
        (option, index) => states[index]?.eligible !== false && option.getAttribute('aria-selected') === 'true',
      );
      const index =
        selected >= 0 ? selected : resolveNavigationIndex(states, edge === 'first' ? -1 : options.length, edge);
      if (index != null) options[index]?.focus();
    });
  }

  private onClick = (event: Event): void => {
    if (event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(rootSelector) !== this) return;
    const trigger = target.closest('[data-vf-select-trigger]');
    if (trigger && trigger === this.trigger) {
      if (this.blocked || trigger.matches(':disabled,[aria-disabled="true"]')) return;
      if (this.hasAttribute('open')) this.setOpen(false);
      else {
        this.setOpen(true);
        this.focusOptions('first');
      }
      return;
    }
    const option = optionFromTarget(this, target);
    if (!option || !this.hasAttribute('open') || !this.content?.contains(option)) return;
    if (this.blocked || optionDisabled(option)) {
      event.preventDefault();
      return;
    }
    this.setAttribute('value', optionValue(option));
    this.setOpen(false);
    this.sync();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.isComposing) return;
    if (event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(rootSelector) !== this) return;
    const trigger = target.closest('[data-vf-select-trigger]');
    if (trigger && trigger === this.trigger) {
      if (this.blocked || trigger.matches(':disabled,[aria-disabled="true"]')) return;
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.setOpen(true);
        this.focusOptions('last');
      } else if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.setOpen(true);
        this.focusOptions('first');
      }
      return;
    }

    const content = this.content;
    if (this.blocked || !this.hasAttribute('open') || !content || !content.contains(target)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.setOpen(false);
      return;
    }
    if (event.key === 'Tab') {
      this.setOpen(false);
      this.trigger?.focus();
      return;
    }

    const options = optionsFor(content);
    const currentOption = optionFromTarget(content, event.target);
    const current = currentOption ? options.indexOf(currentOption) : -1;
    const states = options.map((option) => ({ eligible: !optionDisabled(option) }));
    let intent: 'next' | 'previous' | 'first' | 'last' | null = null;
    if (event.key === 'ArrowDown') intent = 'next';
    else if (event.key === 'ArrowUp') intent = 'previous';
    else if (event.key === 'Home') intent = 'first';
    else if (event.key === 'End') intent = 'last';
    let next: number | null = null;
    if (intent) next = resolveNavigationIndex(states, current, intent);
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.query += event.key;
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.query = '';
      }, 500);
      next = findTypeaheadMatch(
        options.map((option) => ({
          textValue: option.dataset.vfTextValue ?? option.textContent ?? '',
          eligible: !optionDisabled(option),
        })),
        this.query,
        { startIndex: current, locale: matchingLocale(content) },
      );
    }
    if (next == null) return;
    event.preventDefault();
    options[next]?.focus();
  };
}

export function defineSelectElement(
  tag = 'vf-select',
  registry: CustomElementRegistry | undefined = globalThis.customElements,
): void {
  if (!registry) throw new Error('VyrnForge Select registration requires a CustomElementRegistry.');
  if (!registry.get(tag)) registry.define(tag, VfSelectElement);
}
