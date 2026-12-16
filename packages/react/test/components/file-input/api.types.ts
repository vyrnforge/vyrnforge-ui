import { createElement, createRef } from 'react';
import { FileInput, type FileInputProps } from '@vyrnforge/react/file-input';

const props: FileInputProps = { accept: 'image/*', multiple: true, name: 'files' };
const ref = createRef<HTMLInputElement>();
void createElement(FileInput, { ...props, ref, onChange: event => { const files: FileList | null = event.currentTarget.files; void files; } });

// @ts-expect-error the adapter fixes the native input type.
const wrongType: FileInputProps = { type: 'text' };
// @ts-expect-error accept is the native attribute string, not a custom filter array.
const wrongAccept: FileInputProps = { accept: ['image/png'] };
// @ts-expect-error multiple is a native boolean attribute.
const wrongMultiple: FileInputProps = { multiple: 'yes' };
// @ts-expect-error the public ref identifies the native file input.
void createElement(FileInput, { ...props, ref: createRef<HTMLSelectElement>() });

void [props, wrongType, wrongAccept, wrongMultiple];

// Diagnostic only: deliberately invalid positive type assertion; never merge.
type V2RequireTrue<T extends true> = T;
export type V2DeliberateInvalidWitness = V2RequireTrue<false>;
