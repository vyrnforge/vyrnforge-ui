import {
  createContext,
  createElement,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { resolveNavigationIndex } from '@vyrnforge/core/collection-navigation';
import { findTypeaheadMatch } from '@vyrnforge/core/typeahead-matching';
import { matchingLocale } from '../../internal/matching-locale.js';
import type { AnchorPlacement } from '@vyrnforge/web';
import { SvgIcon } from '../icon/index.js';

const optionSelector = '[data-vf-select-option]';
function optionsFor(root: HTMLElement): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(optionSelector)).filter(
    (option) => option.closest('[data-vf-select-content]') === root && !option.closest('[hidden]'),
  );
}
function optionFromTarget(root: HTMLElement, target: EventTarget | null): HTMLButtonElement | null {
  const option = target instanceof Element ? target.closest<HTMLButtonElement>(optionSelector) : null;
  return option && option.closest('[data-vf-select-content]') === root ? option : null;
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
function focusOption(root: HTMLElement | null, edge: 'first' | 'last'): void {
  if (!root) return;
  const options = optionsFor(root);
  const states = options.map((option) => ({ eligible: !optionDisabled(option) }));
  const selected = options.findIndex(
    (option, index) => states[index]?.eligible !== false && option.getAttribute('aria-selected') === 'true',
  );
  const index = selected >= 0 ? selected : resolveNavigationIndex(states, edge === 'first' ? -1 : options.length, edge);
  if (index != null) options[index]?.focus();
  else root.focus();
}

interface Ctx {
  disabled: boolean;
  readOnly: boolean;
  error: string;
  setError(message: string): void;
  resetValue: string;
  reset(): string;
  triggerId: string;
  listboxId: string;
  open: boolean;
  setOpen(value: boolean): void;
  value: string;
  setValue(value: string): void;
  anchorRef: React.MutableRefObject<HTMLElement | null>;
  surfaceRef: React.MutableRefObject<HTMLElement | null>;
  focusOptions(edge: 'first' | 'last'): void;
  focusRequest: React.MutableRefObject<'first' | 'last' | null>;
  focusRevision: number;
}
const C = createContext<Ctx | null>(null);
function useSelect(): Ctx {
  const value = useContext(C);
  if (!value) throw new Error('Select parts must be inside SelectRoot.');
  return value;
}

export interface SelectRootProps {
  disabled?: boolean;
  readOnly?: boolean;
  children?: ReactNode;
  id?: string;
  value?: string;
  defaultValue?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onValueChange?(value: string): void;
  onOpenChange?(open: boolean): void;
}

export function SelectRoot({
  children,
  id,
  value,
  defaultValue = '',
  disabled = false,
  readOnly = false,
  open,
  defaultOpen = false,
  onValueChange,
  onOpenChange,
}: SelectRootProps) {
  const initialValue = useRef(defaultValue);
  const [internalValue, setInternalValue] = useState(initialValue.current);
  const [error, setError] = useState('');
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const selected = value ?? internalValue;
  const expanded = !disabled && !readOnly && (open ?? internalOpen);
  useEffect(() => {
    if ((disabled || readOnly) && open === undefined) setInternalOpen(false);
  }, [disabled, readOnly, open]);
  const uid = useId();
  const rootId = id ?? `vf-select-${uid}`;
  const triggerId = `${rootId}-trigger`;
  const listboxId = `${rootId}-listbox`;
  const anchorRef = useRef<HTMLElement | null>(null);
  const surfaceRef = useRef<HTMLElement | null>(null);
  const focusRequest = useRef<'first' | 'last' | null>(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const context = useMemo<Ctx>(
    () => ({
      disabled,
      readOnly,
      error,
      setError,
      resetValue: value ?? initialValue.current,
      reset() {
        const next = value ?? initialValue.current;
        if (value === undefined) setInternalValue(next);
        setError('');
        return next;
      },
      triggerId,
      listboxId,
      open: expanded,
      setOpen(next) {
        if (next && (disabled || readOnly)) return;
        if (next === expanded) return;
        if (open === undefined) setInternalOpen(next);
        onOpenChange?.(next);
      },
      value: selected,
      setValue(next) {
        if (disabled || readOnly) return;
        if (next !== selected) {
          if (value === undefined) setInternalValue(next);
          onValueChange?.(next);
        }
        if (expanded) {
          if (open === undefined) setInternalOpen(false);
          onOpenChange?.(false);
        }
      },
      anchorRef,
      surfaceRef,
      focusRequest,
      focusRevision,
      focusOptions(edge) {
        focusRequest.current = edge;
        setFocusRevision((revision) => revision + 1);
      },
    }),
    [
      expanded,
      onOpenChange,
      onValueChange,
      open,
      selected,
      value,
      focusRevision,
      triggerId,
      listboxId,
      disabled,
      readOnly,
      error,
    ],
  );
  return createElement(C.Provider, { value: context }, children);
}

export const SelectTrigger = forwardRef<
  HTMLButtonElement,
  Omit<ComponentPropsWithoutRef<'button'>, 'id' | 'aria-controls' | 'type'>
>(function SelectTrigger({ onClick, onKeyDown, ...props }, forwardedRef) {
  const select = useSelect();
  function openAndFocus(edge: 'first' | 'last') {
    select.setOpen(true);
    select.focusOptions(edge);
  }
  return createElement(
    'button',
    {
      ...props,
      ref(node: HTMLButtonElement | null) {
        select.anchorRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      type: 'button',
      disabled: props.disabled || select.disabled,
      'aria-disabled': select.readOnly || props['aria-disabled'],
      'data-vf-select-readonly': select.readOnly ? '' : undefined,
      'aria-invalid': select.error ? true : props['aria-invalid'],
      'aria-describedby':
        [props['aria-describedby'], select.error ? `${select.listboxId}-error` : undefined].filter(Boolean).join(' ') ||
        undefined,
      'data-vf-select-trigger': '',
      id: select.triggerId,
      'aria-controls': select.listboxId,
      'aria-haspopup': 'listbox',
      'aria-expanded': select.open,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        onClick?.(event);
        if (event.defaultPrevented || optionDisabled(event.currentTarget)) return;
        if (select.open) select.setOpen(false);
        else openAndFocus('first');
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        onKeyDown?.(event);
        if (event.nativeEvent.isComposing) return;
        if (event.defaultPrevented || optionDisabled(event.currentTarget)) return;
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          openAndFocus('last');
        } else if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openAndFocus('first');
        }
      },
    },
    props.children ?? select.value,
  );
});

