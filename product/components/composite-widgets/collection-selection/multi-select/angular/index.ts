import {
  APP_ID,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  afterRenderEffect,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  type WritableSignal,
  viewChild,
} from '@angular/core';
import { resolveNavigationIndex } from '@vyrnforge/core/collection-navigation';
import { findTypeaheadMatch } from '@vyrnforge/core/typeahead-matching';
import {
  VfTagGroupRootDirective,
  VfTagGroupItemDirective,
  VfTagGroupRemoveDirective,
} from '@vyrnforge/angular/tag-group';

// Native language lookup remains a port-local browser concern.
function matchingLocale(root: HTMLElement): string[] {
  const language = root.closest('[lang]')?.getAttribute('lang');
  if (!language) return [];
  try {
    return Intl.getCanonicalLocales(language);
  } catch {
    return [];
  }
}

const MULTI_SELECT_ID_GENERATOR = new InjectionToken<() => string>('VyrnForge MultiSelect ID generator', {
  providedIn: 'root',
  factory: () => {
    const appId = inject(APP_ID);
    let nextId = 0;
    return () => `vf-multi-select-${appId}-${nextId++}`;
  },
});

const optionMultiSelector = '[data-vf-multi-select-option]';
type FocusRequest = 'first' | 'last' | 'next' | 'previous';
interface MultiSelectDomState {
  anchor: HTMLButtonElement | null;
  surface: HTMLElement | null;
  focusRequests: FocusRequest[];
  focusRevision: WritableSignal<number>;
}
const multiSelectDom = new WeakMap<VfMultiSelectRootDirective, MultiSelectDomState>();

function domFor(root: VfMultiSelectRootDirective): MultiSelectDomState {
  let state = multiSelectDom.get(root);
  if (!state) {
    state = { anchor: null, surface: null, focusRequests: [], focusRevision: signal(0) };
    multiSelectDom.set(root, state);
  }
  return state;
}
function optionsFor(root: HTMLElement): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(optionMultiSelector)).filter(
    (option) => option.closest('[data-vf-multi-select-content]') === root,
  );
}
function optionFromTarget(root: HTMLElement, target: EventTarget | null): HTMLButtonElement | null {
  const option = target instanceof Element ? target.closest<HTMLButtonElement>(optionMultiSelector) : null;
  return option && option.closest('[data-vf-multi-select-content]') === root ? option : null;
}
function firstInvalid(control: HTMLSelectElement): boolean {
  const first = Array.from(control.form?.elements ?? []).find(
    (candidate) => candidate.matches(':invalid') && !candidate.matches('fieldset'),
  );
  return !first || first === control;
}
function optionDisabled(option: HTMLButtonElement): boolean {
  return option.matches(':disabled,[aria-disabled="true"]');
}
function flushFocusRequests(root: VfMultiSelectRootDirective): void {
  const state = domFor(root);
  const surface = state.surface;
  if (!root.open() || !surface?.matches(':popover-open')) {
    state.focusRequests.length = 0;
    return;
  }
  const options = optionsFor(surface);
  const optionStates = options.map((option) => ({ eligible: !optionDisabled(option) }));
  const selected = options.findIndex(
    (option, index) => optionStates[index]?.eligible !== false && option.getAttribute('aria-selected') === 'true',
  );

  for (const request of state.focusRequests.splice(0)) {
    const activeOption = optionFromTarget(surface, surface.ownerDocument.activeElement);
    const current = activeOption ? options.indexOf(activeOption) : -1;
    let index: number | null;
    if (request === 'first' || request === 'last') {
      index =
        selected >= 0
          ? selected
          : resolveNavigationIndex(optionStates, request === 'first' ? -1 : options.length, request);
    } else {
      const base = current >= 0 ? current : selected >= 0 ? selected : request === 'next' ? -1 : options.length;
      index = resolveNavigationIndex(optionStates, base, request);
    }
    if (index != null) options[index]?.focus();
  }
}
function requestFocus(root: VfMultiSelectRootDirective, request: FocusRequest): void {
  const state = domFor(root);
  state.focusRequests.push(request);
  state.focusRevision.update((revision) => revision + 1);
}

