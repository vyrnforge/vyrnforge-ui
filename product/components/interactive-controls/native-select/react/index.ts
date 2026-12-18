import { createElement, forwardRef } from 'react';
import type { ReactNode, SelectHTMLAttributes } from 'react';

export interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Visual size, independent of the native HTML size attribute. */
  fieldSize?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  variant?: 'outlined' | 'filled' | 'underlined' | 'plain';
  /** Decorative artwork inside a single-value picker. */
  leading?: ReactNode;
  indicator?: ReactNode;
}

export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  { fieldSize, fullWidth, variant, leading, indicator, ...props },
  ref,
) {
  const single = !props.multiple && (props.size ?? 1) <= 1;
  const select = createElement('select', {
    ...props,
    ref,
    'data-vf-native-select': '',
    'data-vf-editor-size': fieldSize,
    'data-vf-editor-full-width': fullWidth ? '' : undefined,
    'data-vf-editor-variant': variant,
  });
  if (!single || (leading == null && indicator == null)) return select;

  return createElement('span', {
    'data-vf-native-select-frame': '',
    'data-vf-editor-full-width': fullWidth ? '' : undefined,
    dir: props.dir,
    hidden: props.hidden,
  },
    leading != null && createElement('span', { 'aria-hidden': true, 'data-vf-native-select-leading': '' }, leading),
    select,
    indicator != null && createElement('span', { 'aria-hidden': true, 'data-vf-native-select-indicator': '' }, indicator),
  );
});
