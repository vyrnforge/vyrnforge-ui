# React OTPField

Import `OTPFieldRoot, OTPFieldInput` from `@vyrnforge/react/otp-field` and load `@vyrnforge/web/styles/otp-field.css`.

Set a positive integer `length`. Use `defaultValue` or `value` and `onValueChange`. The input defaults to numeric input mode and one-time-code autocomplete; use `inputMode="text"` for alphanumeric codes. Keep one input inside the root.

For the enhanced presentation, use the existing editor size/variant attributes and optional `data-vf-otp-field-layout`, `data-vf-otp-field-groups` and `data-vf-otp-field-marker` input attributes. The adapter renders a decorative presentation wrapper. A forwarded ref still points to the native HTMLInputElement; selectors must target the input rather than assuming it is a direct child of the root.

Use a visible label and associated guidance/error text; author native form attributes on OTPFieldInput. Derive completeness from accepted value and length without logging real codes or automatically submitting.
