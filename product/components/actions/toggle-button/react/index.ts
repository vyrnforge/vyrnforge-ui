import { createElement, forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';
import { togglePressed } from '../../shared/behaviors/toggle.js';
import { useActionActivation } from '../../shared/react/use-action-activation.js';
import { useActionState } from '../../shared/react/use-action-state.js';

export interface ToggleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  pressed?: boolean;
  defaultPressed?: boolean;
  /** Shares the Button family size axis; does not change pressed semantics. */
  size?: 'sm' | 'md' | 'lg';
  /** Square icon-only mode; author a stable accessible name. */
  iconOnly?: boolean;
  onPressedChange?: (pressed: boolean, event: MouseEvent<HTMLButtonElement>) => void;
}

export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton(
  {
    pressed,
    defaultPressed = false,
    size,
    iconOnly = false,
    onPressedChange,
    onClick,
    type = 'button',
    disabled,
    ...nativeProps
  },
  ref,
) {
  const state = useActionState<boolean>({
    ...(pressed !== undefined && { value: pressed }),
    defaultValue: defaultPressed,
    fallback: false,
  });
  const handleClick = useActionActivation({
    ...(disabled !== undefined && { disabled }),
    ...(onClick && { onClick }),
    onActivate(event) {
      const nextPressed = state.updateValue(togglePressed);
      onPressedChange?.(nextPressed, event);
    },
  });
  return createElement('button', {
    ...nativeProps,
    ref,
    type,
    disabled,
    'aria-pressed': state.value,
    'data-vf-button': '',
    'data-vf-toggle-button': '',
    'data-vf-size': size,
    'data-vf-icon-only': iconOnly ? '' : undefined,
    onClick: handleClick,
  });
});
