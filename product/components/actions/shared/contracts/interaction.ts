/**
 * Native action button types.
 */
export const actionTypes = [
    'button',
    'submit',
    'reset',
] as const;

export type ActionType = typeof actionTypes[number];

/**
 * Common interaction properties for the Action Family.
 */
export interface ActionInteraction {
    disabled?: boolean;
    loading?: boolean;
}

/**
 * Interaction contract for native button-based actions.
 */
export interface ActionButtonInteraction
    extends ActionInteraction {
    type?: ActionType;
}