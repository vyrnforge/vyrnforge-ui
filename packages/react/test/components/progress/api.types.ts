import { createElement, createRef } from 'react';
import { Progress, type ProgressProps } from '@vyrnforge/react/progress';
import { Progress as RootProgress } from '@vyrnforge/react';

const determinate: ProgressProps = { value: 48, max: 100, 'aria-label': 'Upload' };
const indeterminate: ProgressProps = { 'aria-label': 'Processing' };
const zero: ProgressProps = { value: 0, max: 10, 'aria-label': 'Starting' };
const ref = createRef<HTMLProgressElement>();
void createElement(Progress, { ...determinate, ref });
void createElement(RootProgress, { ...indeterminate, ref });

// @ts-expect-error native progress uses numeric values, not formatted strings.
const stringValue: ProgressProps = { value: '48%' };
// @ts-expect-error the operation maximum is numeric.
const stringMax: ProgressProps = { max: '100' };
// @ts-expect-error the native progress element owns its role.
const substitutedRole: ProgressProps = { role: 'status' };
// @ts-expect-error the public ref identifies a native progress element.
void createElement(Progress, { ...zero, ref: createRef<HTMLButtonElement>() });

void [determinate, indeterminate, zero, stringValue, stringMax, substitutedRole];
