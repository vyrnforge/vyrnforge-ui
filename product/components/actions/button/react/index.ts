import { createElement, forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ActionContent } from '../../shared/react/action-content.js';
import { useActionGroup } from '../../shared/react/action-group-context.js';
import { useActionActivation } from '../../shared/react/use-action-activation.js';
import { resolveButtonProperties } from '../shared/defaults.js';
import type { ButtonProperties, ButtonTone, ButtonLegacyVariant } from '../shared/property-types.js';

export type {
  ButtonVariant,
  ButtonTone,
  ButtonSize,
  ButtonShape,
  ButtonWidth,
  ButtonElevation,
  ButtonType,
} from '../shared/property-types.js';

type ButtonOwnProps = Omit<ButtonProperties<ReactNode>, 'content' | 'disabled' | 'type'> & {
  children?: ReactNode;
};

export type ButtonProps = ButtonOwnProps & Omit<ComponentPropsWithoutRef<'button'>, keyof ButtonOwnProps>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
  const {
    variant,
    tone,
    size,
    shape,
    width,
    elevation,
    disabled,
    loading,
    iconOnly,
    type,
    children,
    leading,
    trailing,
    onClick,
    'aria-disabled': ariaDisabled,
    'aria-busy': ariaBusy,
    ...nativeProps
  } = props;
  const group = useActionGroup();
  const resolved = resolveButtonProperties(
    { variant, tone, size, shape, width, elevation, disabled, loading, iconOnly, type },
    group ?? undefined,
  );
  const handleClick = useActionActivation({
    disabled: resolved.disabled,
    ariaDisabled: ariaDisabled === true || ariaDisabled === 'true',
    ...(onClick !== undefined && { onClick }),
  });

  return createElement(
    'button',
    {
      ...nativeProps,
      ref,
      type: resolved.type,
      disabled: resolved.disabled,
      onClick: handleClick,
      'aria-disabled': ariaDisabled,
      'aria-busy': resolved.loading ? true : ariaBusy,
      'data-vf-action': '',
      'data-vf-button': '',
      'data-vf-variant': resolved.variant,
      'data-vf-tone': resolved.tone,
      'data-vf-size': resolved.size,
      'data-vf-shape': resolved.shape,
      'data-vf-width': resolved.width,
      'data-vf-elevation': resolved.elevation,
      'data-vf-legacy-variant': resolved.legacyVariant,
      'data-vf-legacy-paint': resolved.legacyPaint ? '' : undefined,
      'data-vf-loading': resolved.loading ? '' : undefined,
      'data-vf-icon-only': resolved.iconOnly ? '' : undefined,
    },
    createElement(ActionContent, {
      children,
      leading,
      trailing,
      loading: resolved.loading,
      iconOnly: resolved.iconOnly,
    }),
  );
});

/** Floating presentation of Button with an icon-only default. */
export type FabShape = 'rounded' | 'round' | 'square';
export type FabTone = ButtonTone;
export interface FabProps extends Omit<ButtonProps, 'variant' | 'iconOnly' | 'shape' | 'tone'> {
  variant?: ButtonLegacyVariant;
  shape?: FabShape;
  tone?: FabTone;
  extended?: boolean;
}

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(
  { shape = 'rounded', tone = 'accent', extended = false, type = 'button', size = 'md', ...props },
  ref,
) {
  const buttonProps = {
    ...props,
    type,
    size,
    iconOnly: !extended,
    'data-vf-fab': '',
    // Button normalizes omitted elevation to "none". FAB needs to distinguish an explicit opt-out.
    'data-vf-elevation-explicit': props.elevation !== undefined ? '' : undefined,
    'data-vf-fab-shape': shape,
    'data-vf-fab-tone': tone,
  };
  return createElement(Button, { ...buttonProps, ref });
});
