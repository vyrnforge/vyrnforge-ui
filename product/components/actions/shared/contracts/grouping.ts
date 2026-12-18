import type {
    ActionAppearance,
} from './appearance.js';

export const actionGrouping = {
    orientation: [
        'horizontal',
        'vertical',
    ],
    spacing: [
        'none',
        'xs',
        'sm',
        'md',
        'lg',
        'xl',
    ],
} as const satisfies Readonly<
    Record<string, readonly string[]>
>;

export type ActionGroupingKey =
    keyof typeof actionGrouping;

export type ActionGroupingValue<
    K extends ActionGroupingKey,
> = (typeof actionGrouping)[K][number];

export type ActionGrouping = {
    [K in ActionGroupingKey]?:
    ActionGroupingValue<K>;
} & {
    joined?: boolean;
    wrap?: boolean;
};

export type ActionGroupAppearance = Pick<
    ActionAppearance,
    'variant' | 'tone' | 'size' | 'shape'
>;

export type ActionGroupProperties =
    ActionGrouping &
    ActionGroupAppearance & {
        disabled?: boolean;
    };