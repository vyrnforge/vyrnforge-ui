# React OTPField

## React setup

Import `OTPFieldRoot, OTPFieldInput` from `@vyrnforge/react/otp-field` and load `@vyrnforge/web/styles/otp-field.css`.

Set `length` to a positive integer. Use `defaultValue` or `value` and `onValueChange`; the input defaults to numeric input mode and one-time-code autocomplete. Use `inputMode="text"` for an alphanumeric code. Keep one `OTPFieldInput` inside the root.

The shared segmented appearance is the default for short codes. The optional `data-vf-otp-field-layout="split"` or `data-vf-otp-field-layout="continuous"` attributes and the shared editor size/variant attributes belong on the input. Author an associated label and helper/error text; use the ordinary native input attributes for name, required, readonly and constraints. Derive completeness from the controlled value or in the existing value-change callback, without logging the code or submitting it automatically.
