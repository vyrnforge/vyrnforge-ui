# ToggleButton

Use ToggleButton for a command that stays on or off, such as applying bold formatting, bookmarking an article or showing archived projects. Its stable accessible name identifies the action while `aria-pressed` communicates its current state.

## Native semantics and behavior

A ToggleButton is a native button. Enter, Space, pointer activation, focus and disabled behavior remain browser-owned. It does not represent a checkbox, a radio choice or a coordinated group. A familiar formatting command such as Bold can use a square icon-only control and immediately update the sample text.

## Icon-only toggles

Use square icon-only controls for familiar commands where space is limited, such as bookmarking, favoriting or pinning an article. Independent ToggleButtons each own a pressed state; use ToggleGroup when a single selection model coordinates the choices. Use visible text for filters and other commands whose meaning is not apparent from an icon alone. Keep the accessible name stable with `aria-label` or `aria-labelledby`; decorative artwork does not provide the name. The `iconOnly` prop in React and Vue, the corresponding Angular input and the Native Web `data-vf-icon-only` marker share Button geometry.

## Icon with text

For commands such as Wrap text, where an icon alone may not be familiar, combine it with visible text inside an ordinary ToggleButton. Do not enable icon-only geometry when a visible label is present.

## Text-only toggles

Use a visible text label when no widely recognized icon communicates the command clearly, such as Show archived. Keep the name unchanged as the project list changes.

## Sizing and styling

Omit size to follow applicable scoped control sizing, otherwise inherited comfortable/compact density (40/32 CSS px at the default font scale). Explicit `sm`, `md` or `lg` keep nominal square targets of 32, 40 or 48 CSS px in both densities. Native Web omits `data-vf-size` to inherit applicable scoped sizing or density. Angular size signals may return `undefined` for omitted size. The public stylesheet is `@vyrnforge/web/styles/toggle-button.css`. It uses the shared Button design tokens.

## Pressed and disabled states

Pressed describes the committed on/off state; disabled describes whether the command can be activated. A disabled toggle can remain pressed. Keep the same accessible name in both states, preserve native disabled behavior, and make the pressed state visible in normal and forced-colors modes. The enabled pressed appearance adds an inset boundary rather than a floating shadow; forced colors retain the system selected pair. A read-only bookmark can remain saved even when the user cannot change it.

## Controlled and uncontrolled state

Use uncontrolled state when the toggle owns its value. Use controlled state when the application coordinates the toggle with other UI, such as formatting that follows the selected cell. Native Web uses `connectToggleButton`.

In React, set `defaultPressed` for an initial uncontrolled value. For controlled state, pass `pressed` and update it in `onPressedChange`. A disabled button or a click cancelled with `preventDefault()` leaves the value unchanged. The default button type is `button`.

## Related controls and grouping

Use Button for one-shot actions, Button Group for arranging independent commands, ToggleGroup for coordinated pressed choices, SegmentedControl for an exclusive radio-like value, and Toolbar for composite command navigation.

## Accessibility and evidence

Keep the accessible name stable as `aria-pressed` changes. Preserve native keyboard activation and focus, disabled behavior, RTL, forced colors and reduced motion. Automated checks do not establish human assistive-technology acceptance.

The enabled pressed and unpressed color pairs remain component-owned even when consumers import the public Button stylesheet after ToggleButton. Native disabled paint remains shared with Button.

## Semantic event contracts

The pressed value is boolean. Vue's existing `update:pressed` carries that value; `pressedChange` also receives the original native MouseEvent, matching the native Web connector. React retains its idiomatic React event and Angular its boolean model output. Do not add a framework-specific event type to the shared pressed-state contract.
