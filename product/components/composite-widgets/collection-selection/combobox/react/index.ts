import {
  createContext,
  createElement,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { resolveNavigationIndex, type CollectionNavigationIntent } from '@vyrnforge/core/collection-navigation';

import type { AnchorPlacement } from '@vyrnforge/web';
import { TextField, type TextFieldAppearanceProps } from '../text-field/index.js';
import { SvgIcon } from '../icon/index.js';

interface Ctx {
  open: boolean;
  setOpen(value: boolean): void;
  value: string;
  setValue(value: string, label: string): void;
  query: string;
  setQuery(value: string): void;
  locale: string | undefined;
  filter: boolean;
  openOnFocus: boolean;
  minSearchLength: number;
  activeId: string | null;
  setActiveId(value: string | null): void;
  inputId: string;
  listboxId: string;
  anchorRef: React.MutableRefObject<HTMLInputElement | null>;
  surfaceRef: React.MutableRefObject<HTMLElement | null>;
}
const C = createContext<Ctx | null>(null);
function useCombo() {
  const value = useContext(C);
  if (!value) throw new Error('Combobox parts must be inside ComboboxRoot.');
  return value;
}

const optionSelector = '[data-vf-combobox-option]';
function visibleOptions(root: HTMLElement | null): HTMLElement[] {
  return root
    ? Array.from(root.querySelectorAll<HTMLElement>(optionSelector)).filter(
        (option) => !option.hidden && option.closest('[data-vf-combobox-content]') === root,
      )
    : [];
}
function inputUnavailable(input: HTMLInputElement | null): boolean {
  return !input || input.readOnly || input.matches(':disabled');
}
function disabled(option: HTMLElement): boolean {
  return option.getAttribute('aria-disabled') === 'true' || option.hasAttribute('disabled');
}
function normalizeFilterText(value: string, locale?: string): string {
  return locale ? value.toLocaleLowerCase(locale) : value.toLowerCase();
}
function activeOption(context: Ctx): HTMLElement | null {
  if (!context.activeId) return null;
  return (
    visibleOptions(context.surfaceRef.current).find((option) => option.id === context.activeId && !disabled(option)) ??
    null
  );
}
function moveActive(context: Ctx, intent: Extract<CollectionNavigationIntent, 'next' | 'previous'>) {
  const options = visibleOptions(context.surfaceRef.current);
  const current = options.findIndex((option) => option.id === context.activeId);
  const start = current >= 0 ? current : intent === 'previous' ? options.length : -1;
  const next = resolveNavigationIndex(
    options.map((option) => ({ eligible: !disabled(option) })),
    start,
    intent,
    { loop: false },
  );
  if (next == null) return;
  const target = options[next];
  if (!target?.id) return;
  context.setActiveId(target.id);
}

export interface ComboboxRootProps {
  children?: ReactNode;
  id?: string;
  value?: string;
  defaultValue?: string;
  query?: string;
  defaultQuery?: string;
  locale?: string;
  filter?: boolean;
  openOnFocus?: boolean;
  minSearchLength?: number;
  onValueChange?(value: string): void;
  onQueryChange?(query: string): void;
}
export function ComboboxRoot({
  children,
  id,
  value,
  defaultValue = '',
  query: controlledQuery,
  defaultQuery = '',
  locale,
  filter = true,
  openOnFocus = true,
  minSearchLength = 0,
  onValueChange,
  onQueryChange,
}: ComboboxRootProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [open, setOpenState] = useState(false);
  const [internalQuery, setInternalQuery] = useState(defaultQuery);
  const query = controlledQuery ?? internalQuery;
  const pending = useRef<{ previous: string; value: string; label: string } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const uid = useId();
  const rootId = id ?? `vf-combobox-${uid}`;
  const inputId = `${rootId}-input`;
  const listboxId = `${rootId}-listbox`;
  const anchorRef = useRef<HTMLInputElement | null>(null);
  const surfaceRef = useRef<HTMLElement | null>(null);
  const selected = value ?? internalValue;
  const requestQuery = useCallback(
    (next: string) => {
      if (next === query) return;
      if (controlledQuery === undefined) setInternalQuery(next);
      onQueryChange?.(next);
    },
    [controlledQuery, onQueryChange, query],
  );
  useEffect(() => {
    const request = pending.current;
    if (!request || value === request.previous) return;
    pending.current = null;
    if (value === request.value) requestQuery(request.label);
  }, [value, requestQuery]);
  const context = useMemo<Ctx>(
    () => ({
      open,
      setOpen(next) {
        next = next && !inputUnavailable(anchorRef.current);
        setOpenState(next);
        if (!next) setActiveId(null);
      },
      value: selected,
      setValue(next, label) {
        if (inputUnavailable(anchorRef.current)) {
          setActiveId(null);
          setOpenState(false);
          return;
        }
        pending.current = null;
        if (value === undefined || value === next) {
          if (value === undefined) setInternalValue(next);
          requestQuery(label);
        } else pending.current = { previous: value, value: next, label };
        if (next !== selected) onValueChange?.(next);
        setActiveId(null);
        anchorRef.current?.focus();
        setOpenState(false);
      },
      query,
      setQuery(next) {
        if (inputUnavailable(anchorRef.current)) return;
        pending.current = null;
        requestQuery(next);
        setActiveId(null);
      },
      locale,
      filter,
      openOnFocus,
      minSearchLength,
      activeId,
      setActiveId,
      inputId,
      listboxId,
      anchorRef,
      surfaceRef,
    }),
    [activeId, filter, inputId, listboxId, locale, minSearchLength, onValueChange, open, openOnFocus, query, requestQuery, selected, value],
  );
  return createElement(C.Provider, { value: context }, children);
}

type EditorInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'aria-controls' | 'value' | 'defaultValue'>;

// The editable interaction is identical in the authored and options-based compositions.
const ComboboxEditor = forwardRef<HTMLInputElement, EditorInputProps & { appearance?: TextFieldAppearanceProps }>(function ComboboxEditor({ appearance, ...props }, ref) {
  const context = useCombo();
  const composingRef = useRef(false);
  const inputProps: ComponentPropsWithoutRef<'input'> & { ref(node: HTMLInputElement | null): void; 'data-vf-combobox-input': string } = {
    ...props,
    id: context.inputId,
    ref(node: HTMLInputElement | null) {
      context.anchorRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': context.open,
    'aria-controls': context.listboxId,
    'aria-activedescendant': context.activeId ?? undefined,
    'data-vf-combobox-input': '',
    value: context.query,
    onChange(event) {
      props.onChange?.(event);
      if (!event.defaultPrevented) {
        context.setQuery(event.currentTarget.value);
        context.setOpen(event.currentTarget.value.length >= context.minSearchLength);
      }
    },
    onFocus(event) {
      props.onFocus?.(event);
      if (!event.defaultPrevented && context.openOnFocus && context.query.length >= context.minSearchLength) context.setOpen(true);
    },
    onBlur(event) {
      props.onBlur?.(event);
      if (!event.defaultPrevented && !context.surfaceRef.current?.contains(event.relatedTarget)) context.setOpen(false);
    },
    onCompositionStart(event) {
      props.onCompositionStart?.(event);
      composingRef.current = true;
      if (!event.defaultPrevented && context.query.length >= context.minSearchLength) context.setOpen(true);
    },
    onCompositionEnd(event) {
      props.onCompositionEnd?.(event);
      composingRef.current = false;
      if (!event.defaultPrevented) {
        context.setQuery(event.currentTarget.value);
        context.setOpen(event.currentTarget.value.length >= context.minSearchLength);
      }
    },
    onKeyDown(event) {
      props.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (inputUnavailable(event.currentTarget)) {
        context.setOpen(false);
        return;
      }
      if (composingRef.current || event.nativeEvent.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (context.query.length < context.minSearchLength) return;
        event.preventDefault();
        context.setOpen(true);
        const intent = event.key === 'ArrowDown' ? 'next' : 'previous';
        moveActive(context, intent);
        return;
      }
      if (event.key === 'Enter' && context.open) {
        const target = activeOption(context);
        if (target) {
          event.preventDefault();
          target.click();
        }
        return;
      }
      if (event.key === 'Tab' && context.open) context.setOpen(false);
      if (event.key === 'Escape' && context.open) {
        event.preventDefault();
        context.setOpen(false);
      }
    },
  };
  if (appearance) {
    const { type: _type, ...native } = inputProps;
    return createElement(TextField, {
      ...native,
      ...appearance,
      type: 'text',
      ref: (node: HTMLInputElement | HTMLTextAreaElement | null) => inputProps.ref(node as HTMLInputElement | null),
    });
  }
  return createElement('input', inputProps);
});

export const ComboboxInput = forwardRef<HTMLInputElement, EditorInputProps>(function ComboboxInput(props, ref) {
  return createElement(ComboboxEditor, { ...props, ref });
});

export const ComboboxContent = forwardRef<HTMLDivElement, Omit<ComponentPropsWithoutRef<'div'>, 'id'>>(
  function ComboboxContent(props, ref) {
    const context = useCombo();
    useEffect(() => {
      const surface = context.surfaceRef.current;
      const input = context.anchorRef.current;
      if (!surface || !input) return;
      if (context.open && !surface.matches(':popover-open')) surface.showPopover({ source: input });
      if (!context.open && surface.matches(':popover-open')) surface.hidePopover();
      if (context.open) activeOption(context)?.scrollIntoView({ block: 'nearest' });
    }, [context.open, context.activeId, context.anchorRef, context.surfaceRef]);
    const node = createElement('div', {
      ...props,
      id: context.listboxId,
      ref(element: HTMLDivElement | null) {
        context.surfaceRef.current = element;
        if (typeof ref === 'function') ref(element);
        else if (ref) ref.current = element;
      },
      role: 'listbox',
      popover: 'auto',
      'data-vf-open': context.open ? '' : undefined,
      onToggle(event) {
        props.onToggle?.(event);
        if (event.target !== event.currentTarget) return;
        const actual = event.currentTarget.matches(':popover-open');
        if (actual !== context.open) context.setOpen(actual);
      },
      'aria-labelledby': props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.inputId),
      'data-vf-combobox-content': '',
    });
    return node;
  },
);

export interface ComboboxOptionProps extends Omit<ComponentPropsWithoutRef<'button'>, 'value'> {
  value: string;
  textValue?: string;
}
export const ComboboxOption = forwardRef<HTMLButtonElement, ComboboxOptionProps>(function ComboboxOption(
  { value, textValue, disabled: isDisabled, onClick, ...props },
  ref,
) {
  const context = useCombo();
  const uid = useId();
  const id = props.id ?? `vf-combobox-option-${uid}`;
  const label = textValue ?? value;
  const hidden =
    props.hidden || (context.filter && !!context.query &&
    !normalizeFilterText(label, context.locale).includes(normalizeFilterText(context.query, context.locale)));
  return createElement('button', {
    ...props,
    id,
    ref,
    type: 'button',
    role: 'option',
    tabIndex: -1,
    hidden,
    disabled: isDisabled,
    'aria-disabled': isDisabled || undefined,
    'aria-selected': context.activeId ? context.activeId === id : context.value === value,
    'data-vf-combobox-option': '',
    'data-vf-text-value': label,
    'data-vf-combobox-active': context.activeId === id ? '' : undefined,
    'data-vf-combobox-committed': context.value === value ? '' : undefined,
    onMouseDown(event) {
      props.onMouseDown?.(event);
      if (!event.defaultPrevented && event.button === 0) event.preventDefault();
    },
    onClick(event) {
      onClick?.(event);
      if (!event.defaultPrevented && !disabled(event.currentTarget) && !event.currentTarget.hidden)
        context.setValue(value, label);
    },
  });
});


/** Default authored option shape. Identity is independent of displayed text. */
export interface AutocompleteOptionData {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface AutocompleteOptionGroup<TOption> {
  groupLabel: string;
  options: readonly TOption[];
}

export type AutocompleteProps<TOption> = TextFieldAppearanceProps & {
  options: readonly (TOption | AutocompleteOptionGroup<TOption>)[];
  id?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?(query: string): void;
  getOptionValue?(option: TOption): string;
  getOptionLabel?(option: TOption): string;
  getOptionDisabled?(option: TOption): boolean;
  filterOptions?(options: readonly TOption[], query: string): readonly TOption[];
  renderOption?(option: TOption): ReactNode;
  locale?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  openOnFocus?: boolean;
  minSearchLength?: number;
  loading?: boolean;
  loadingText?: ReactNode;
  emptyText?: ReactNode;
  loadError?: ReactNode;
  indicator?: ReactNode;
  popupWidth?: 'trigger' | 'content';
  placement?: AnchorPlacement;
  offset?: string;
  maxPopupHeight?: string;
  minPopupWidth?: string;
  maxPopupWidth?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  style?: CSSProperties;
  className?: string;
} & (
  | { clearable: true; clearLabel: string; clearIndicator?: ReactNode }
  | { clearable?: false; clearLabel?: never; clearIndicator?: never }
);

function isAutocompleteGroup<TOption>(entry: TOption | AutocompleteOptionGroup<TOption>): entry is AutocompleteOptionGroup<TOption> {
  return !!entry && typeof entry === 'object' && 'groupLabel' in entry && 'options' in entry && Array.isArray(entry.options);
}

function optionValue<TOption>(option: TOption, props: AutocompleteProps<TOption>): string {
  const value = props.getOptionValue ? props.getOptionValue(option) : typeof option === 'string' ? option : (option as AutocompleteOptionData).value;
  if (typeof value !== 'string' || !value) throw new Error('Autocomplete options require unique nonempty string keys.');
  return value;
}
function optionLabel<TOption>(option: TOption, props: AutocompleteProps<TOption>): string {
  const label = props.getOptionLabel ? props.getOptionLabel(option) : typeof option === 'string' ? option : (option as AutocompleteOptionData).label;
  if (typeof label !== 'string') throw new Error('Autocomplete options require a string label.');
  return label;
}
function AutocompleteGroup({ label, children }: { label: string; children?: ReactNode }) {
  const id = useId();
  return createElement('div', { role: 'group', 'aria-labelledby': id, 'data-vf-combobox-group': '' },
    createElement('div', { id, 'data-vf-combobox-group-label': '' }, label), children);
}

function AutocompleteField<TOption>(props: AutocompleteProps<TOption>) {
  const context = useCombo();
  const uid = useId();
  const anchor = '--vf-combobox-' + uid.replace(/[^a-zA-Z0-9_-]/g, '-');
  const entries = props.options;
  const all = entries.flatMap(entry => isAutocompleteGroup<TOption>(entry) ? [...entry.options] : [entry]);
  const keys = all.map(option => optionValue(option, props));
  if (new Set(keys).size !== keys.length) throw new Error('Autocomplete options require unique nonempty string keys.');
  const available = context.query.length >= context.minSearchLength;
  const filtered = available && !props.loading && !props.loadError
    ? props.filterOptions?.(all, context.query) ?? all.filter(option =>
        normalizeFilterText(optionLabel(option, props), props.locale).includes(normalizeFilterText(context.query, props.locale)))
    : [];
  const filteredKeys = new Set(filtered.map(option => optionValue(option, props)));
  const resultText = props.loading ? props.loadingText : props.loadError ? props.loadError : available && filtered.length === 0 ? props.emptyText : null;
  const unavailable = props.disabled || props.readOnly;
  const renderOption = (option: TOption) => {
    const key = optionValue(option, props);
    const label = optionLabel(option, props);
    const data = typeof option === 'object' && option != null ? option as AutocompleteOptionData : undefined;
    return createElement(ComboboxOption, {
      key, value: key, textValue: label, hidden: !filteredKeys.has(key),
      disabled: props.getOptionDisabled?.(option) ?? data?.disabled ?? false,
      'aria-label': data?.description ? label + ', ' + data.description : label,
    }, props.renderOption?.(option) ?? createElement('span', null, label,
      data?.description && createElement('span', { 'data-vf-combobox-option-description': '' }, data.description)));
  };
  const options = entries.map((entry, index) => isAutocompleteGroup<TOption>(entry)
    ? entry.options.some(option => filteredKeys.has(optionValue(option, props)))
      ? createElement(AutocompleteGroup, { key: 'group-' + index, label: entry.groupLabel }, entry.options.map(renderOption))
      : null
    : renderOption(entry));
  const action = (label: string | undefined, icon: ReactNode, onClick: () => void, key: string, tabIndex?: number) =>
    createElement('button', {
      key, type: 'button', 'aria-label': label, 'data-vf-combobox-action': '', disabled: unavailable,
      ...(tabIndex !== undefined ? { tabIndex } : {}),
      onMouseDown: event => { if (event.button === 0) event.preventDefault(); },
      onClick,
    }, icon);
  const chevron = createElement(SvgIcon, { size: 'sm' }, createElement('path', {
    d: context.open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
  }));
  const clear = createElement(SvgIcon, { size: 'sm' }, createElement('path', {
    d: 'm6 6 12 12M18 6 6 18', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
  }));
  const trailing = createElement('span', { 'data-vf-combobox-actions': '' }, props.trailing,
    props.clearable && !unavailable && (context.query || context.value)
      ? action(props.clearLabel, props.clearIndicator ?? clear, () => {
          context.setValue('', '');
          context.anchorRef.current?.focus();
        }, 'clear')
      : null,
    // The combobox input is the keyboard entry point. The pointer affordance has a localized field name.
    action(props.label, props.indicator ?? chevron, () => {
      const wasOpen = context.open;
      context.anchorRef.current?.focus();
      context.setOpen(!wasOpen && available);
    }, 'toggle', -1));
  return createElement('div', {
    'data-vf-combobox-field': '',
    'data-vf-editor-full-width': props.fullWidth ? '' : undefined,
    className: props.className, dir: props.dir,
    style: { ...props.style, '--_vf-combobox-anchor': anchor } as CSSProperties,
  },
    createElement(ComboboxEditor, {
      appearance: {
        label: props.label, trailing,
        ...(props.variant !== undefined ? { variant: props.variant } : {}),
        ...(props.fieldSize !== undefined ? { fieldSize: props.fieldSize } : {}),
        ...(props.fullWidth !== undefined ? { fullWidth: props.fullWidth } : {}),
        ...(props.labelPlacement !== undefined ? { labelPlacement: props.labelPlacement } : {}),
        ...(props.textAlign !== undefined ? { textAlign: props.textAlign } : {}),
        ...(props.description !== undefined ? { description: props.description } : {}),
        ...(props.error !== undefined ? { error: props.error } : {}),
        ...(props.status !== undefined ? { status: props.status } : {}),
        ...(props.leading !== undefined ? { leading: props.leading } : {}),
      },
      autoComplete: 'off', disabled: props.disabled, readOnly: props.readOnly, placeholder: props.placeholder,
      onBlur(event) {
        // Abandoned restricted query never becomes an implicitly committed value.
        if (event.relatedTarget && context.surfaceRef.current?.contains(event.relatedTarget)) return;
        const selected = all.find(option => optionValue(option, props) === context.value);
        if (selected) context.setQuery(optionLabel(selected, props));
        else if (!context.value) context.setQuery('');
      },
    }),
    createElement(ComboboxContent, {
      'aria-label': props.label, 'aria-busy': props.loading || undefined,
      'data-vf-combobox-popup-width': props.popupWidth ?? 'trigger',
      'data-vf-placement': props.placement ?? 'bottom-start',
      style: {
        ...(props.offset !== undefined ? { '--_vf-combobox-offset': props.offset } : {}),
        ...(props.maxPopupHeight !== undefined ? { '--_vf-combobox-max-height': props.maxPopupHeight } : {}),
        ...(props.minPopupWidth !== undefined ? { '--_vf-combobox-min-width': props.minPopupWidth } : {}),
        ...(props.maxPopupWidth !== undefined ? { '--_vf-combobox-max-width': props.maxPopupWidth } : {}),
      } as CSSProperties,
    } as ComponentPropsWithoutRef<typeof ComboboxContent>, options,
    resultText && createElement('div', { role: 'presentation', 'data-vf-combobox-empty': '' }, resultText)),
    createElement('span', { role: 'status', 'data-vf-combobox-announcement': '' }, context.open ? resultText : null));
}

/** Options-based editable single selection over the existing Combobox parts. */
export function Autocomplete<TOption>(props: AutocompleteProps<TOption>): ReactElement {
  const all = props.options.flatMap(entry => isAutocompleteGroup<TOption>(entry) ? [...entry.options] : [entry]);
  const selected = all.find(option => optionValue(option, props) === (props.value ?? props.defaultValue));
  return createElement(ComboboxRoot, {
    ...(props.id !== undefined ? { id: props.id } : {}),
    ...(props.value !== undefined ? { value: props.value } : {}),
    ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
    ...(props.onValueChange !== undefined ? { onValueChange: props.onValueChange } : {}),
    ...(props.query !== undefined ? { query: props.query } : {}),
    defaultQuery: props.defaultQuery ?? (selected !== undefined ? optionLabel(selected, props) : ''),
    ...(props.onQueryChange !== undefined ? { onQueryChange: props.onQueryChange } : {}),
    ...(props.locale !== undefined ? { locale: props.locale } : {}),
    ...(props.openOnFocus !== undefined ? { openOnFocus: props.openOnFocus } : {}),
    ...(props.minSearchLength !== undefined ? { minSearchLength: props.minSearchLength } : {}),
    filter: false,
  }, createElement(AutocompleteField<TOption>, props));
}
