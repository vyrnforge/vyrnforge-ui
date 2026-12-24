/**
 * Canonical appearance definition for the Action Family.
 *
 * Shared by component adapters, runtime validation,
 * documentation and Developer Studio.
 */
export const actionAppearance = {
    variant: ['solid', 'soft', 'outline', 'ghost', 'text'],
    tone: ['accent', 'neutral', 'success', 'warning', 'danger', 'info'],
    size: ['xs', 'sm', 'md', 'lg', 'xl'],
    shape: ['square', 'rounded', 'pill'],
    width: ['auto', 'full'],
    elevation: ['none', 'low', 'medium', 'high'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

/**
 * Available appearance properties.
 */
export type ActionAppearanceKey = keyof typeof actionAppearance;

/**
 * Allowed values for an appearance property.
 */
export type ActionAppearanceValue<K extends ActionAppearanceKey> =
    (typeof actionAppearance)[K][number];

/**
 * Shared appearance contract.
 */
export type ActionAppearance = {
    [K in ActionAppearanceKey]?: ActionAppearanceValue<K>;
};
