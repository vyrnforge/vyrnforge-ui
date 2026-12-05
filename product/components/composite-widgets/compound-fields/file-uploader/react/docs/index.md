# React FileUploader

## React setup

Import `FileUploaderRoot, FileUploaderInput, FileUploaderDropzone, FileUploaderList` from `@vyrnforge/react/file-uploader` and load `@vyrnforge/web/styles/file-uploader.css`.

Use `onFilesChange` to receive files; pass `multiple`, `accept` and `disabled` to the native input. Do not send selected files without an application-owned action.