function normalizeMembership(values: readonly string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

@Directive({
  selector: '[vfMultiSelectRoot]',
  standalone: true,
  host: { '[attr.id]': 'rootId()' },
})
export class VfMultiSelectRootDirective {
  readonly selectionSummary = input(false, { transform: booleanAttribute });
  remove(value: string): void {
    if (this.disabled() || !this.values().includes(value)) return;
    const next = this.values().filter((candidate) => candidate !== value);
    if (this.value() === undefined) this.internalValue.set(next);
    this.valueChange.emit([...next]);
  }
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly error = signal('');
  private initialValue = signal<string[]>([]);
  readonly resetValue = computed(() => normalizeMembership(this.value() ?? this.initialValue()));
  readonly id = input<string | undefined>(undefined);
  private readonly generatedId = inject(MULTI_SELECT_ID_GENERATOR)();
  readonly rootId = computed(() => this.id() ?? this.generatedId);
  readonly triggerId = computed(() => `${this.rootId()}-trigger`);
  readonly listboxId = computed(() => `${this.rootId()}-listbox`);
  readonly value = input<string[] | undefined>(undefined);
  readonly defaultValue = input<string[]>([]);
  readonly valueChange = output<string[]>();
  private readonly internalValue = signal<string[] | undefined>(undefined);
  readonly values = computed(() => normalizeMembership(this.value() ?? this.internalValue() ?? this.defaultValue()));

  ngOnInit() {
    this.initialValue.set(normalizeMembership(this.defaultValue()));
    this.internalValue.set(this.initialValue());
  }
  reset(): string[] {
    const next = normalizeMembership(this.value() ?? this.initialValue());
    if (this.value() === undefined) this.internalValue.set(next);
    this.error.set('');
    return next;
  }
  readonly open = signal(false);

  constructor() {
    effect(() => {
      if (this.disabled()) this.open.set(false);
    });
  }

  toggle(v: string): void {
    if (this.disabled() || !v) return;
    const next = this.values().includes(v) ? this.values().filter((value) => value !== v) : [...this.values(), v];
    if (this.value() === undefined) this.internalValue.set(next);
    this.valueChange.emit([...next]);
  }
}

@Directive({
  selector: 'button[vfMultiSelectTrigger]',
  standalone: true,
  host: {
    '[attr.type]': "'button'",
    '[id]': 'root.triggerId()',
    '[disabled]': 'disabled() || root.disabled()',
    '[attr.aria-invalid]': 'root.error() ? true : invalid()',
    '[attr.aria-describedby]': 'description() || null',
    '[attr.aria-controls]': 'root.listboxId()',
    'aria-haspopup': 'listbox',
    'data-vf-multi-select-trigger': '',
    '[attr.aria-expanded]': 'root.open()',
  },
})
export class VfMultiSelectTriggerDirective {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input<string | boolean | undefined>(undefined, { alias: 'aria-invalid' });
  readonly describedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly description = computed(() =>
    [
      this.describedBy(),
      this.root.selectionSummary() ? `${this.root.listboxId()}-summary` : undefined,
      this.root.error() ? `${this.root.listboxId()}-error` : undefined,
    ]
      .filter(Boolean)
      .join(' '),
  );
  constructor(readonly root: VfMultiSelectRootDirective) {
    const element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    domFor(root).anchor = element;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || root.disabled() || optionDisabled(element)) return;
      if (root.open()) root.open.set(false);
      else {
        root.open.set(true);
        requestFocus(root, 'first');
      }
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.defaultPrevented || root.disabled() || optionDisabled(element)) return;
      const wasOpen = root.open();
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (!wasOpen) root.open.set(true);
        requestFocus(root, wasOpen ? 'previous' : 'last');
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!wasOpen) root.open.set(true);
        requestFocus(root, wasOpen ? 'next' : 'first');
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!wasOpen) root.open.set(true);
        requestFocus(root, 'first');
      }
    };

    element.addEventListener('click', onClick);
    element.addEventListener('keydown', onKeydown);
    destroyRef.onDestroy(() => {
      element.removeEventListener('click', onClick);
      element.removeEventListener('keydown', onKeydown);
      const state = domFor(root);
      if (state.anchor === element) state.anchor = null;
      state.focusRequests.length = 0;
    });
  }
}

