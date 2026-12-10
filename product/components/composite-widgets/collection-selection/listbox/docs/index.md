# Listbox

An in-place selectable collection with keyboard navigation.

## When to use

Use a listbox when options remain visible in the layout. Single mode selects one value; activating the committed option again preserves it without a duplicate value-change request. A controlled owner may reject a different requested key, so repeating that request remains meaningful. Multiple mode toggles membership in the selection.

## Accessibility

Provide an accessible group name and meaningful option labels. Arrow keys, Home and End move focus, typing matches options, and Enter or Space selects. Disabled options are skipped.

## Language and typeahead

Enhanced ports use the closest authored `lang` on the Listbox root or its ancestors for locale-aware normalized prefix matching. Without a usable language declaration (including an empty or malformed tag), matching uses locale-neutral Unicode lowercasing, not the browser's ambient locale. Set `lang` for the authored option language; direction remains independent. `textValue` supplies matching text independently of semantic option values. Typing moves focus without committing selection.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.

## Uncontrolled defaults

The default selection initializes uncontrolled committed state once. Later consumer changes to the default input do not replace that selection; use controlled value ownership for external updates. The managed framework ports snapshot array defaults at initialization. The array delivered to a multiple-selection listener is a separate request value, not the library's internal uncontrolled state.
