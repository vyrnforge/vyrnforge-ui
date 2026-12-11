# OTPField

A verification-code field with one native text editor and a segmented visual presentation.

## When to use

Use OTPField for a short fixed-length numeric or alphanumeric verification code. The default presentation paints individual positions for four to eight characters without creating independent inputs. The real native editor remains visible and editable, with one accessible name, one Tab stop, native caret and selection, whole-code paste, leading zeros and one form value. Do not use multiple independent digit inputs or move focus between visual positions.

## Appearance

- The default layout uses separated code positions. Set `data-vf-otp-field-layout="split"` on the input to add a midpoint separator for even four-, six- or eight-character codes.
- Set `data-vf-otp-field-layout="continuous"` to retain a conventional text editor. A continuous editor is also used for other lengths, nonempty placeholders, unstyled presentation, narrow containers and forced colors. Use this mode for complex or bidirectional text that does not fit one monospaced character per position.
- Use the shared `data-vf-editor-size` (sm, md, lg) and `data-vf-editor-variant` (outlined, filled, underlined, unstyled) styling hooks on the input. Omission inherits the existing density and editor defaults. Slots use the existing semantic surface, border, focus, disabled and invalid colors and spacing scale. The root establishes the available inline-size container; constrain its width with normal layout CSS when needed.
- Code positions stay left-to-right for the segmented presentation, including in RTL applications; surrounding label, guidance and page direction remain independent.

The painted positions are not separate interactive or measured DOM elements. Native caret and selection communicate the editing position. There is no second synchronized code value or synthetic slot focus system.

## Interaction and validation

The length is a native maximum, not a verification rule. Choose numeric or text input mode for the expected code; this does not filter characters. Accept paste and native autofill assistance. Applications own character-pattern validation, completeness, verification, expiry, retry and submission. Derive completeness from the accepted value and expected length rather than introducing a second completion event or automatically submitting. Preserve leading zeros as text.

## Accessibility

Provide a visible or accessible label, length/format guidance and associated error text. Use native required, readonly, disabled and invalid semantics where applicable. Never log or persist a real verification code. Native form reset, keyboard editing and controlled/uncontrolled value ownership remain unchanged. Real-device autofill and manual assistive-technology evidence remain separate acceptance requirements.