@Directive({
  selector: '[vfMultiSelectContent]',
  standalone: true,
  host: {
    '[id]': 'root.listboxId()',
    role: 'listbox',
    'aria-multiselectable': 'true',
    tabindex: '-1',
    'data-vf-multi-select-content': '',
    popover: 'auto',
    '[attr.data-vf-open]': 'root.open() ? "" : null',
  },
})
export class VfMultiSelectContentDirective {
  constructor(readonly root: VfMultiSelectRootDirective) {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    domFor(root).surface = element;
    let query = '';
    let timer: ReturnType<typeof setTimeout> | null = null;
    let restoreFocus = false;
    const nativeRevision = signal(0);
    afterRenderEffect(() => {
      nativeRevision();
      const state = domFor(root);
      state.focusRevision();
      const open = root.open();
      if (state.anchor) {
        if (open && !element.matches(':popover-open')) element.showPopover({ source: state.anchor });
        if (!open && element.matches(':popover-open')) element.hidePopover();
      }
      if (!open) {
        if (timer !== null) clearTimeout(timer);
        timer = null;
        query = '';
      }
      flushFocusRequests(root);
    });
    const onBeforeToggle = (event: Event) => {
      if (event.target !== element) return;
      restoreFocus = element.matches(':popover-open') && element.contains(element.ownerDocument.activeElement);
    };
    const onToggle = (event: Event) => {
      if (event.target !== element) return;
      const actual = element.matches(':popover-open');
      if (!actual && restoreFocus) {
        restoreFocus = false;
        const active = element.ownerDocument.activeElement;
        if (!active || active === element.ownerDocument.body || element.contains(active)) domFor(root).anchor?.focus();
      }
      if (actual === root.open()) return;
      root.open.set(actual);
      nativeRevision.update((revision) => revision + 1);
    };
    element.addEventListener('beforetoggle', onBeforeToggle);
    element.addEventListener('toggle', onToggle);

    const onKeydown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (
        event.defaultPrevented ||
        !(event.target instanceof Element) ||
        event.target.closest('[data-vf-multi-select-content]') !== element
      )
        return;
      if (event.key === 'Escape') {
        event.preventDefault();
        root.open.set(false);
        if (element.matches(':popover-open')) element.hidePopover();
        domFor(root).anchor?.focus();
        return;
      }
      if (event.key === 'Tab') {
        root.open.set(false);
        domFor(root).anchor?.focus();
        return;
      }
      const options = optionsFor(element);
      const currentOption = optionFromTarget(element, event.target);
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
        query += event.key;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          query = '';
        }, 500);
        next = findTypeaheadMatch(
          options.map((option) => ({
            textValue: option.dataset.vfTextValue ?? option.textContent ?? '',
            eligible: !optionDisabled(option),
          })),
          query,
          { startIndex: current, locale: matchingLocale(element) },
        );
      }
      if (next == null) return;
      event.preventDefault();
      options[next]?.focus();
    };

    element.addEventListener('keydown', onKeydown);
    destroyRef.onDestroy(() => {
      element.removeEventListener('keydown', onKeydown);
      if (timer) clearTimeout(timer);
      const state = domFor(root);
      if (state.surface === element) state.surface = null;
      state.focusRequests.length = 0;
      element.removeEventListener('beforetoggle', onBeforeToggle);
      element.removeEventListener('toggle', onToggle);
    });
  }
}

@Directive({
  selector: 'button[vfMultiSelectOption]',
  standalone: true,
  host: {
    '[attr.type]': "'button'",
    role: 'option',
    tabindex: '-1',
    'data-vf-multi-select-option': '',
    '[attr.data-vf-value]': 'value()',
    '[attr.aria-selected]': 'root.values().includes(value())',
    '[attr.aria-disabled]': 'disabled() || root.disabled() ? true : null',
    '[disabled]': 'disabled() || root.disabled()',
    '(click)': 'toggle($event)',
  },
})
export class VfMultiSelectOptionDirective {
  readonly value = input.required<string>({ alias: 'vfMultiSelectOption' });
  readonly disabled = input(false);

  constructor(readonly root: VfMultiSelectRootDirective) {}

  toggle(event?: MouseEvent): void {
    if (event?.defaultPrevented || this.disabled() || this.root.disabled()) return;
    if (event?.currentTarget instanceof HTMLButtonElement && optionDisabled(event.currentTarget)) return;
    this.root.toggle(this.value());
  }
}

