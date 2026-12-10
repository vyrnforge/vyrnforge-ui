# PasswordField

A native password editor with an independent visibility action.

## When to use

Use the field when a user needs to inspect a typed password. The component manages visibility, not authentication, validation or credential storage.

## Accessibility

Name the input and the show/hide action. Use the appropriate autocomplete attribute; never expose or record credentials in preview logs.

## Uncontrolled defaults

The default input initializes uncontrolled visibility once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Event payload

Visibility changes request a boolean; the controlled owner remains authoritative. Vue exposes the typed `update:visible` event; React and Angular preserve their existing typed callback and output. Elements uses its documented authored DOM contract.
