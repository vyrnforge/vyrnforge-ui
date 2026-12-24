import {
    InjectionToken,
    computed,
    inject,
    type Signal,
} from '@angular/core';

import type {
    ActionGroupAppearance,
} from '../contracts/grouping.js';

export interface ActionGroupContextValue {
    readonly appearance: ActionGroupAppearance;
    readonly disabled: boolean;
}

export const ACTION_GROUP_CONTEXT =
    new InjectionToken<
        Signal<ActionGroupContextValue>
    >('VyrnForge Action Group Context');

export function injectActionGroup():
    Signal<ActionGroupContextValue | undefined> {
    const context = inject(
        ACTION_GROUP_CONTEXT,
        {
            optional: true,
            skipSelf: true,
        },
    );

    return computed(() => context?.());
}

export function resolveActionGroupContext(
    appearance: ActionGroupAppearance,
    disabled: boolean,
    parent?: ActionGroupContextValue,
): ActionGroupContextValue {
    const variant =
        appearance.variant ??
        parent?.appearance.variant;

    const tone =
        appearance.tone ??
        parent?.appearance.tone;

    const size =
        appearance.size ??
        parent?.appearance.size;

    const shape =
        appearance.shape ??
        parent?.appearance.shape;

    return {
        appearance: {
            ...(variant !== undefined && { variant }),
            ...(tone !== undefined && { tone }),
            ...(size !== undefined && { size }),
            ...(shape !== undefined && { shape }),
        },

        disabled:
            disabled ||
            Boolean(parent?.disabled),
    };
}