import { createElement, forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

import type { ButtonVariant, ButtonSize } from './property-types.js';
export type { ButtonVariant, ButtonSize } from './property-types.js';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Square, icon-only presentation; provide an accessible name on the button. */
  iconOnly?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size,
    loading = false,
    iconOnly = false,
    children,
    'aria-busy': ariaBusy,
    ...nativeProps
  },
  ref
) {
  return createElement(
    'button',
    {
      ...nativeProps,
      ref,
      'data-vf-button': '',
      'data-vf-variant': variant,
      'data-vf-size': size,
      'data-vf-icon-only': iconOnly ? '' : undefined,
      'data-vf-loading': loading ? '' : undefined,
      'aria-busy': loading ? true : ariaBusy
    },
    children
  );
});

/** Elevated Button presentation; placement is independent. */
export type FabShape = 'rounded' | 'round' | 'square';
export type FabTone = 'accent' | 'neutral' | 'success' | 'danger' | 'warning' | 'info';
export interface FabProps extends Omit<ButtonProps, 'variant' | 'iconOnly'> {
  variant?: 'primary' | 'secondary';
  shape?: FabShape;
  tone?: FabTone;
  extended?: boolean;
}

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(
  { shape = 'rounded', tone = 'accent', extended = false, type = 'button', size = 'md', ...props },
  ref
) {
  return createElement(Button, {
    ...props,
    ref,
    type,
    size,
    iconOnly: !extended,
    'data-vf-fab': '',
    'data-vf-fab-shape': shape,
    'data-vf-fab-tone': tone,
  } as ButtonProps & Record<string, unknown>);
});
