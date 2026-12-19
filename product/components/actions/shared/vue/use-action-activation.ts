import {
    canActivate,
} from '../behaviors/activation.js';

export type ActionClickHandler =
    (event: MouseEvent) => void;

export type ActionClickListener =
    | ActionClickHandler
    | readonly ActionClickHandler[];

export interface UseActionActivationOptions {
    readonly disabled?: () => boolean;

    readonly ariaDisabled?: () => boolean;

    readonly onClick?: () =>
        ActionClickListener | undefined;

    readonly onActivate?: ActionClickHandler;
}

function isActivationAllowed(
    event: MouseEvent,
    options: UseActionActivationOptions,
): boolean {
    const element =
        event.currentTarget as HTMLButtonElement | null;

    return canActivate({
        disabled:
            Boolean(options.disabled?.()) ||
            Boolean(element?.matches(':disabled')),

        ariaDisabled:
            Boolean(options.ariaDisabled?.()) ||
            element?.getAttribute('aria-disabled') === 'true',

        defaultPrevented:
            event.defaultPrevented,
    });
}

function invokeClickListener(
    listener: ActionClickListener | undefined,
    event: MouseEvent,
): void {
    if (typeof listener === 'function') {
        listener(event);
        return;
    }

    if (listener) {
        for (const handler of listener) {
            handler(event);
        }
    }
}

export function useActionActivation(
    options: UseActionActivationOptions,
): ActionClickHandler {
    return event => {
        if (!isActivationAllowed(event, options)) {
            event.preventDefault();
            return;
        }

        invokeClickListener(
            options.onClick?.(),
            event,
        );

        if (!isActivationAllowed(event, options)) {
            event.preventDefault();
            return;
        }

        options.onActivate?.(event);
    };
}