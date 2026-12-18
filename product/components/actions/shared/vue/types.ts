import type {
    ButtonHTMLAttributes,
    HTMLAttributes,
    VNodeChild,
} from 'vue';

import type {
    ActionAppearance,
    ActionContent,
    ActionButtonInteraction,
    ActionGroupProperties,
} from '../contracts/index.js';

export type VueActionContent =
    Pick<ActionContent<VNodeChild>, 'iconOnly'>;

export interface VueActionSlots {
    default?: () => VNodeChild;
    leading?: () => VNodeChild;
    trailing?: () => VNodeChild;
}

export type VueActionProps =
    ActionAppearance &
    VueActionContent &
    ActionButtonInteraction &
    Omit<
        ButtonHTMLAttributes,
        | keyof ActionAppearance
        | keyof VueActionContent
        | keyof ActionButtonInteraction
    >;

export type VueActionGroupProps =
    ActionGroupProperties &
    Omit<
        HTMLAttributes,
        keyof ActionGroupProperties
    >;

export interface VueActionGroupSlots {
    default?: () => VNodeChild;
}