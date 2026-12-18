export interface ActionState<T> {
    readonly value: T;
    readonly controlled: boolean;
}

export function isControlled<T>(
    value: T | undefined,
): value is T {
    return value !== undefined;
}

export function resolveInitialState<T>(
    defaultValue: T | undefined,
    fallback: T,
): T {
    return defaultValue === undefined
        ? fallback
        : defaultValue;
}

export function resolveState<T>(
    controlledValue: T | undefined,
    internalValue: T,
): ActionState<T> {
    if (isControlled(controlledValue)) {
        return {
            value: controlledValue,
            controlled: true,
        };
    }

    return {
        value: internalValue,
        controlled: false,
    };
}