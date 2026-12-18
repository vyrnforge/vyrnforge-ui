/**
 * State contract for toggleable actions.
 *
 * Supports controlled and uncontrolled state.
 */
export interface ActionToggle {
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
}