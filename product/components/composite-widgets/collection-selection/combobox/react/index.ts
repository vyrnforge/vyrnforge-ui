import {
  createContext,
  createElement,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { resolveNavigationIndex, type CollectionNavigationIntent } from '@vyrnforge/core/collection-navigation';

import type { AnchorPlacement } from '@vyrnforge/web';
import { TextField, type TextFieldAppearanceProps } from '@vyrnforge/react/text-field';
import { SvgIcon } from '@vyrnforge/react/icon';
import { Chip } from '@vyrnforge/react/chip';
import { TagGroupRoot, TagGroupItem } from '@vyrnforge/react/tag-group';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';

type Choice = { kind: 'option' | 'custom'; key: string; label: string; resolved?: boolean };

function choiceIdentity(item: Choice): string {
  return JSON.stringify([item.kind, item.key]);
}
function sameChoices(left: readonly Choice[], right: readonly Choice[]): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => {
      const other = right[index];
      return other !== undefined && item.kind === other.kind && item.key === other.key;
    })
  );
}
function singleChoice(value: string | undefined, label = value ?? ''): readonly Choice[] {
  return value ? [{ kind: 'option', key: value, label, resolved: false }] : [];
}

interface Ctx {
  open: boolean;
  setOpen(value: boolean): void;
  choices: readonly Choice[];
  multiple: boolean;
  freeSolo: boolean;
  autoHighlight: boolean;
  focusInput(): void;
  suppressFocusOpen: React.MutableRefObject<boolean>;
  setValue(value: string, label: string): void;
  commitCustom(): boolean;
  clear(): void;
  remove(item: Choice): void;
  reset(): readonly Choice[];
  resetChoices: readonly Choice[];
  formError: string;
  setFormError(message: string): void;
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
  popupId: string;
  footerRef: React.MutableRefObject<HTMLButtonElement | null>;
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
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  onValueChange?(value: string): void;
  onQueryChange?(query: string): void;
}
// The canonical owner has one selection/query/navigation state implementation. The
// authored API remains string-based; the options-based API maps its typed values here.
interface StateRootProps extends Omit<ComboboxRootProps, 'value' | 'defaultValue' | 'onValueChange'> {
  selection?: readonly Choice[];
  defaultSelection?: readonly Choice[];
  onSelectionChange?(selection: readonly Choice[]): void;
  multiple?: boolean;
  freeSolo?: boolean;
  autoHighlight?: boolean;
  closeOnSelect?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  syncSelectionLabel?: boolean;
  splitPopup?: boolean;
}
function ComboboxStateRoot({
  children,
  id,
  selection,
  defaultSelection = [],
  onSelectionChange,
  query: controlledQuery,
  defaultQuery = '',
  locale,
  filter = true,
  openOnFocus = true,
  minSearchLength = 0,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  multiple = false,
  freeSolo = false,
  autoHighlight = false,
  closeOnSelect = !multiple,
  disabled = false,
  readOnly = false,
  syncSelectionLabel = false,
  splitPopup = false,
  onQueryChange,
}: StateRootProps) {
  const initialSelection = useRef(defaultSelection);
  const initialQuery = useRef(defaultQuery);
  const [internalSelection, setInternalSelection] = useState(initialSelection.current);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internalQuery, setInternalQuery] = useState(initialQuery.current);
  const [acceptedLabels, setAcceptedLabels] = useState<readonly Choice[]>(selection ?? initialSelection.current);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const query = controlledQuery ?? internalQuery;
  const rawSelection = selection ?? internalSelection;
  // Keep the labels of accepted values when remote results temporarily omit them.
  const choices = rawSelection.map((item) =>
    item.resolved !== false
      ? item
      : (acceptedLabels.find((accepted) => choiceIdentity(accepted) === choiceIdentity(item)) ?? item),
  );
  const open = !disabled && !readOnly && (controlledOpen ?? internalOpen);
  const pending = useRef<{ previous: readonly Choice[]; next: readonly Choice[]; query: string | undefined } | null>(
    null,
  );
  const previousSelection = useRef(rawSelection);
  const uid = useId();
  const rootId = id ?? `vf-combobox-${uid}`;
  const inputId = `${rootId}-input`;
  const listboxId = `${rootId}-listbox`;
  const popupId = splitPopup ? `${rootId}-popup` : listboxId;
  const footerRef = useRef<HTMLButtonElement | null>(null);
  const anchorRef = useRef<HTMLInputElement | null>(null);
  const suppressFocusOpen = useRef(false);
  const surfaceRef = useRef<HTMLElement | null>(null);
  const requestQuery = useCallback(
    (next: string) => {
      if (next === query) return;
      if (controlledQuery === undefined) setInternalQuery(next);
      onQueryChange?.(next);
    },
    [controlledQuery, onQueryChange, query],
  );
  const requestOpen = useCallback(
    (next: boolean) => {
      if (next && (disabled || readOnly || inputUnavailable(anchorRef.current))) return;
      if (controlledOpen === undefined) setInternalOpen(next);
      if (next !== open) onOpenChange?.(next);
      if (!next) setActiveId(null);
    },
    [controlledOpen, disabled, onOpenChange, open, readOnly],
  );
  useEffect(() => {
    if ((disabled || readOnly) && controlledOpen === undefined) setInternalOpen(false);
    if (!open) setActiveId(null);
  }, [controlledOpen, disabled, open, readOnly]);
  useEffect(() => {
    setAcceptedLabels((previous) => {
      const next = rawSelection.map((item) =>
        item.resolved !== false
          ? item
          : (previous.find((accepted) => choiceIdentity(accepted) === choiceIdentity(item)) ?? item),
      );
      if (
        sameChoices(previous, next) &&
        previous.every((item, index) => item.label === next[index]?.label && item.resolved === next[index]?.resolved)
      )
        return previous;
      return next;
    });
  }, [rawSelection]);
  useEffect(() => {
    if (sameChoices(previousSelection.current, rawSelection)) return;
    previousSelection.current = rawSelection;
    const request = pending.current;
    pending.current = null;
    if (request && sameChoices(rawSelection, request.next)) {
      setAcceptedLabels(request.next);
      if (request.query !== undefined) requestQuery(request.query);
    } else if (syncSelectionLabel && controlledQuery === undefined) {
      // Programmatic changes synchronize display without fabricating query intent.
      setInternalQuery(multiple ? '' : (choices[0]?.label ?? ''));
    }
  }, [rawSelection, requestQuery, syncSelectionLabel, controlledQuery, multiple, choices]);
  function requestSelection(next: readonly Choice[], nextQuery?: string) {
    if (inputUnavailable(anchorRef.current)) return;
    pending.current = null;
    const changed = !sameChoices(next, rawSelection);
    if (selection === undefined || !changed) {
      if (selection === undefined) setInternalSelection(next);
      setAcceptedLabels(next);
      if (nextQuery !== undefined) requestQuery(nextQuery);
    } else {
      pending.current = { previous: rawSelection, next, query: nextQuery };
    }
    if (changed) onSelectionChange?.(next);
    setActiveId(null);
  }
  function choose(item: Choice) {
    const selected = choices.some((value) => choiceIdentity(value) === choiceIdentity(item));
    const next = multiple
      ? selected
        ? choices.filter((value) => choiceIdentity(value) !== choiceIdentity(item))
        : [...choices, item]
      : [item];
    requestSelection(next, multiple ? '' : item.label);
    anchorRef.current?.focus();
    if (closeOnSelect) requestOpen(false);
  }
  const context: Ctx = {
    open,
    setOpen: requestOpen,
    choices,
    multiple,
    freeSolo,
    autoHighlight,
    suppressFocusOpen,
    focusInput() {
      suppressFocusOpen.current = true;
      try {
        anchorRef.current?.focus({ preventScroll: true });
      } finally {
        suppressFocusOpen.current = false;
      }
    },
    setValue(next, label) {
      if (inputUnavailable(anchorRef.current)) {
        requestOpen(false);
        return;
      }
      if (!next) {
        requestSelection([], '');
        requestOpen(false);
      } else choose({ kind: 'option', key: next, label });
    },
    commitCustom() {
      if (!freeSolo || !query.trim() || inputUnavailable(anchorRef.current)) return false;
      choose({ kind: 'custom', key: query, label: query });
      return true;
    },
    clear() {
      requestSelection([], '');
      requestOpen(false);
    },
    remove(item) {
      requestSelection(choices.filter((value) => choiceIdentity(value) !== choiceIdentity(item)));
    },
    reset() {
      pending.current = null;
      const next = selection ?? initialSelection.current;
      if (selection === undefined) setInternalSelection(next);
      if (controlledQuery === undefined) {
        setInternalQuery(selection === undefined ? initialQuery.current : multiple ? '' : (choices[0]?.label ?? ''));
      }
      setActiveId(null);
      setFormError('');
      if (controlledOpen === undefined) setInternalOpen(false);
      return next;
    },
    resetChoices: selection ?? initialSelection.current,
    formError,
    setFormError,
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
    popupId,
    footerRef,
    anchorRef,
    surfaceRef,
  };
  return createElement(C.Provider, { value: context }, children);
}

