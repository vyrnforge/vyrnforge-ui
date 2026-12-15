# MultiSelect

A popup collection for selecting multiple values.

## When to use

Use MultiSelect to choose an array of values without permanently occupying the full list area. The trigger and option surface are separate parts; the provider does not create an outer DOM box.

## Accessibility

Name the trigger and listbox. Keep native popup positioning and keyboard focus behavior. The optional form control projects selected values into native form submission.

## Language and typeahead

Enhanced ports match authored option text using the nearest native `lang` declaration on the popup content or its ancestors. Missing, empty, or malformed language uses locale-neutral Unicode casing. Typing moves focus without committing selection. The selection-summary `locale` controls list formatting only; it does not override the language of popup option text.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.

## Vue event contract

The authored Vue root delivers `update:value` with a string array of selected identities. It does not emit a scalar or expose internal popup focus as selection state.

## Value ownership

The managed framework ports deliver a separate array for a value-change request. Mutating the received array does not modify uncontrolled committed state; controlled owners remain authoritative and may accept or reject the requested value.

## Selection identity and ordering

Author stable, unique, nonempty string keys; labels and DOM positions are not semantic identities. Managed React, Angular and Vue selection arrays represent ordered membership: repeated keys and the empty sentinel are discarded, first occurrence order is retained, new selections append, and removing a key preserves the order of other keys. A key absent from the currently rendered collection remains committed; filtering, loading and reordering options do not implicitly clear selection or emit requests. The owner decides whether a permanently removed item should also be removed from selection, using controlled values when reconciliation is required. The Elements port owns authored DOM membership rather than an independent array; its selected options follow authored collection order. Native form data and authored summaries, where applicable, follow their native or documented presentation order. Do not interpret any of these orders as a business ranking.

## Presentation

The shared selected option boundary distinguishes committed membership from keyboard focus. Inline collections retain their preferred width when space allows and may fit narrower containing blocks; native popup placement remains unchanged.
