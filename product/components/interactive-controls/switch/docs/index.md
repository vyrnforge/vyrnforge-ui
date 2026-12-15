# Switch

Switch enables or disables a single boolean setting. Use Checkbox for selection or consent, ToggleButton for a persistent pressed action and SegmentedControl for mutually exclusive alternatives.

## Basic usage

Use a native checkbox with role="switch" and data-vf-switch. The native input owns checked state, activation, focus, name, value, form association, constraint validation and reset. Give it a stable accessible name using a native label or aria-label. Do not change the name when checked changes.

## Enhanced presentation

For a larger hit target or decorative content, use a span with data-vf-switch-presentation, containing the native input followed immediately by the decorative data-vf-switch-track and its data-vf-switch-thumb. Put aria-hidden="true" on the track. Keep decoration noninteractive. The native input remains the only focus target. Existing bare input markup remains supported.

Set data-vf-size to sm, md or lg on the presentation host, or on the native input (including the Angular size input). If both specify a valid size, the native input wins. Omit both to inherit the applicable scoped control size; without a scope the existing medium track and density-aware enhanced target remain. The default visual track is 44 by 24 CSS pixels at a 16px root font size; small and large use 36 by 20 and 52 by 28. The enhanced target uses shared density-aware control heights independently of the visible track when both size and scoped configuration are omitted (40/32 CSS px nominally). Explicit sm/md/lg keep 32/40/48 CSS px nominal target minimums in either density; custom track dimensions can grow the target. Bare inputs retain their separate painted-track geometry. Angular size signals may return undefined for omitted size. Bare inputs retain a minimum 24 CSS pixel height; use the enhanced host for a smaller visible track. Use data-vf-shape="rounded" or "square" for alternatives to the default pill, and data-vf-variant="outlined" for an outlined checked track. These presentation choices do not change semantics.

## Artwork

Use noninteractive state-specific elements marked data-vf-switch-checked and data-vf-switch-unchecked inside the thumb, or inside data-vf-switch-track-artwork for decoration on the unoccupied side of the track. The shared stylesheet centers state artwork in both axes of the thumb or unoccupied track slot, removes inline SVG baseline spacing, and constrains SVG dimensions to the available slot. Use simple compact artwork with a well-centered viewBox and keep the accessible name independent of the art. For short state labels, use data-vf-switch-labels on the presentation host and data-vf-switch-track-label on the checked and unchecked track content. Long state text belongs outside the track. The example uses text symbols; consuming applications may supply decorative SVG. Forced colors suppress decorative artwork and retain the visible state through thumb position and system colors.

## Forms and states

Use checked for the initial checked value, required for a native required checked setting, disabled for an unavailable setting, and a native label for pointer and keyboard access. Unchecked inputs do not contribute their value to form submission. A form reset restores the native initial state. Use aria-invalid and aria-describedby with visible application-owned validation messages when needed. Native checkbox readonly is not a functional restriction. For interactive Native Web, import connectSwitch from @vyrnforge/web/switch, call it with the native input and dispose the returned cleanup when the input is removed. Set aria-readonly=true for a read-only setting or aria-busy=true with aria-disabled=true for an application-owned loading state. The connector cancels user activation while preserving focus, the committed checked value and normal form participation; set the native disabled attribute instead when the input must be unavailable and excluded from submission. Put a decorative data-vf-switch-loading span inside the thumb if the loading indicator is needed. Without the connector, ARIA attributes alone do not block activation.

## Styling and accessibility

Use the canonical Web stylesheet through the public style entrypoint. Existing semantic, control sizing, focus and motion tokens supply the presentation. The enhanced markup follows dir, honors reduced motion and preserves system colors. Keep external labels and descriptions in ordinary native or layout composition. Enabled switches compress the decorative thumb during a press when motion is allowed; the native hit area and checked travel do not change. Reduced-motion and forced-colors modes omit the compression. No new theme provider is needed. Shared public --vf-switch-* custom properties control geometry and paint using the existing theme pipeline. Keep any loading operation and status message application-owned.

## Angular and Vue

Angular uses the native `input[vfSwitch]` directive with size, shape, variant, color, readOnly and loading inputs. For independent target geometry, state artwork or a loading indicator, author the enhanced host and decorative track/thumb markup described above. The directive connects activation protection after render; native forms and input events stay browser-owned.

Vue uses `Switch` from `@vyrnforge/vue/switch` with native attributes, checked/default checked HTML ownership or controlled `v-model`. Use label or the label slot, labelPlacement, and checkedThumb/uncheckedThumb or checkedTrack/uncheckedTrack slots for decorative artwork. trackLabels accepts short state strings. The exposed input and focus method refer to the actual checkbox. No Custom Elements high-level Switch parity is claimed.

## Related controls

Use Checkbox for independent selection or consent, ToggleButton for a persistent command state, and SegmentedControl for mutually exclusive alternatives.