@Component({
  selector: 'vf-multi-select-form-control',
  standalone: true,
  host: { 'data-vf-multi-select-form-control': '' },
  template: `<select
      #control
      hidden
      aria-hidden="true"
      tabindex="-1"
      [attr.name]="name() || null"
      [attr.form]="form() || null"
      [required]="required()"
      [disabled]="root.disabled()"
      multiple
      (change)="reconcile()"
      (invalid)="invalid($event)"
    >
      @for (option of options(); track option.value) {
        <option
          [value]="option.value"
          [disabled]="option.disabled ?? false"
          [attr.selected]="root.values().includes(option.value) ? '' : null"
        >
          {{ option.label }}
        </option>
      }</select
    ><span [id]="root.listboxId() + '-error'" role="status">{{ root.error() }}</span>`,
})
export class VfMultiSelectFormControlComponent {
  readonly root = inject(VfMultiSelectRootDirective);
  readonly name = input<string | undefined>(undefined);
  readonly form = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly options = input.required<readonly { value: string; label: string; disabled?: boolean }[]>();
  private readonly control = viewChild.required<ElementRef<HTMLSelectElement>>('control');
  constructor() {
    const destroyRef = inject(DestroyRef);
    afterRenderEffect(() => this.reconcile());
    afterNextRender(() => {
      const element = this.control().nativeElement;
      const document = element.ownerDocument;
      let active = true;
      const onReset = (event: Event) => {
        if (!element.form || element.form !== event.target) return;
        setTimeout(() => {
          if (!active || event.defaultPrevented || element.form !== event.target) return;
          const next = this.root.reset();
          this.sync(element, next, next);
        }, 0);
      };
      document.addEventListener('reset', onReset, true);
      destroyRef.onDestroy(() => {
        active = false;
        document.removeEventListener('reset', onReset, true);
      });
    });
  }
  private sync(element: HTMLSelectElement, values: string[], defaults: string[]) {
    for (const option of element.options) option.defaultSelected = defaults.includes(option.value);
    for (const option of element.options) option.selected = values.includes(option.value);
  }
  reconcile() {
    const element = this.control().nativeElement;
    this.options();
    this.required();
    this.root.disabled();
    this.sync(element, this.root.values(), this.root.resetValue());
    if (this.root.error() && (element.validity.valid || element.matches(':disabled'))) this.root.error.set('');
  }
  invalid(event: Event) {
    event.preventDefault();
    this.root.error.set(this.control().nativeElement.validationMessage);
    if (firstInvalid(this.control().nativeElement)) domFor(this.root).anchor?.focus();
  }
}

@Component({
  selector: 'vf-multi-select-selection',
  standalone: true,
  imports: [VfTagGroupRootDirective, VfTagGroupItemDirective, VfTagGroupRemoveDirective],
  host: { 'data-vf-multi-select-selection': '' },
  template: `<span [id]="root.listboxId() + '-summary'" role="status" data-vf-multi-select-summary>{{
      summary()
    }}</span>
    <div vfTagGroupRoot [attr.aria-label]="label()">
      @for (item of selected(); track item.value) {
        <div vfTagGroupItem>
          <span>{{ item.label }}</span><button
            vfTagGroupRemove
            [label]="item.removeLabel"
            [disabled]="root.disabled()"
            (click)="remove($event, item.value)"
          >
            ×
          </button>
        </div>
      }
    </div>`,
})
export class VfMultiSelectSelectionComponent {
  readonly root = inject(VfMultiSelectRootDirective);
  readonly items = input.required<readonly { value: string; label: string; removeLabel: string }[]>();
  readonly label = input.required<string>();
  readonly emptyLabel = input.required<string>();
  readonly locale = input.required<string>();
  readonly selected = computed(() => this.items().filter((item) => this.root.values().includes(item.value)));
  readonly summary = computed(() =>
    this.selected().length
      ? new Intl.ListFormat(this.locale()).format(this.selected().map((item) => item.label))
      : this.emptyLabel(),
  );
  remove(event: MouseEvent, value: string) {
    if (
      event.defaultPrevented ||
      (event.currentTarget instanceof HTMLButtonElement && optionDisabled(event.currentTarget))
    )
      return;
    this.root.remove(value);
  }
}