export interface SelectContentProps extends Omit<ComponentPropsWithoutRef<'div'>, 'id'> {
  placement?: AnchorPlacement;
  offset?: string;
  popupWidth?: 'trigger' | 'content';
  fieldSize?: 'sm' | 'md' | 'lg';
}

export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
  { onKeyDown, onBeforeToggle, onToggle, popupWidth, fieldSize, placement, offset, ...props },
  forwardedRef,
) {
  const select = useSelect();
  const query = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [nativeRevision, setNativeRevision] = useState(0);
  const restoreFocus = useRef(false);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    const surface = select.surfaceRef.current;
    const trigger = select.anchorRef.current;
    if (!surface || !trigger) return;
    if (!select.open) {
      select.focusRequest.current = null;
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
      query.current = '';
      if (surface.matches(':popover-open')) surface.hidePopover();
      return;
    }
    if (!surface.matches(':popover-open')) surface.showPopover({ source: trigger });
    const edge = select.focusRequest.current;
    select.focusRequest.current = null;
    if (edge && surface.matches(':popover-open')) focusOption(surface, edge);
  }, [select.open, select.focusRevision, select.focusRequest, select.anchorRef, select.surfaceRef, nativeRevision]);
  const content = createElement('div', {
    ...props,
    ref(node: HTMLDivElement | null) {
      select.surfaceRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    id: select.listboxId,
    role: 'listbox',
    tabIndex: -1,
    popover: 'auto',
    'data-vf-select-content': '',
    'data-vf-select-popup-width': popupWidth,
    'data-vf-placement': placement,
    style: { ...props.style, ...(offset !== undefined ? { '--_vf-select-offset': offset } : {}) } as CSSProperties,
    'data-vf-editor-size': fieldSize,
    'data-vf-open': select.open ? '' : undefined,
    onBeforeToggle(event) {
      onBeforeToggle?.(event);
      if (event.target !== event.currentTarget) return;
      const surface = event.currentTarget;
      restoreFocus.current = surface.matches(':popover-open') && surface.contains(surface.ownerDocument.activeElement);
    },
    onToggle(event) {
      onToggle?.(event);
      if (event.target !== event.currentTarget) return;
      const surface = event.currentTarget;
      const actual = surface.matches(':popover-open');
      if (!actual && restoreFocus.current) {
        restoreFocus.current = false;
        const active = surface.ownerDocument.activeElement;
        if (!active || active === surface.ownerDocument.body || surface.contains(active))
          select.anchorRef.current?.focus();
      }
      if (actual === select.open) return;
      select.setOpen(actual);
      setNativeRevision((revision) => revision + 1);
    },
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      onKeyDown?.(event);
      if (event.nativeEvent.isComposing) return;
      if (
        event.defaultPrevented ||
        !(event.target instanceof Element) ||
        event.target.closest('[data-vf-select-content]') !== event.currentTarget
      )
        return;
      if (event.key === 'Escape') {
        event.preventDefault();
        select.setOpen(false);
        return;
      }
      if (event.key === 'Tab') {
        select.setOpen(false);
        select.anchorRef.current?.focus();
        return;
      }
      const root = event.currentTarget;
      const options = optionsFor(root);
      const currentOption = optionFromTarget(root, event.target);
      const current = currentOption ? options.indexOf(currentOption) : -1;
      const states = options.map((option) => ({ eligible: !optionDisabled(option) }));
      let intent: 'next' | 'previous' | 'first' | 'last' | null = null;
      if (event.key === 'ArrowDown') intent = 'next';
      else if (event.key === 'ArrowUp') intent = 'previous';
      else if (event.key === 'Home') intent = 'first';
      else if (event.key === 'End') intent = 'last';
      let next: number | null = null;
      if (intent) next = resolveNavigationIndex(states, current, intent);
      else if (
        event.key.length === 1 &&
        event.key !== ' ' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        query.current += event.key;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          query.current = '';
        }, 500);
        next = findTypeaheadMatch(
          options.map((option) => ({
            textValue: option.dataset.vfTextValue ?? option.textContent ?? '',
            eligible: !optionDisabled(option),
          })),
          query.current,
          { startIndex: current, locale: matchingLocale(root) },
        );
      }
      if (next == null) return;
      event.preventDefault();
      options[next]?.focus();
    },
  });
  return content;
});

