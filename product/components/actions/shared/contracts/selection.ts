/**
 * Supported selection identifiers.
 */
export type ActionSelectionKey = string | number;

/**
 * Shared controlled and uncontrolled selection state.
 */
export interface ActionSelectionState<TValue> {
    value?: TValue;
    defaultValue?: TValue;
    onValueChange?: (value: TValue) => void;
    required?: boolean;
}

/**
 * Single-selection contract.
 */
export type ActionSingleSelection<
    TKey extends ActionSelectionKey = string,
> = ActionSelectionState<TKey | null> & {
    mode?: 'single';
};

/**
 * Multiple-selection contract.
 */
export type ActionMultipleSelection<
    TKey extends ActionSelectionKey = string,
> = ActionSelectionState<readonly TKey[]> & {
    mode: 'multiple';
};

/**
 * Canonical selection contract for grouped actions.
 */
export type ActionSelection<
    TKey extends ActionSelectionKey = string,
> =
    | ActionSingleSelection<TKey>
    | ActionMultipleSelection<TKey>;