import { createElement, forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';

export interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Visual size, independent of the native HTML size attribute. */
  fieldSize?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  variant?: 'outlined' | 'filled' | 'underlined';
}

export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  { fieldSize, fullWidth, variant, ...props },
  ref,
) {
  return createElement('select', {
    ...props,
    ref,
    'data-vf-native-select': '',
    'data-vf-editor-size': fieldSize,
    'data-vf-editor-full-width': fullWidth ? '' : undefined,
    'data-vf-editor-variant': variant,
  });
});
