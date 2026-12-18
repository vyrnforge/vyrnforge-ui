import {
    useCallback,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

import {
    resolveInitialState,
    resolveState,
} from '../behaviors/state.js';

export interface UseActionStateOptions<T> {
    value?: T;
    defaultValue?: T;
    fallback: T;
    onChange?: (value: T) => void;
}

export interface UseActionStateResult<T> {
    readonly value: T;
    readonly controlled: boolean;

    setValue: (value: T) => void;

    updateValue: (
        transition: (current: T) => T,
    ) => void;
}

export function useActionState<T>({
    value,
    defaultValue,
    fallback,
    onChange,
}: UseActionStateOptions<T>): UseActionStateResult<T> {
    const [internalValue, setInternalValue] =
        useState<T>(() =>
            resolveInitialState(defaultValue, fallback),
        );

    const state = resolveState(
        value,
        internalValue,
    );

    const currentValueRef = useRef(state.value);

    useLayoutEffect(() => {
        currentValueRef.current = state.value;
    }, [state.value]);

    const setValue = useCallback(
        (next: T) => {
            const current = state.controlled
                ? state.value
                : currentValueRef.current;

            if (Object.is(current, next)) {
                return;
            }

            if (!state.controlled) {
                currentValueRef.current = next;
                setInternalValue(() => next);
            }

            onChange?.(next);
        },
        [
            state.controlled,
            state.value,
            onChange,
        ],
    );

    const updateValue = useCallback(
        (transition: (current: T) => T) => {
            const current = state.controlled
                ? state.value
                : currentValueRef.current;

            setValue(transition(current));
        },
        [
            state.controlled,
            state.value,
            setValue,
        ],
    );

    return {
        value: state.value,
        controlled: state.controlled,
        setValue,
        updateValue,
    };
}