export interface SelectOptionProps extends Omit<ComponentPropsWithoutRef<'button'>, 'value'> {
  value: string;
  textValue?: string;
}

export const SelectOption = forwardRef<HTMLButtonElement, SelectOptionProps>(function SelectOption(
  { value, disabled, textValue, onClick, ...props },
  ref,
) {
  const select = useSelect();
  return createElement('button', {
    ...props,
    ref,
    type: 'button',
    role: 'option',
    tabIndex: -1,
    disabled: disabled || select.disabled,
    'aria-selected': select.value === value,
    'aria-disabled': disabled || select.disabled || undefined,
    'data-vf-select-option': '',
    'data-vf-value': value,
    'data-vf-text-value': textValue,
    onClick(event) {
      onClick?.(event);
      if (!event.defaultPrevented && !optionDisabled(event.currentTarget)) select.setValue(value);
    },
  });
});

/** Native form participation for the custom Select popup. Supply the same option keys and labels. */
export interface SelectFormControlProps {
  name?: string;
  form?: string;
  required?: boolean;
  options: readonly { value: string; label: string; disabled?: boolean }[];
}

export function SelectFormControl({ name, form, required, options }: SelectFormControlProps) {
  const root = useSelect();
  const control = useRef<HTMLSelectElement | null>(null);
  const reset = useRef(root.reset);
  function sync(element: HTMLSelectElement, values: string, defaults: string) {
    for (const option of element.options) option.defaultSelected = defaults === option.value;
    element.value = values;
  }
  useLayoutEffect(() => {
    reset.current = root.reset;
    const element = control.current;
    if (!element) return;
    sync(element, root.value, root.resetValue);
    if (root.error && (element.validity.valid || element.matches(':disabled'))) root.setError('');
  });
  useEffect(() => {
    const element = control.current;
    if (!element) return;
    const document = element.ownerDocument;
    let active = true;
    const onReset = (event: Event) => {
      if (!element.form || element.form !== event.target) return;
      setTimeout(() => {
        if (!active || event.defaultPrevented || element.form !== event.target) return;
        const next = reset.current();
        sync(element, next, next);
      }, 0);
    };
    document.addEventListener('reset', onReset, true);
    return () => {
      active = false;
      document.removeEventListener('reset', onReset, true);
    };
  }, []);
  return createElement(
    'div',
    { 'data-vf-select-form-control': '' },
    createElement(
      'select',
      {
        ref: control,
        name,
        form,
        required,
        disabled: root.disabled,
        multiple: false,
        hidden: true,
        'aria-hidden': true,
        tabIndex: -1,
        value: root.value,
        onChange: (event) => sync(event.currentTarget, root.value, root.resetValue),
        onInvalid: (event) => {
          event.preventDefault();
          root.setError(event.currentTarget.validationMessage);
          if (firstInvalid(event.currentTarget)) root.anchorRef.current?.focus();
        },
      },
      options.map((option) =>
        createElement('option', { key: option.value, value: option.value, disabled: option.disabled }, option.label),
      ),
    ),
    createElement('span', { id: `${root.listboxId}-error`, role: 'status' }, root.error),
  );
}