export function ComboboxRoot({ value, defaultValue, onValueChange, ...props }: ComboboxRootProps): ReactElement {
  return createElement(ComboboxStateRoot, {
    ...props,
    ...(value !== undefined ? { selection: singleChoice(value) } : {}),
    defaultSelection: singleChoice(defaultValue),
    ...(onValueChange
      ? { onSelectionChange: (selection: readonly Choice[]) => onValueChange(selection[0]?.key ?? '') }
      : {}),
  });
}

type EditorInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'aria-controls' | 'value' | 'defaultValue'>;

// The editable interaction is identical in the authored and options-based compositions.
const ComboboxEditor = forwardRef<HTMLInputElement, EditorInputProps & { appearance?: TextFieldAppearanceProps }>(
  function ComboboxEditor({ appearance, ...props }, ref) {
    const context = useCombo();
    const composingRef = useRef(false);
    const lastCompositionInput = useRef<string | null>(null);
    const [compositionDraft, setCompositionDraft] = useState<string | null>(null);
    const inputProps: ComponentPropsWithoutRef<'input'> & {
      ref(node: HTMLInputElement | null): void;
      'data-vf-combobox-input': string;
    } = {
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
      'aria-activedescendant': context.open ? (context.activeId ?? undefined) : undefined,
      'data-vf-combobox-input': '',
      value: compositionDraft ?? context.query,
      onChange(event) {
        props.onChange?.(event);
        if (composingRef.current) {
          lastCompositionInput.current = event.currentTarget.value;
          setCompositionDraft(event.currentTarget.value);
        }
        if (!event.defaultPrevented) {
          context.setQuery(event.currentTarget.value);
          context.setOpen(event.currentTarget.value.length >= context.minSearchLength);
        }
      },
      onFocus(event) {
        props.onFocus?.(event);
        if (
          !event.defaultPrevented &&
          !context.suppressFocusOpen.current &&
          context.openOnFocus &&
          context.query.length >= context.minSearchLength
        )
          context.setOpen(true);
      },
      onBlur(event) {
        props.onBlur?.(event);
        if (!event.defaultPrevented && !context.surfaceRef.current?.contains(event.relatedTarget))
          context.setOpen(false);
      },
      onCompositionStart(event) {
        props.onCompositionStart?.(event);
        composingRef.current = true;
        lastCompositionInput.current = event.currentTarget.value;
        setCompositionDraft(event.currentTarget.value);
        if (!event.defaultPrevented && context.query.length >= context.minSearchLength) context.setOpen(true);
      },
      onCompositionEnd(event) {
        props.onCompositionEnd?.(event);
        const value = event.currentTarget.value;
        const previous = lastCompositionInput.current;
        composingRef.current = false;
        lastCompositionInput.current = null;
        setCompositionDraft(null);
        if (!event.defaultPrevented && value !== previous) {
          context.setQuery(value);
          context.setOpen(value.length >= context.minSearchLength);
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
        if (event.key === 'Enter') {
          const target = context.open ? activeOption(context) : null;
          if (target) {
            event.preventDefault();
            target.click();
            return;
          }
          if (context.commitCustom()) event.preventDefault();
          return;
        }
        if (event.key === 'Tab' && context.open) {
          const footer = context.footerRef.current;
          if (!event.shiftKey && footer && !footer.disabled) {
            event.preventDefault();
            footer.focus();
          } else context.setOpen(false);
        }
        if (event.key === 'Escape' && context.open) {
          event.preventDefault();
          context.setOpen(false);
        }
      },
    };
    if (appearance) {
      const { type: _type, prefix: _prefix, ...native } = inputProps;
      void _type;
      void _prefix;
      return createElement(TextField, {
        ...native,
        ...appearance,
        type: 'text',
        ref: (node: HTMLInputElement | HTMLTextAreaElement | null) => inputProps.ref(node as HTMLInputElement | null),
      });
    }
    return createElement('input', inputProps);
  },
);

export const ComboboxInput = forwardRef<HTMLInputElement, EditorInputProps>(function ComboboxInput(props, ref) {
  return createElement(ComboboxEditor, { ...props, ref });
});

type SurfaceProps = Omit<ComponentPropsWithoutRef<'div'>, 'id'> & {
  listboxAppearance?: AutocompleteSlotStyle | undefined;
  footer?: ReactNode;
  split?: boolean;
};
const ComboboxSurface = forwardRef<HTMLDivElement, SurfaceProps>(function ComboboxSurface(
  { listboxAppearance, footer, split, children, ...props },
  ref,
) {
  const context = useCombo();
  const [nativeRevision, setNativeRevision] = useState(0);
  useEffect(() => {
    const surface = context.surfaceRef.current;
    const input = context.anchorRef.current;
    if (!surface || !input) return;
    if (inputUnavailable(input)) {
      if (surface.matches(':popover-open')) surface.hidePopover();
      if (context.open) context.setOpen(false);
      return;
    }
    if (context.open && !surface.matches(':popover-open')) surface.showPopover({ source: input });
    if (!context.open && surface.matches(':popover-open')) surface.hidePopover();
    if (!context.open) return;
    const active = activeOption(context);
    if (active) active.scrollIntoView({ block: 'nearest' });
    else if (context.autoHighlight && visibleOptions(surface).some((option) => !disabled(option)))
      moveActive(context, 'next');
    else if (context.activeId) context.setActiveId(null);
  });
  // A rejected controlled light-dismiss still requires native reconciliation.
  void nativeRevision;
  const node = createElement('div', {
    ...props,
    id: context.popupId,
    ref(element: HTMLDivElement | null) {
      context.surfaceRef.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    role: split ? undefined : 'listbox',
    popover: 'auto',
    'data-vf-open': context.open ? '' : undefined,
    onToggle(event) {
      props.onToggle?.(event);
      if (event.target !== event.currentTarget) return;
      const actual = event.currentTarget.matches(':popover-open');
      if (actual !== context.open) {
        context.setOpen(actual);
        setNativeRevision((revision) => revision + 1);
      }
    },
    'aria-labelledby': split ? undefined : (props['aria-labelledby'] ?? context.inputId),
    'aria-busy': split ? undefined : props['aria-busy'],
    'aria-multiselectable': (!split && context.multiple) || undefined,
    'data-vf-combobox-content': '',
    'data-vf-combobox-split': split ? '' : undefined,
    children: split
      ? [
          createElement(
            'div',
            {
              key: 'listbox',
              id: context.listboxId,
              role: 'listbox',
              'aria-labelledby': props['aria-labelledby'] ?? context.inputId,
              'aria-busy': props['aria-busy'],
              'aria-multiselectable': context.multiple || undefined,
              'data-vf-combobox-listbox': '',
              ...listboxAppearance,
            },
            children,
          ),
          footer,
        ]
      : children,
  });
  return node;
});

export const ComboboxContent = forwardRef<HTMLDivElement, Omit<ComponentPropsWithoutRef<'div'>, 'id'>>(
  function ComboboxContent(props, ref) {
    return createElement(ComboboxSurface, { ...props, ref });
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
    props.hidden ||
    (context.filter &&
      !!context.query &&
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
    'aria-selected': context.multiple
      ? context.choices.some((item) => item.kind === 'option' && item.key === value)
      : context.activeId
        ? context.activeId === id
        : context.choices.some((item) => item.kind === 'option' && item.key === value),
    'data-vf-combobox-option': '',
    'data-vf-text-value': label,
    'data-vf-combobox-active': context.activeId === id ? '' : undefined,
    'data-vf-combobox-committed': context.choices.some((item) => item.kind === 'option' && item.key === value)
      ? ''
      : undefined,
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
  label: string;
  options: readonly TOption[];
}

/** Custom text has a different semantic identity from an authored option key. */
export type AutocompleteFreeValue<TKey extends string = string> =
  { kind: 'option'; value: TKey } | { kind: 'custom'; text: string };
export type AutocompleteKey<TOption> = TOption extends string
  ? TOption
  : TOption extends { value: infer TKey extends string }
    ? TKey
    : string;
export type AutocompleteControlledSelection<T> = { value?: T; defaultValue?: T; onValueChange?(value: T): void };
export type AutocompleteSelectionProps<TKey extends string = string> =
  | ({ multiple?: false; freeSolo?: false; removeLabel?: never } & AutocompleteControlledSelection<TKey | ''>)
  | ({ multiple: true; freeSolo?: false; removeLabel(label: string): string } & AutocompleteControlledSelection<
      readonly TKey[]
    >)
  | ({
      multiple?: false;
      freeSolo: true;
      removeLabel?: never;
    } & AutocompleteControlledSelection<AutocompleteFreeValue<TKey> | null>)
  | ({ multiple: true; freeSolo: true; removeLabel(label: string): string } & AutocompleteControlledSelection<
      readonly AutocompleteFreeValue<TKey>[]
    >);

export interface AutocompleteOptionState {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
  query: string;
  index: number;
}
export interface AutocompleteResultState {
  query: string;
  shown: number;
  matched: number;
  total: number;
  hasMore: boolean;
}
export interface AutocompleteSlotStyle {
  className?: string;
  style?: CSSProperties;
}
export type AutocompleteSlot =
  'popup' | 'listbox' | 'option' | 'group' | 'groupLabel' | 'empty' | 'loading' | 'footer' | 'createAction';
export type AutocompleteSlotStyles = Partial<Record<AutocompleteSlot, AutocompleteSlotStyle>>;
export type AutocompleteProps<TOption> = TextFieldAppearanceProps & {
  options: readonly (TOption | AutocompleteOptionGroup<TOption>)[];
  id?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?(query: string): void;
  getOptionValue?(option: TOption): AutocompleteKey<TOption>;
  getOptionLabel?(option: TOption): string;
  getOptionDisabled?(option: TOption): boolean;
  filterOptions?(options: readonly TOption[], query: string): readonly TOption[];
  renderOption?(option: TOption, state: AutocompleteOptionState): ReactNode;
  sortOptions?(left: TOption, right: TOption, query: string): number;
  groupBy?(option: TOption): string;
  renderGroupLabel?(label: string): ReactNode;
  /** Maximum number of data options mounted, applied after matching and sorting. */
  limit?: number;
  hideSelectedOptions?: boolean;
  slotStyles?: AutocompleteSlotStyles;
  renderFooter?(state: AutocompleteResultState): ReactNode;
  hasMore?: boolean;
  onLoadMore?(query: string): void;
  loadMoreLabel?: string;
  loadingMore?: boolean;
  creatable?: boolean;
  canCreate?(query: string): boolean;
  createLabel?(query: string): string;
  onCreateRequest?(query: string): void;
  /** For remote selections whose option is absent from the current result page. */
  getSelectedLabel?(value: AutocompleteKey<TOption>): string;
  renderValue?(option: TOption): ReactNode;
  locale?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  openOnFocus?: boolean;
  minSearchLength?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  autoHighlight?: boolean;
  closeOnSelect?: boolean;
  name?: string;
  form?: string;
  required?: boolean;
  toggleLabel?: string;
  inputRef?: Ref<HTMLInputElement>;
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
} & AutocompleteSelectionProps<AutocompleteKey<TOption>> &
  (
    | { clearable: true; clearLabel: string; clearIndicator?: ReactNode }
    | { clearable?: false; clearLabel?: never; clearIndicator?: never }
  );

function isAutocompleteGroup<TOption>(
  entry: TOption | AutocompleteOptionGroup<TOption>,
): entry is AutocompleteOptionGroup<TOption> {
  return !!entry && typeof entry === 'object' && 'label' in entry && 'options' in entry && Array.isArray(entry.options);
}

function optionValue<TOption>(option: TOption, props: AutocompleteProps<TOption>): string {
  const value = props.getOptionValue
    ? props.getOptionValue(option)
    : typeof option === 'string'
      ? option
      : (option as AutocompleteOptionData).value;
  if (typeof value !== 'string' || !value) throw new Error('Autocomplete options require unique nonempty string keys.');
  return value;
}
function optionLabel<TOption>(option: TOption, props: AutocompleteProps<TOption>): string {
  const label = props.getOptionLabel
    ? props.getOptionLabel(option)
    : typeof option === 'string'
      ? option
      : (option as AutocompleteOptionData).label;
  if (typeof label !== 'string') throw new Error('Autocomplete options require a string label.');
  return label;
}
function AutocompleteGroup({
  label,
  children,
  visual,
  groupStyle,
  labelStyle,
}: {
  label: string;
  children?: ReactNode;
  visual?: ReactNode;
  groupStyle?: AutocompleteSlotStyle | undefined;
  labelStyle?: AutocompleteSlotStyle | undefined;
}) {
  return createElement(
    'div',
    { role: 'group', 'aria-label': label, 'data-vf-combobox-group': '', ...groupStyle },
    createElement('div', { 'data-vf-combobox-group-label': '', ...labelStyle }, visual ?? label),
    children,
  );
}

function AutocompleteField<TOption>(props: AutocompleteProps<TOption>) {
  const context = useCombo();
  const uid = useId();
  const anchor = '--vf-combobox-' + uid.replace(/[^a-zA-Z0-9_-]/g, '-');
  const entries = props.options;
  const all = entries.flatMap((entry) => (isAutocompleteGroup<TOption>(entry) ? [...entry.options] : [entry]));
  const keys = all.map((option) => optionValue(option, props));
  const keySet = new Set(keys);
  if (keySet.size !== keys.length) throw new Error('Autocomplete options require unique nonempty string keys.');
  const selectedLabel = context.choices[0]?.label;
  const filterQuery = !context.multiple && context.query === selectedLabel ? '' : context.query;
  const available = filterQuery.length >= context.minSearchLength;
  const filtered =
    available && !props.loading && !props.loadError
      ? (props.filterOptions?.(all, filterQuery) ??
        all.filter((option) =>
          normalizeFilterText(optionLabel(option, props), props.locale).includes(
            normalizeFilterText(filterQuery, props.locale),
          ),
        ))
      : [];
  const filteredKeys = new Set(filtered.map((option) => optionValue(option, props)));
  if (filteredKeys.size !== filtered.length || [...filteredKeys].some((key) => !keySet.has(key)))
    throw new Error('Autocomplete filterOptions must return a unique subset of the supplied options.');
  const selectedKeys = new Set(context.choices.filter((item) => item.kind === 'option').map((item) => item.key));
  const eligible = filtered.filter(
    (option) => !props.hideSelectedOptions || !selectedKeys.has(optionValue(option, props)),
  );
  const sortOptions = props.sortOptions;
  const sorted = sortOptions ? [...eligible].sort((left, right) => sortOptions(left, right, filterQuery)) : eligible;
  const max =
    props.limit === undefined || !Number.isFinite(props.limit) ? sorted.length : Math.max(0, Math.floor(props.limit));
  const visible = sorted.slice(0, max);
  const resultState: AutocompleteResultState = {
    query: filterQuery,
    shown: visible.length,
    matched: sorted.length,
    total: all.length,
    hasMore: !!props.hasMore,
  };
  const resultText = props.loading
    ? props.loadingText
    : props.loadError
      ? props.loadError
      : available && visible.length === 0
        ? props.emptyText
        : null;
  const unavailable = props.disabled || props.readOnly;
  const removeLabel = props.multiple ? props.removeLabel : undefined;
  const tags = props.multiple
    ? createElement(
        TagGroupRoot,
        {
          'aria-label': props.label,
          ...{ 'data-vf-combobox-tags': '' },
          onFocus(event) {
            if (event.target === event.currentTarget && context.choices.length === 0)
              context.anchorRef.current?.focus();
          },
        },
        context.choices.map((item) => {
          const option =
            item.kind === 'option' ? all.find((candidate) => optionValue(candidate, props) === item.key) : undefined;
          const label = option !== undefined ? optionLabel(option, props) : item.label;
          const chipProps = {
            children: label,
            size: 'sm' as const,
            wrap: true,
            disabled: props.disabled ?? false,
            ...(option !== undefined && props.renderValue ? { leading: props.renderValue(option) } : {}),
          };
          return createElement(
            TagGroupItem,
            { key: choiceIdentity(item) },
            !unavailable && removeLabel
              ? createElement(Chip, {
                  ...chipProps,
                  onRemove: () => context.remove(item),
                  removeLabel: removeLabel(label),
                })
              : createElement(Chip, chipProps),
          );
        }),
      )
    : null;
  const selectedOption =
    !props.multiple && context.choices[0]?.kind === 'option'
      ? all.find((option) => optionValue(option, props) === context.choices[0]?.key)
      : undefined;
  const selectedDecoration =
    selectedOption !== undefined && context.query === selectedLabel && props.renderValue
      ? createElement('span', { 'aria-hidden': true }, props.renderValue(selectedOption))
      : null;
  const leading =
    props.leading || tags || selectedDecoration
      ? createElement('div', { 'data-vf-combobox-leading': '' }, props.leading, tags, selectedDecoration)
      : undefined;
  const renderOption = (option: TOption, index: number) => {
    const key = optionValue(option, props);
    const label = optionLabel(option, props);
    const data =
      typeof option === 'object' && option != null ? (option as unknown as Partial<AutocompleteOptionData>) : undefined;
    const id = context.listboxId + '-option-' + encodeURIComponent(key);
    const state: AutocompleteOptionState = {
      selected: selectedKeys.has(key),
      highlighted: context.activeId === id,
      disabled: props.getOptionDisabled?.(option) ?? data?.disabled ?? false,
      query: filterQuery,
      index,
    };
    return createElement(
      ComboboxOption,
      {
        ...props.slotStyles?.option,
        key,
        id,
        value: key,
        textValue: label,
        disabled: state.disabled,
        'aria-label': data?.description ? label + ', ' + data.description : label,
      },
      props.renderOption?.(option, state) ??
        createElement(
          'span',
          null,
          label,
          data?.description && createElement('span', { 'data-vf-combobox-option-description': '' }, data.description),
        ),
    );
  };
  const groupMap = new Map<string, string>();
  if (!props.groupBy)
    for (const entry of entries) {
      if (isAutocompleteGroup<TOption>(entry))
        for (const option of entry.options) groupMap.set(optionValue(option, props), entry.label);
    }
  // Group in first-result order; sorting and limiting take effect before grouping.
  const grouped = new Map<string, { option: TOption; index: number }[]>();
  const ungrouped: ReactNode[] = [];
  visible.forEach((option, index) => {
    const group = props.groupBy?.(option) ?? groupMap.get(optionValue(option, props));
    if (group === undefined) ungrouped.push(renderOption(option, index));
    else {
      const members = grouped.get(group) ?? [];
      members.push({ option, index });
      grouped.set(group, members);
    }
  });
  const options = [
    ...ungrouped,
    ...Array.from(grouped, ([label, members]) =>
      createElement(
        AutocompleteGroup,
        {
          key: 'group-' + label,
          label,
          visual: props.renderGroupLabel?.(label),
          groupStyle: props.slotStyles?.group,
          labelStyle: props.slotStyles?.groupLabel,
        },
        members.map(({ option, index }) => renderOption(option, index)),
      ),
    ),
  ];
  const candidate = filterQuery.trim();
  const canCreate =
    !!props.creatable &&
    !!props.onCreateRequest &&
    !!props.createLabel &&
    !unavailable &&
    available &&
    !props.loading &&
    !props.loadError &&
    !!candidate &&
    !all.some(
      (option) =>
        normalizeFilterText(optionLabel(option, props).trim(), props.locale) ===
        normalizeFilterText(candidate, props.locale),
    ) &&
    (props.canCreate?.(candidate) ?? true);
  const createId = context.listboxId + '-create';
  const createAction = canCreate
    ? createElement(
        'button',
        {
          ...props.slotStyles?.createAction,
          id: createId,
          key: 'create',
          type: 'button',
          role: 'option',
          tabIndex: -1,
          'aria-selected': !context.multiple && context.activeId === createId,
          'data-vf-combobox-option': '',
          'data-vf-combobox-create': '',
          'data-vf-combobox-active': context.activeId === createId ? '' : undefined,
          onMouseDown(event) {
            if (event.button === 0) event.preventDefault();
          },
          onClick() {
            if (inputUnavailable(context.anchorRef.current)) return;
            context.focusInput();
            context.setOpen(false);
            // Request only. The application owns creation, approval and accepted selection.
            props.onCreateRequest?.(candidate);
          },
        },
        props.createLabel?.(candidate),
      )
    : null;
  const footerContent = props.renderFooter?.(resultState);
  const hasLoadMore =
    !!props.hasMore &&
    !!props.onLoadMore &&
    !!props.loadMoreLabel &&
    !unavailable &&
    available &&
    !props.loading &&
    !props.loadError;
  const footer =
    footerContent != null || hasLoadMore
      ? createElement(
          'div',
          {
            key: 'footer',
            'data-vf-combobox-footer': '',
            ...props.slotStyles?.footer,
            onBlur(event: React.FocusEvent<HTMLDivElement>) {
              if (
                !context.surfaceRef.current?.contains(event.relatedTarget) &&
                event.relatedTarget !== context.anchorRef.current
              )
                context.setOpen(false);
            },
            onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
              if (event.key === 'Escape') {
                event.preventDefault();
                context.focusInput();
                context.setOpen(false);
              }
            },
          },
          footerContent != null ? createElement('div', { role: 'status' }, footerContent) : null,
          hasLoadMore
            ? createElement(
                'button',
                {
                  type: 'button',
                  ref: context.footerRef,
                  disabled: props.loadingMore,
                  'data-vf-combobox-load-more': '',
                  onMouseDown(event) {
                    if (event.button === 0) event.preventDefault();
                  },
                  onClick() {
                    if (inputUnavailable(context.anchorRef.current)) return;
                    context.focusInput();
                    props.onLoadMore?.(filterQuery);
                  },
                },
                props.loadMoreLabel,
              )
            : null,
        )
      : null;
  const action = (label: string | undefined, icon: ReactNode, onClick: () => void, key: string, tabIndex?: number) =>
    createElement(
      'button',
      {
        key,
        type: 'button',
        'aria-label': label,
        'data-vf-combobox-action': '',
        disabled: unavailable,
        ...(tabIndex !== undefined
          ? {
              tabIndex,
              'aria-expanded': context.open,
              'aria-controls': context.listboxId,
              'aria-haspopup': 'listbox' as const,
              popoverTarget: context.popupId,
            }
          : {}),
        onMouseDown: (event) => {
          if (event.button === 0) event.preventDefault();
        },
        onClick(event) {
          event.preventDefault();
          onClick();
        },
      },
      icon,
    );
  const chevron = createElement(
    SvgIcon,
    { size: 'sm' },
    createElement('path', {
      d: context.open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );
  const clear = createElement(
    SvgIcon,
    { size: 'sm' },
    createElement('path', {
      d: 'm6 6 12 12M18 6 6 18',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
    }),
  );
  const trailing = createElement(
    'span',
    { 'data-vf-combobox-actions': '' },
    props.trailing,
    props.clearable && !unavailable && (context.query || context.choices.length > 0)
      ? action(
          props.clearLabel,
          props.clearIndicator ?? clear,
          () => {
            context.focusInput();
            context.clear();
          },
          'clear',
        )
      : null,
    // The combobox input is the keyboard entry point. The pointer affordance has a localized field name.
    action(
      props.toggleLabel ?? props.label,
      props.indicator ?? chevron,
      () => {
        const wasOpen = context.surfaceRef.current?.matches(':popover-open') ?? context.open;
        context.focusInput();
        context.setOpen(!wasOpen && available);
      },
      'toggle',
      -1,
    ),
  );
  return createElement(
    'div',
    {
      'data-vf-combobox-field': '',
      'data-vf-editor-full-width': props.fullWidth ? '' : undefined,
      'data-vf-combobox-multiple': props.multiple ? '' : undefined,
      className: props.className,
      dir: props.dir,
      style: { ...props.style, '--_vf-combobox-anchor': anchor } as CSSProperties,
      onClick(event: React.MouseEvent<HTMLDivElement>) {
        const target = event.target;
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          !(target instanceof Element) ||
          !target.closest('[data-vf-text-field-control]') ||
          target.closest('button, a, label, [contenteditable="true"]') ||
          unavailable ||
          !context.openOnFocus ||
          !available
        )
          return;
        const input = context.anchorRef.current;
        if (!input || inputUnavailable(input)) return;
        context.focusInput();
        // The browser can light-dismiss on pointerup before the editable click.
        // Reopen an accepted open state; otherwise ask the state owner to open.
        const surface = context.surfaceRef.current;
        if (context.open && surface && !surface.matches(':popover-open')) surface.showPopover({ source: input });
        else if (!context.open) context.setOpen(true);
      },
    },
    createElement(ComboboxEditor, {
      appearance: {
        label: props.label,
        trailing,
        ...(props.variant !== undefined ? { variant: props.variant } : {}),
        ...(props.fieldSize !== undefined ? { fieldSize: props.fieldSize } : {}),
        ...(props.fullWidth !== undefined ? { fullWidth: props.fullWidth } : {}),
        ...(props.labelPlacement !== undefined ? { labelPlacement: props.labelPlacement } : {}),
        ...(props.textAlign !== undefined ? { textAlign: props.textAlign } : {}),
        ...(props.description !== undefined ? { description: props.description } : {}),
        ...(props.error || context.formError ? { error: props.error || context.formError } : {}),
        ...(props.status !== undefined ? { status: props.status } : {}),
        ...(leading !== undefined ? { leading } : {}),
        ...(props.prefix !== undefined ? { prefix: props.prefix } : {}),
        ...(props.suffix !== undefined ? { suffix: props.suffix } : {}),
      },
      ...(props.inputRef !== undefined ? { ref: props.inputRef } : {}),
      autoComplete: 'off',
      disabled: props.disabled,
      readOnly: props.readOnly,
      placeholder: props.placeholder,
      'aria-required': props.required || undefined,
      onBlur(event) {
        // Abandoned restricted query never becomes an implicitly committed value.
        if (
          event.relatedTarget &&
          event.currentTarget.closest('[data-vf-combobox-field]')?.contains(event.relatedTarget)
        )
          return;
        context.setQuery(context.multiple ? '' : (context.choices[0]?.label ?? ''));
      },
    }),
    createElement(
      ComboboxSurface,
      {
        ...props.slotStyles?.popup,
        split: true,
        listboxAppearance: props.slotStyles?.listbox,
        footer,
        'aria-labelledby': context.inputId + '-label',
        'aria-busy': props.loading || undefined,
        'data-vf-combobox-popup-width': props.popupWidth ?? 'trigger',
        'data-vf-placement': props.placement ?? 'bottom-start',
        style: {
          ...(props.offset !== undefined ? { '--_vf-combobox-offset': props.offset } : {}),
          ...(props.maxPopupHeight !== undefined ? { '--_vf-combobox-max-height': props.maxPopupHeight } : {}),
          ...(props.minPopupWidth !== undefined ? { '--_vf-combobox-min-width': props.minPopupWidth } : {}),
          ...(props.maxPopupWidth !== undefined ? { '--_vf-combobox-max-width': props.maxPopupWidth } : {}),
          ...props.slotStyles?.popup?.style,
        } as CSSProperties,
      } as SurfaceProps,
      options,
      createAction,
      props.loading
        ? createElement(
            Loading,
            { size: 'sm', role: 'presentation', ...{ 'data-vf-combobox-empty': '' }, ...props.slotStyles?.loading },
            createElement(LoadingIndicator, null),
            resultText,
          )
        : resultText &&
            createElement(
              'div',
              { role: 'presentation', 'data-vf-combobox-empty': '', ...props.slotStyles?.empty },
              resultText,
            ),
    ),
    createElement('span', { role: 'status', 'data-vf-combobox-announcement': '' }, context.open ? resultText : null),
    props.name !== undefined || props.required || props.form !== undefined
      ? createElement(AutocompleteFormControl, {
          ...(props.name !== undefined ? { name: props.name } : {}),
          ...(props.form !== undefined ? { form: props.form } : {}),
          ...(props.required !== undefined ? { required: props.required && !props.readOnly } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
        })
      : null,
  );
}

// Native select validation/submission uses committed values, never the search text.
// Free-mode values are tagged on submission so custom text cannot alias an option key.
function AutocompleteFormControl({
  name,
  form,
  required,
  disabled,
}: {
  name?: string;
  form?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const context = useCombo();
  const control = useRef<HTMLSelectElement | null>(null);
  const reset = useRef(context.reset);
  const message = context.formError;
  const setMessage = context.setFormError;
  const serialize = (item: Choice) =>
    context.freeSolo
      ? JSON.stringify(
          item.kind === 'option' ? { kind: 'option', value: item.key } : { kind: 'custom', text: item.key },
        )
      : item.key;
  const values = context.choices.map(serialize);
  const defaults = context.resetChoices.map(serialize);
  const options = [
    ...new Map([...context.choices, ...context.resetChoices].map((item) => [serialize(item), item])).entries(),
  ];
  function sync(element: HTMLSelectElement, keys: readonly string[]) {
    for (const option of element.options) option.selected = keys.includes(option.value);
    if (!element.multiple && keys.length === 0) element.value = '';
  }
  useLayoutEffect(() => {
    reset.current = context.reset;
    const element = control.current;
    if (!element) return;
    for (const option of element.options) option.defaultSelected = defaults.includes(option.value);
    sync(element, values);
    if (message && (element.validity.valid || element.matches(':disabled'))) setMessage('');
  });
  useEffect(() => {
    const element = control.current;
    if (!element) return;
    let active = true;
    const onReset = (event: Event) => {
      if (!element.form || element.form !== event.target) return;
      setTimeout(() => {
        if (!active || event.defaultPrevented || element.form !== event.target) return;
        sync(element, reset.current().map(serialize));
        setMessage('');
      }, 0);
    };
    element.ownerDocument.addEventListener('reset', onReset, true);
    return () => {
      active = false;
      element.ownerDocument.removeEventListener('reset', onReset, true);
    };
  }, []);
  return createElement(
    'div',
    { 'data-vf-combobox-form-control': '' },
    createElement(
      'select',
      {
        ref: control,
        name,
        form,
        required,
        disabled,
        multiple: context.multiple,
        hidden: true,
        'aria-hidden': true,
        tabIndex: -1,
        value: context.multiple ? values : (values[0] ?? ''),
        onChange: (event) => sync(event.currentTarget, values),
        onInvalid(event) {
          event.preventDefault();
          setMessage(event.currentTarget.validationMessage);
          const first = Array.from(event.currentTarget.form?.elements ?? []).find(
            (candidate) => candidate.matches(':invalid') && !candidate.matches('fieldset'),
          );
          if (!first || first === event.currentTarget) context.anchorRef.current?.focus();
        },
      },
      !context.multiple && createElement('option', { value: '' }),
      options.map(([key, item]) => createElement('option', { key, value: key }, item.label)),
    ),
    createElement('span', { role: 'status', 'data-vf-combobox-announcement': '' }, message),
  );
}

function choicesFor<TOption>(
  value: AutocompleteProps<TOption>['value'],
  props: AutocompleteProps<TOption>,
): readonly Choice[] {
  const all = props.options.flatMap((entry) => (isAutocompleteGroup<TOption>(entry) ? [...entry.options] : [entry]));
  const values: readonly (string | AutocompleteFreeValue)[] =
    value == null || value === '' ? [] : typeof value === 'string' || 'kind' in value ? [value] : value;
  return values.map((entry: string | AutocompleteFreeValue) => {
    if (typeof entry !== 'string' && entry.kind === 'custom')
      return { kind: 'custom', key: entry.text, label: entry.text };
    const key = typeof entry === 'string' ? entry : entry.value;
    const option = all.find((candidate) => optionValue(candidate, props) === key);
    const knownLabel =
      option !== undefined ? optionLabel(option, props) : props.getSelectedLabel?.(key as AutocompleteKey<TOption>);
    return { kind: 'option', key, label: knownLabel ?? key, resolved: knownLabel !== undefined };
  });
}
function notifySelection<TOption>(props: AutocompleteProps<TOption>, choices: readonly Choice[]) {
  if (props.freeSolo) {
    const values: AutocompleteFreeValue<AutocompleteKey<TOption>>[] = choices.map((item) =>
      item.kind === 'option'
        ? { kind: 'option', value: item.key as AutocompleteKey<TOption> }
        : { kind: 'custom', text: item.key },
    );
    if (props.multiple) props.onValueChange?.(values);
    else props.onValueChange?.(values[0] ?? null);
  } else {
    const values = choices.map((item) => item.key as AutocompleteKey<TOption>);
    if (props.multiple) props.onValueChange?.(values);
    else props.onValueChange?.(values[0] ?? '');
  }
}

/** Options-based editable selection over the existing Combobox interaction. */
export function Autocomplete<TOption>(props: AutocompleteProps<TOption>): ReactElement {
  const defaults = choicesFor(props.defaultValue, props);
  const selection = props.value !== undefined ? choicesFor(props.value, props) : undefined;
  return createElement(
    ComboboxStateRoot,
    {
      ...(props.id !== undefined ? { id: props.id } : {}),
      ...(selection !== undefined ? { selection } : {}),
      defaultSelection: defaults,
      onSelectionChange: (items: readonly Choice[]) => notifySelection(props, items),
      ...(props.query !== undefined ? { query: props.query } : {}),
      defaultQuery: props.defaultQuery ?? (props.multiple ? '' : ((selection ?? defaults)[0]?.label ?? '')),
      ...(props.onQueryChange !== undefined ? { onQueryChange: props.onQueryChange } : {}),
      ...(props.locale !== undefined ? { locale: props.locale } : {}),
      ...(props.openOnFocus !== undefined ? { openOnFocus: props.openOnFocus } : {}),
      ...(props.minSearchLength !== undefined ? { minSearchLength: props.minSearchLength } : {}),
      ...(props.open !== undefined ? { open: props.open } : {}),
      ...(props.defaultOpen !== undefined ? { defaultOpen: props.defaultOpen } : {}),
      ...(props.onOpenChange !== undefined ? { onOpenChange: props.onOpenChange } : {}),
      ...(props.autoHighlight !== undefined ? { autoHighlight: props.autoHighlight } : {}),
      ...(props.closeOnSelect !== undefined ? { closeOnSelect: props.closeOnSelect } : {}),
      multiple: props.multiple ?? false,
      freeSolo: props.freeSolo ?? false,
      disabled: props.disabled ?? false,
      readOnly: props.readOnly ?? false,
      syncSelectionLabel: true,
      splitPopup: true,
      filter: false,
    },
    createElement(AutocompleteField<TOption>, props),
  );
}
