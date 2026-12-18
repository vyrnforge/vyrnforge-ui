# Select

## When to use

Select owns single-value non-editable selection from a floating listbox. NativeSelect is the default when native presentation is sufficient; Combobox owns editable filtering and MultiSelect owns multiple values. The selection key is a stable nonempty string; empty string denotes no selection. Committed value is distinct from focus and popup state. Controlled requests never override the consumer's committed value.

In React, use `labelPlacement="inline"` for a compact property row. The label wraps above the picker when space is limited.

## Interaction and accessibility

Use a button trigger, named listbox, eligible options, and native Popover/CSS Anchor Positioning. Retain native top-layer placement, collision fallback and scoped CSS inheritance. Navigation and typeahead reuse existing Core capabilities. Escape and outside dismissal do not change value; activation requests selection and closure, Tab continues traversal. Activating the already committed key requests closure without a duplicate value-change intent. A controlled owner can reject either request independently. Focus and selected indication are distinct. Enabled selected options use a flat accent inset boundary; rich option bodies separate label and description using the shared spacing and secondary text roles. Group boundaries use logical spacing and a divider. Forced colors keep system selection and focus. Options may have noninteractive artwork and descriptions, with semantic labels and text for matching. Group labels name role=group. No nested interactive controls.

## Forms and state

Optional clear is independent of the trigger; required, disabled and read-only omit it. Disabled controls do not submit; read-only preserves submission. A native form-control part mirrors committed option keys and owns reset, validation and submission. No new form or overlay runtime. Shared editor/collection tokens and CSS govern sizes, variants, spacing and state. Omitted visual size follows applicable scoped control sizing or the existing density fallback. The composed control owns its editor geometry; the native popup in authored DOM resolves its own option recipe, with explicit popup size winning over the inherited selection. Native picker and form semantics remain independent. The React convenience API composes existing parts and derives the native options; other port APIs remain evidence-scoped. See React guide for implementation mapping. Candidate evidence is pending.

## Language and typeahead

Enhanced ports match authored option text using the nearest native `lang` declaration on the popup content or its ancestors. Missing, empty, or malformed language uses locale-neutral Unicode casing. Typing moves focus without committing selection. Language and direction remain independent.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.

## Uncontrolled defaults

The default open input initializes uncontrolled open state once. Later consumer changes to the default input do not replace that state; use controlled open ownership for external updates.

## Vue event contract

The authored Vue root delivers `update:value` with a string selection key (empty string for no selection), and `update:open` with a boolean visibility request. These are separate state axes.

## Read-only authored Select

Use `readOnly` on React, Angular and Vue roots, or `readonly` on the Elements host. Read-only blocks user selection and popup opening, keeps the trigger focusable with `aria-disabled` and shared read-only styling, and leaves the optional native select enabled for submission and validation. Disabled state takes precedence and excludes the native control from submission. Setting read-only closes an uncontrolled popup without generating an interaction request; unlocking does not reopen it. Controlled value and open inputs remain owned by the consumer. Native Web uses native select where appropriate; HTML select has no native read-only mode.
