# OTPField

Enter a short verification code with a single native text editor and a row of decorative code positions.

## Appearance and composition

The enhanced presentation supports four to eight ASCII characters. Rounded slots, filled and active positions, selected ranges and shared semantic focus/invalid/disabled colors distinguish entry states. Selected ranges use the accent-subtle surface with the existing neutral focus boundary; the active caret position retains its own surface treatment. The editor itself renders the real characters and owns the native caret, selection, paste, autofill assistance, leading zeros, keyboard interaction and one form value. Decorative slots are aria-hidden, noninteractive and contain no copied code text.

React and Vue supply the presentation wrapper. For Angular and Custom Elements, wrap the existing native OTP input in a span with `data-vf-otp-field-presentation`; the adapter supplies the decorative slots after mounting. Existing bare inputs remain a continuous editor. The wrapper is not another input or focus target.

Native Web without an enhanced adapter can use the same authored decorative structure for a fixed short code: a root with `data-vf-otp-field-root`, a span with `data-vf-otp-field-presentation` and `data-vf-otp-field-enhanced`, one native input with `data-vf-input`, `data-vf-otp-field-input`, maxlength and autocomplete, and a sibling span with `data-vf-otp-field-slots` and `aria-hidden="true"`. Author one empty span with `data-vf-otp-field-slot` for each code position; mark the first and last slot of each group with `data-vf-group-start` and `data-vf-group-end`. Static Web markup uses native selection and whole-editor focus, not automatic filled/active projection. Use the Elements enhancement when dynamic slot states are required.

### Enhanced input hooks

- `data-vf-otp-field-layout`: omit for separate slots; `connected` joins all positions, `split` groups even-length codes into halves, `grouped` accepts custom group lengths, and `continuous` uses the native editor.
- `data-vf-otp-field-groups`: comma-separated positive integers that sum to the code length; for example, `2,2,2` for six characters. Invalid groups fall back to halves when even, otherwise separate positions.
- `data-vf-otp-field-marker="dash"`: show a decorative empty-position marker on managed slots.
- Shared `data-vf-editor-size` (sm, md, lg) and `data-vf-editor-variant` (outlined, filled, underlined, unstyled) remain the sizing and appearance vocabulary. Slot borders, radius, spacing, font and state colors reuse existing theme roles; decorate the slot hooks with CSS for application-specific visuals.

Code positions remain left-to-right within an RTL page. The enhanced view falls back to a continuous native editor for narrow containers, forced colors, unsupported lengths, nonempty native placeholders, complex text, or unstyled appearance. Use the continuous editor for complex/bidirectional code formats. Do not override the native input geometry independently of the slot layer.

## Behavior and security

The length is native maxlength, not an authentication rule. Numeric and alphanumeric input modes are keyboard hints, not filters. Preserve native required, readonly, disabled, pattern, form reset and controlled/uncontrolled behavior. Applications own verification, expiry, retry, and submission. Derive completeness from the accepted value and expected length; do not automatically submit or log verification codes. Masking and a separate completion callback are not part of this presentation revision.

## Accessibility and migration

Use one labelled input with associated length/format guidance and error text. The decorative positions are not independently focusable. Focus and selection remain native. React refs continue to resolve the actual HTMLInputElement; Vue/React DOM selectors that assumed the returned component had no wrapper must target the input explicitly. Angular and Elements opt into the enhanced presentation with the wrapper. Manual assistive-technology and real-device autofill evidence remain separate acceptance gates.
