# Combobox

Choose from editable suggestions when a native select or non-editable Select is insufficient. Autocomplete is an options-based convenience API of Combobox, not a separate component or selection runtime. React is the first enhanced convenience surface; the existing authored parts remain available on their established ports.

## Interaction

Editable query, committed selection, active suggestion and popup visibility are separate. Keep native input focus, native caret editing and IME composition; Arrow Up/Down navigate enabled suggestions, Enter accepts the active suggestion, Escape dismisses, and Tab continues normal traversal. Single selection closes by default; multiple selection preserves the open list and clears the query after acceptance. Explicit custom text is opt-in, never an automatic blur commitment. Disabled and read-only controls do not accept edits or selection requests.

Options use unique nonempty keys independent of labels. Rich option content must not introduce nested interactive elements. Use a named listbox with stable relationships. Multiple selections require independent committed and highlighted presentation and accessible tag removal. The existing active and committed hooks now distinguish navigation (neutral outline) from accepted membership (accent inset boundary) in the enhanced React presentation. Default descriptions use secondary typography with a small logical gap; authored renderOption content retains its own structure. Forced colors retain the system selection and focus pair. Supply localized status and action names. Native Popover and CSS Anchor Positioning own top-layer positioning.

During active input-method composition, the framework-controlled editor preserves the native draft even if the query owner rejects or transforms an edit. Filtering follows the owner-committed query. Composition end reconciles the input to that query without replaying the last identical input request; selection remains independent. Native Elements retains its browser-owned editor behavior.

## Boundaries

Application search requests, cancellation, caching and request races remain consumer-owned. The library receives options and loading/error state. Use shared field, editor, collection and surface tokens. No new overlay runtime or package owner. Support and conformance remain evidence-qualified.

## Vue event contract

The authored Vue root delivers separate `update:value` and `update:query` events with string payloads. Committed option identity and editable query must not be conflated. This does not add the React convenience API to Vue.
