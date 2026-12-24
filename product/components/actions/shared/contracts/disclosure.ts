/**
 * State contract for actions that control the visibility
 * of associated content.
 *
 * Supports controlled and uncontrolled state.
 */
export interface ActionDisclosure {
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
}