/** Stable semantic values are nonempty strings; the empty string means no selection. */
export interface SelectOptionData<TValue extends string = string> {
  value: TValue;
  label: string;
  description?: string;
  disabled?: boolean;
  textValue?: string;
}

export interface SelectOptionGroup<TOption extends SelectOptionData = SelectOptionData> {
  label: string;
  options: readonly TOption[];
}

export type SelectEntry<TOption extends SelectOptionData> = TOption | SelectOptionGroup<TOption>;
function isGroup<TOption extends SelectOptionData>(entry: SelectEntry<TOption>): entry is SelectOptionGroup<TOption> {
  return 'options' in entry;
}

/** Ordinary Select composes the same root, trigger, options and native form control as advanced usage. */
export type SelectProps<TOption extends SelectOptionData = SelectOptionData> = Omit<
  SelectRootProps,
  'children' | 'value' | 'defaultValue' | 'onValueChange'
> & {
  options: readonly SelectEntry<TOption>[];
  value?: TOption['value'] | '';
  defaultValue?: TOption['value'] | '';
  onValueChange?(value: TOption['value'] | ''): void;
  label: string;
  placeholder?: string;
  description?: ReactNode;
  error?: string;
  name?: string;
  form?: string;
  required?: boolean;
  fieldSize?: 'sm' | 'md' | 'lg';
  variant?: 'outlined' | 'filled' | 'underlined';
  labelPlacement?: 'outside' | 'floating';
  fullWidth?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  indicator?: ReactNode;
  selectedIndicator?: ReactNode;
  renderOption?(option: TOption): ReactNode;
  renderValue?(option: TOption): ReactNode;
  emptyContent?: ReactNode;
  popupWidth?: 'trigger' | 'content';
  placement?: AnchorPlacement;
  offset?: string;
  minPopupWidth?: string;
  maxPopupWidth?: string;
  maxPopupHeight?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  style?: CSSProperties;
  className?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
} & (
    | { clearable: true; clearLabel: string; clearIndicator?: ReactNode }
    | { clearable?: false; clearLabel?: never; clearIndicator?: never }
  );

/** Named group with an authored visible label, no extra focus target. */
export function SelectGroup({ label, children }: { label: string; children?: ReactNode }) {
  const id = useId();
  return createElement(
    'div',
    { role: 'group', 'aria-labelledby': id, 'data-vf-select-group': '' },
    createElement('div', { id, 'data-vf-select-group-label': '' }, label),
    children,
  );
}

