import { createElement, forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import type { TypographyRole as TextVariant } from '@vyrnforge/core/typography';

/** Native keyboard-input notation; this is not an interactive key control. */
export interface KbdProps extends ComponentPropsWithoutRef<'kbd'> {
  /** Optional shared typography role; canonical Web CSS owns presentation. */
  variant?: TextVariant;
}

export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(
  { children, variant, ...nativeProps },
  ref
) {
  return createElement('kbd', {
    ...nativeProps,
    ref,
    'data-vf-kbd': '',
    ...(variant === undefined ? {} : {
      'data-vf-text': '',
      'data-vf-text-variant': variant,
    }),
  }, children);
});
