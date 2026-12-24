import {
    computed,
    inject,
    provide,
    type ComputedRef,
    type InjectionKey,
} from 'vue';

import type {
    ActionGroupAppearance,
} from '../contracts/grouping.js';

export interface ActionGroupContextValue {
    readonly appearance: ActionGroupAppearance;
    readonly disabled: boolean;
}

export type ActionGroupContext =
    ComputedRef<ActionGroupContextValue>;

export const ACTION_GROUP_CONTEXT:
    InjectionKey<ActionGroupContext> =
    Symbol('VyrnForge Action Group Context');

export function useActionGroup():
    ActionGroupContext | undefined {
    return inject(
        ACTION_GROUP_CONTEXT,
        undefined,
    );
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

export function provideActionGroup(
    appearance: () => ActionGroupAppearance,
    disabled: () => boolean,
): ActionGroupContext {
    const parent = useActionGroup();

    const context = computed(() =>
        resolveActionGroupContext(
            appearance(),
            disabled(),
            parent?.value,
        ),
    );

    provide(
        ACTION_GROUP_CONTEXT,
        context,
    );

    return context;
}