# Switch

Switch enables or disables a single boolean setting. Use Checkbox for selection or consent, ToggleButton for a persistent pressed action and SegmentedControl for mutually exclusive alternatives.

## Basic usage

Use a native checkbox with role="switch" and data-vf-switch. The native input owns checked state, activation, focus, name, value, form association, constraint validation and reset. Give it a stable accessible name using a native label or aria-label. Do not change the name when checked changes.

## Enhanced presentation

For a larger hit target or decorative content, use a span with data-vf-switch-presentation, containing the native input followed immediately by the decorative data-vf-switch-track and its data-vf-switch-thumb. Put aria-hidden="true" on the track. Keep decoration noninteractive. The native input remains the only focus target. Existing bare input markup remains supported.

Set data-vf-size to sm, md or lg on the presentation host. The default visual track is 44 by 24 CSS pixels at a 16px root font size; small and large use 36 by 20 and 52 by 28. The target uses shared control heights independently of the visible track. Use data-vf-shape="rounded" or "square" for alternatives to the default pill, and data-vf-variant="outlined" for an outlined checked track. These presentation choices do not change semantics.

## Artwork

Use noninteractive state-specific elements marked data-vf-switch-checked and data-vf-switch-unchecked inside the thumb, or inside data-vf-switch-track-artwork for decoration on the unoccupied side of the track. Use simple compact artwork and keep the accessible name independent of the art. Long state text belongs outside the track until appropriate theme geometry is available. The example uses text symbols; consuming applications may supply decorative SVG. Forced colors suppress decorative artwork and retain the visible state through thumb position and system colors.

## Forms and states

Use checked for the initial checked value, required for a native required checked setting, disabled for an unavailable setting, and a native label for pointer and keyboard access. Unchecked inputs do not contribute their value to form submission. A form reset restores the native initial state. Use aria-invalid and aria-describedby with visible application-owned validation messages when needed. Native checkbox readonly is not a functional restriction; do not use it as a substitute for disabled. Loading and read-only behavior are not implemented by this native CSS-only slice.

## Styling and accessibility

Use the canonical Web stylesheet through the public style entrypoint. Existing semantic, control sizing, focus and motion tokens supply the presentation. The enhanced markup follows dir, honors reduced motion and preserves system colors. Keep external labels and descriptions in ordinary native or layout composition. No new theme provider or JavaScript runtime is needed for this native presentation.
