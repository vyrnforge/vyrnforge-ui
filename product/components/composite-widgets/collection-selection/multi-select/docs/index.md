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
