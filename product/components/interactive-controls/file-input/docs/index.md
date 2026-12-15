# FileInput

A native file input using shared Web styling.

## When to use

Use FileInput for native local file selection. The browser controls the chooser and file value; uploads and validation are application responsibilities.

## Accessibility

Name the input, preserve native keyboard, disabled and form behavior. The operating-system file chooser and native selector button are not separate DOM parts.

The native control is constrained to its containing width, and the selector button uses the shared spacing scale. Provide a separate accessible list if long file names need to be shown in full; native filename rendering remains browser-owned.
