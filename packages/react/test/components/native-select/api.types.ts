import { createElement, createRef } from 'react';
import { NativeSelect, type NativeSelectProps } from '@vyrnforge/react/native-select';

const props: NativeSelectProps = { name: 'region', required: true };
const nativeSize: NativeSelectProps = { size: 4, fieldSize: 'sm', multiple: true, defaultValue: ['east', 'west'] };
const styled: NativeSelectProps = { fieldSize: 'lg', variant: 'underlined', fullWidth: true };
const ref = createRef<HTMLSelectElement>();
void createElement(NativeSelect, { ...props, ref, onChange: event => { const selected: HTMLCollectionOf<HTMLOptionElement> = event.currentTarget.selectedOptions; void selected; } });

// @ts-expect-error native size is a numeric row count, independent of visual size.
const wrongNativeSize: NativeSelectProps = { size: 'sm' };
// @ts-expect-error visual size uses the editor tokens, not a row count.
const wrongFieldSize: NativeSelectProps = { fieldSize: 4 };
// @ts-expect-error unsupported editor appearance.
const wrongVariant: NativeSelectProps = { variant: 'ghost' };
// @ts-expect-error native select has no read-only state.
const readOnly: NativeSelectProps = { readOnly: true };
// @ts-expect-error the public ref identifies a native select.
void createElement(NativeSelect, { ...props, ref: createRef<HTMLInputElement>() });

void [props, nativeSize, styled, wrongNativeSize, wrongFieldSize, wrongVariant, readOnly];
