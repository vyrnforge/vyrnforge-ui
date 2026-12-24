# ToggleGroup

Use ToggleGroup for a named group of related pressed commands, such as coordinated filters or alternative view modes. The group coordinates selection; every item remains a native button with `aria-pressed`.

## Exclusive selection

Use single selection when at most one command can be pressed. Pressing the selected item again clears the choice. This is a toggle group, not a radio group. Use visible labels for choices such as Day, Week and Month. Clearing a choice may restore the application's unfiltered view. Familiar alignment and view commands can use named icons.

## React attributes

`ToggleGroupRoot` always exposes `role="group"`. Name the group with
`aria-label` or `aria-labelledby`. Each `ToggleGroupItem` is a non-submit
button. The group derives `aria-pressed` from the item's unique nonempty
value. Use `defaultValue` for uncontrolled selection or `value` with
`onValueChange` for controlled selection.

The default `type="single"` takes a string and uses `""` for no selection.
With `type="multiple"`, pass a string array. The callback receives the same
shape as the value. When switching modes, convert the selection in the
application and pass the matching props together.

Passing `role` on the root or `type` and `aria-pressed` on an item is
deprecated. Existing callers remain type-compatible. These overrides have
no effect. Keep form submission on a separate button.

## Multiple selection

Use multiple selection for independent choices within one named group, such as a shared array of team filters. Toggling an item changes only that item's membership in the selected values. Use recognizable icons for compact controls and visible text when the meaning depends on a label. For independent formatting commands that only need visual grouping, compose ToggleButtons using the Button Group pattern instead.

## Icon-only choices

For familiar view commands, place an Icon inside each item, set `data-vf-icon-only` and give the item a stable accessible name. The root also needs a name that describes the group's purpose.

## Required selection

Single selection normally permits an empty value. If the consumer task requires one selected command, such as an explicit horizontal alignment, keep the group controlled and reject an empty requested value. Use SegmentedControl instead when the task is a radio-like exclusive value rather than a collection of pressed commands.

## Layout and styling

The current public ToggleGroup stylesheet supplies a horizontal inline group, token-based nominal item sizing, inherited control size and density fallback, icon-only item geometry, and pressed, disabled and focus-visible styling. Apply the existing `data-vf-control-size="sm|md|lg"` scope to the group or an ancestor (with the foundation stylesheet). The nearest scope sets the default for items, and `data-vf-size="sm|md|lg"` on an individual item overrides it. When neither is authored, density continues to determine the medium fallback. Icon-only items retain their 32px minimum square. This is a Web CSS contract consumed by all ports, not a new typed size prop. Dedicated vertical orientation and selected-color variant APIs are not supported.

## Accessibility

Use a named group and stable item values and names. Each enabled item is independently tabbable; Enter and Space activate it. Do not assume arrow-key or roving focus behavior. Keep disabled items inert and pressed state exposed. Native `disabled` removes the item from sequential keyboard focus. Use `aria-disabled="true"` when a disabled command must remain discoverable by keyboard: managed ports reject its selection request, while consuming applications must guard any independent click handler. Both use disabled styling and the focusable form retains its focus indicator. Native Web supplies static semantics and styling; coordinated selection is provided by the managed framework ports. Human assistive-technology acceptance remains separate from automated checks.

The React Studio uses the shared choice collection editor for labels, values, icons and disabled state. Add, remove or reorder choices while operating the actual pressed buttons. Changing to single selection retains only the first selected item in collection order; blank or duplicate authored values use unique item IDs and the generated source shows the resolved values. The demo limits its collection to two through six choices; the component does not impose that limit.

## Uncontrolled defaults

The default input initializes uncontrolled selection once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Vue event contract

The authored Vue root emits `update:value` with a string in single mode (empty string clears) or a string array in multiple mode. Pressed commands are not native radio values.

## Value ownership

The enhanced ports deliver a separate array for a value-change request, including Elements CustomEvent details. Mutating the received array does not modify uncontrolled committed state; controlled owners remain authoritative and may accept or reject the requested value.
