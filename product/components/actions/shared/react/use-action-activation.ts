import { useCallback, type MouseEventHandler, type SyntheticEvent } from 'react';
import { canActivate } from '../behaviors/activation.js';

export interface UseActionActivationOptions {
  disabled?: boolean;
  ariaDisabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  onActivate?: MouseEventHandler<HTMLButtonElement>;
}

export function guardActionActivation(
  event: SyntheticEvent<HTMLButtonElement>,
  disabled?: boolean,
  ariaDisabled?: boolean,
) {
  const element = event.currentTarget;
  const allowed = canActivate({
    disabled: disabled || element.matches(':disabled'),
    ariaDisabled: ariaDisabled || element.getAttribute('aria-disabled') === 'true',
    defaultPrevented: event.defaultPrevented,
  });
  if (!allowed) event.preventDefault();
  return allowed;
}

export function useActionActivation({
  disabled,
  ariaDisabled,
  onClick,
  onActivate,
}: UseActionActivationOptions): MouseEventHandler<HTMLButtonElement> {
  return useCallback(
    (event) => {
      if (!guardActionActivation(event, disabled, ariaDisabled)) return;

      onClick?.(event);

      // The consumer may cancel the event or disable the element during onClick.
      if (guardActionActivation(event, disabled, ariaDisabled)) onActivate?.(event);
    },
    [disabled, ariaDisabled, onClick, onActivate],
  );
}
