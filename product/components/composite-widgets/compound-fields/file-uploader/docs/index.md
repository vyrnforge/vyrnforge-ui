# FileUploader

File acquisition by native input or dropzone, with an optional list of selected files.

## When to use

Use the uploader for acquiring local files, not transferring them. The application owns upload transport, validation, authorization, progress and recovery.

## Accessibility

Name the file input, keep a keyboard-operable dropzone and preserve native disabled and form reset behavior. Never treat the accept hint as validation.

## Event payload

File changes report an array of native File objects, not paths, strings or an upload result. Vue exposes the typed `files-change` event; React and Angular preserve their existing typed callback and output. Elements uses its documented authored DOM contract.
