import {
    createContext,
    useContext,
} from 'react';

import type {
    ActionGroupAppearance,
    ActionSelectionKey,
} from '../contracts/index.js';

export interface ActionGroupContextValue {
    readonly appearance: ActionGroupAppearance;
    readonly disabled: boolean;
}

export interface ActionSelectionContextValue {
    readonly mode: 'single' | 'multiple';

    readonly isSelected: (
        key: ActionSelectionKey,
    ) => boolean;

    readonly requestSelection: (
        key: ActionSelectionKey,
    ) => void;
}

export type ResolvedActionGroupProperties =
    ActionGroupAppearance & {
        disabled: boolean;
    };

export const ActionGroupContext =
    createContext<ActionGroupContextValue | null>(
        null,
    );

export const ActionSelectionContext =
    createContext<ActionSelectionContextValue | null>(
        null,
    );

export function useActionGroup():
    ActionGroupContextValue | null {
    return useContext(ActionGroupContext);
}

export function useActionSelection():
    ActionSelectionContextValue | null {
    return useContext(ActionSelectionContext);
}

export function useActionGroupProperties(
    appearance: ActionGroupAppearance,
    disabled?: boolean,
): ResolvedActionGroupProperties {
    const group = useActionGroup();

    const inherited = group?.appearance;
    const variant = appearance.variant ?? inherited?.variant;
    const tone = appearance.tone ?? inherited?.tone;
    const size = appearance.size ?? inherited?.size;
    const shape = appearance.shape ?? inherited?.shape;
    return {
        ...(variant !== undefined && { variant }),
        ...(tone !== undefined && { tone }),
        ...(size !== undefined && { size }),
        ...(shape !== undefined && { shape }),
        disabled: Boolean(disabled || group?.disabled),
    };
}
