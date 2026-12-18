import type {
    ActionSelectionKey,
} from '../contracts/selection.js';

function isSameKey(
    first: ActionSelectionKey,
    second: ActionSelectionKey,
): boolean {
    return (
        first === second ||
        (
            typeof first === 'number' &&
            typeof second === 'number' &&
            Number.isNaN(first) &&
            Number.isNaN(second)
        )
    );
}

export function isSingleSelected<
    TKey extends ActionSelectionKey,
>(
    current: TKey | null,
    key: TKey,
): boolean {
    return current !== null &&
        isSameKey(current, key);
}

export function isMultipleSelected<
    TKey extends ActionSelectionKey,
>(
    current: readonly TKey[],
    key: TKey,
): boolean {
    return current.includes(key);
}

export function toggleSingleSelection<
    TKey extends ActionSelectionKey,
>(
    current: TKey | null,
    key: TKey,
    required = false,
): TKey | null {
    if (!isSingleSelected(current, key)) {
        return key;
    }

    return required ? current : null;
}

export function toggleMultipleSelection<
    TKey extends ActionSelectionKey,
>(
    current: readonly TKey[],
    key: TKey,
    required = false,
): readonly TKey[] {
    if (!isMultipleSelected(current, key)) {
        return [...current, key];
    }

    const next = current.filter(
        value => !isSameKey(value, key),
    );

    if (required && next.length === 0) {
        return current;
    }

    return next;
}

export function normalizeMultipleSelection<
    TKey extends ActionSelectionKey,
>(
    values: readonly TKey[],
): readonly TKey[] {
    const unique = [...new Set(values)];

    return unique.length === values.length
        ? values
        : unique;
}