/** Decorative indicator; custom artwork can use the existing Icon or SvgIcon. */
export function SelectIndicator({ children }: { children?: ReactNode }) {
  return createElement(
    'span',
    { 'aria-hidden': true, 'data-vf-select-indicator': '' },
    children ??
      createElement(
        SvgIcon,
        { size: 'sm', 'data-vf-select-chevron': '' } as ComponentPropsWithoutRef<typeof SvgIcon>,
        createElement('path', {
          d: 'm6 9 6 6 6-6',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ),
  );
}

export function SelectValue({ placeholder, children }: { placeholder?: string; children?: ReactNode }) {
  const select = useSelect();
  return createElement(
    'span',
    {
      'data-vf-select-value': '',
      'data-vf-select-placeholder': !select.value ? '' : undefined,
    },
    select.value ? (children ?? select.value) : placeholder,
  );
}

function SelectField<TOption extends SelectOptionData>(props: SelectProps<TOption>) {
  const select = useSelect();
  const id = useId();
  const labelId = id + '-label';
  const valueId = id + '-value';
  const descriptionId = id + '-description';
  const errorId = id + '-error';
  const all = props.options.flatMap((entry) => (isGroup<TOption>(entry) ? [...entry.options] : [entry]));
  const keys = new Set<string>();
  for (const option of all) {
    if (!option.value || keys.has(option.value)) throw new Error('Select options require unique nonempty values.');
    keys.add(option.value);
  }
  const selected = all.find((option) => option.value === select.value);
  const describedBy =
    [
      props['aria-describedby'],
      props.description != null ? descriptionId : undefined,
      props.error ? errorId : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  const fieldSize = props.fieldSize;
  // The JS boundary may receive the serialized ARIA value, despite the typed boolean prop.
  const authoredInvalid = props['aria-invalid'];
  const invalid = Boolean(props.error || select.error || (authoredInvalid && String(authoredInvalid) !== 'false'));
  const floating = props.labelPlacement === 'floating';
  const fieldLabel = createElement(
    'label',
    { id: labelId, htmlFor: select.triggerId, 'data-vf-select-label': '' },
    props.label,
  );
  const renderOption = (option: TOption) =>
    createElement(
      SelectOption,
      {
        key: option.value,
        value: option.value,
        disabled: option.disabled,
        textValue: option.textValue ?? option.label,
        'aria-label': option.description ? option.label + ', ' + option.description : option.label,
      },
      createElement(
        'span',
        { 'data-vf-select-option-body': '' },
        props.renderOption
          ? props.renderOption(option)
          : createElement(
              'span',
              null,
              createElement('span', { 'data-vf-select-option-label': '' }, option.label),
              option.description &&
                createElement('span', { 'data-vf-select-option-description': '' }, option.description),
            ),
      ),
      createElement(
        'span',
        { 'aria-hidden': true, 'data-vf-select-option-mark': '' },
        props.selectedIndicator ??
          createElement(
            SvgIcon,
            { size: 'sm' },
            createElement('path', {
              d: 'm5 12 4 4L19 6',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 2,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }),
          ),
      ),
    );
  const options = props.options.map((entry, index) =>
    isGroup<TOption>(entry)
      ? createElement(SelectGroup, { key: 'group-' + index, label: entry.label }, entry.options.map(renderOption))
      : renderOption(entry),
  );
  return createElement(
    'div',
    {
      'data-vf-select-field': '',
      'data-vf-select-label-placement': props.labelPlacement ?? 'outside',
      'data-vf-editor-full-width': props.fullWidth ? '' : undefined,
      className: props.className,
      dir: props.dir,
      style: {
        ...props.style,
        '--_vf-select-anchor': '--vf-select-' + id.replace(/[^a-zA-Z0-9_-]/g, '-'),
      } as CSSProperties,
    },
    floating ? null : fieldLabel,
    createElement(
      'div',
      {
        'data-vf-select-control': '',
        'data-vf-select-always-raised': floating && (props.leading || props.trailing) ? '' : undefined,
        'data-vf-editor-variant': props.variant ?? 'outlined',
        'data-vf-editor-size': fieldSize,
        'data-vf-select-invalid': invalid ? '' : undefined,
        'data-vf-select-disabled': select.disabled ? '' : undefined,
        'data-vf-select-readonly': select.readOnly ? '' : undefined,
      },
      floating ? fieldLabel : null,
      floating && (props.variant ?? 'outlined') === 'outlined'
        ? createElement(
            'fieldset',
            { 'data-vf-select-outline': '', 'aria-hidden': true },
            createElement('legend', null, createElement('span', null, props.label)),
          )
        : null,
      createElement(
        SelectTrigger,
        {
          'aria-labelledby': labelId + ' ' + valueId,
          'aria-describedby': describedBy,
          'aria-invalid': props.error ? true : props['aria-invalid'],
        },
        props.leading && createElement('span', { 'aria-hidden': true, 'data-vf-select-adornment': '' }, props.leading),
        createElement(
          'span',
          { id: valueId, 'data-vf-select-value': '', 'data-vf-select-placeholder': !selected ? '' : undefined },
          selected ? (props.renderValue?.(selected) ?? selected.label) : (props.placeholder ?? ''),
        ),
        props.trailing &&
          createElement('span', { 'aria-hidden': true, 'data-vf-select-adornment': '' }, props.trailing),
        createElement(SelectIndicator, null, props.indicator),
      ),
      props.clearable &&
        selected &&
        !props.required &&
        !select.disabled &&
        !select.readOnly &&
        createElement(
          'button',
          {
            type: 'button',
            'data-vf-select-clear': '',
            'aria-label': props.clearLabel,
            onClick: () => {
              select.setValue('');
              select.anchorRef.current?.focus();
            },
          },
          createElement(
            'span',
            { 'aria-hidden': true },
            props.clearIndicator ??
              createElement(
                SvgIcon,
                { size: 'sm' },
                createElement('path', {
                  d: 'm6 6 12 12M18 6 6 18',
                  fill: 'none',
                  stroke: 'currentColor',
                  strokeWidth: 2,
                  strokeLinecap: 'round',
                }),
              ),
          ),
        ),
    ),
    createElement(
      SelectContent,
      {
        'aria-labelledby': labelId,
        popupWidth: props.popupWidth ?? 'trigger',
        placement: props.placement ?? 'bottom-start',
        ...(props.offset !== undefined ? { offset: props.offset } : {}),
        ...(fieldSize !== undefined ? { fieldSize } : {}),
        style: {
          ...(props.minPopupWidth ? { '--_vf-select-min-width': props.minPopupWidth } : {}),
          ...(props.maxPopupWidth ? { '--_vf-select-max-width': props.maxPopupWidth } : {}),
          ...(props.maxPopupHeight ? { '--_vf-select-max-height': props.maxPopupHeight } : {}),
        } as CSSProperties,
      },
      all.length > 0
        ? options
        : createElement('div', { role: 'presentation', 'data-vf-select-empty': '' }, props.emptyContent),
    ),
    createElement(SelectFormControl, {
      ...(props.name !== undefined ? { name: props.name } : {}),
      ...(props.form !== undefined ? { form: props.form } : {}),
      ...(props.required !== undefined ? { required: props.required } : {}),
      options: [
        { value: '', label: props.placeholder ?? '' },
        ...all.map((option) => ({
          value: option.value,
          label: option.label,
          ...(option.disabled !== undefined ? { disabled: option.disabled } : {}),
        })),
      ],
    }),
    props.description != null &&
      createElement('div', { id: descriptionId, 'data-vf-select-message': '' }, props.description),
    props.error &&
      createElement('div', { id: errorId, 'data-vf-select-message': '', 'data-vf-select-error': '' }, props.error),
  );
}

export function Select<TOption extends SelectOptionData>(props: SelectProps<TOption>) {
  return createElement(
    SelectRoot,
    {
      ...(props.id !== undefined ? { id: props.id } : {}),
      ...(props.value !== undefined ? { value: props.value } : {}),
      ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
      ...(props.onValueChange
        ? { onValueChange: (value: string) => props.onValueChange?.(value as TOption['value'] | '') }
        : {}),
      ...(props.open !== undefined ? { open: props.open } : {}),
      ...(props.defaultOpen !== undefined ? { defaultOpen: props.defaultOpen } : {}),
      ...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {}),
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
      ...(props.readOnly !== undefined ? { readOnly: props.readOnly } : {}),
    },
    createElement(SelectField<TOption>, props),
  );
}
