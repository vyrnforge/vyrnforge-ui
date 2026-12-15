# FileUploader

File acquisition by native input or dropzone, with an optional list of selected files.

## When to use

Use the uploader for acquiring local files, not transferring them. The application owns upload transport, validation, authorization, progress and recovery.

## Accessibility

Name the file input, keep a keyboard-operable dropzone and preserve native disabled and form reset behavior. Never treat the accept hint as validation.

## File ownership

The native file input remains the acquisition and form authority. Managed framework ports report a separate array of the acquired File objects. Mutating the delivered array cannot change the component's committed file membership or the native input. This does not clone the File objects or introduce an upload store.

## Event payload

File changes report an array of native File objects, not paths, strings or an upload result. Vue exposes the typed `files-change` event; React and Angular preserve their existing typed callback and output. Elements uses its documented authored DOM contract.

## Presentation

The dropzone has a required-contrast dashed boundary and distinct hover, pressed, disabled and keyboard-focus presentation. Selected file names wrap in the existing semantic list; the list does not imply transfer status or introduce removal actions. Upload workflow and progress remain application-owned.
