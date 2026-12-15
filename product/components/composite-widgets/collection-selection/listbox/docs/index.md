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

## Loading, empty state and focus recovery

A Listbox represents available choices, including choices that may all be disabled. For a temporary loading interval in which owned options do not exist yet, author `aria-busy="true"` on the root and remove it when options arrive. Use separate status content for a genuinely empty collection instead of mounting a permanently empty Listbox, inventing an option, or claiming perpetual loading. The collection owner knows when loading ends or the result is empty; the widget does not infer that from a child count. See [WAI-ARIA required owned elements](https://www.w3.org/TR/wai-aria-1.2/#mustContain).

While every option is unavailable, enhanced ports keep the root as the focus entry. When an eligible option becomes available and the root itself owns focus, focus transfers to the resolved entry (prefer a selected eligible option, otherwise the first eligible option) without changing selection. A change while focus is outside the collection must not steal focus. The application remains responsible for focus placement when it replaces an entire Listbox with persistent empty-state content.

## Selection identity and ordering

Author stable, unique, nonempty string keys; labels and DOM positions are not semantic identities. Managed React, Angular and Vue selection arrays represent ordered membership: repeated keys and the empty sentinel are discarded, first occurrence order is retained, new selections append, and removing a key preserves the order of other keys. A key absent from the currently rendered collection remains committed; filtering, loading and reordering options do not implicitly clear selection or emit requests. The owner decides whether a permanently removed item should also be removed from selection, using controlled values when reconciliation is required. The Elements port owns authored DOM membership rather than an independent array; its selected options follow authored collection order. Native form data and authored summaries, where applicable, follow their native or documented presentation order. Do not interpret any of these orders as a business ranking.

## Presentation

Enabled selected options have an inset accent boundary in normal colors, independent of the neutral keyboard focus outline. Inline collections remain flat and retain their existing spacing; forced colors use the system selection pair.
