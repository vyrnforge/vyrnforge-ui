import type {
    ActionInteraction,
} from '../contracts/interaction.js';

export interface ActionActivationContext
    extends Pick<ActionInteraction, 'disabled'> {
    readonly ariaDisabled?: boolean;
    readonly defaultPrevented?: boolean;
}

export function canActivate(
    context: ActionActivationContext,
): boolean {
    return !(
        context.disabled ||
        context.ariaDisabled ||
        context.defaultPrevented
    );
}