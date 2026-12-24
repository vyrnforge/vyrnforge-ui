import {
    afterNextRender,
    DestroyRef,
    ElementRef,
    inject,
} from '@angular/core';

import {
    canActivate,
} from '../behaviors/activation.js';

export interface AngularActionActivationOptions {
    readonly disabled: () => boolean;
}

export function useActionActivation(
    options: AngularActionActivationOptions,
): void {
    const element = inject(
        ElementRef<HTMLButtonElement>,
    ).nativeElement;

    const destroyRef = inject(DestroyRef);

    const handleClick = (
        event: MouseEvent,
    ): void => {
        const allowed = canActivate({
            disabled:
                options.disabled() ||
                element.matches(':disabled'),

            ariaDisabled:
                element.getAttribute(
                    'aria-disabled',
                ) === 'true',

            defaultPrevented:
                event.defaultPrevented,
        });

        if (!allowed) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    };

    const renderRef = afterNextRender(() => {
        element.addEventListener(
            'click',
            handleClick,
            true,
        );

        destroyRef.onDestroy(() => {
            element.removeEventListener(
                'click',
                handleClick,
                true,
            );
        });
    });

    destroyRef.onDestroy(() => {
        renderRef.destroy();
    });
}