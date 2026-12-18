import { useCallback, type MouseEvent, type MouseEventHandler } from 'react';
import { canActivate } from '../behaviors/activation.js';

export interface UseActionActivationOptions {
  disabled?: boolean;
  ariaDisabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  onActivate?: MouseEventHandler<HTMLButtonElement>;
}

function isActivationAllowed(event: MouseEvent<HTMLButtonElement>, disabled?: boolean, ariaDisabled?: boolean) {
  const element = event.currentTarget;
  return canActivate({
    disabled: disabled || element.matches(':disabled'),
    ariaDisabled: ariaDisabled || element.getAttribute('aria-disabled') === 'true',
    defaultPrevented: event.defaultPrevented,
  });
}

export function useActionActivation({
  disabled,
  ariaDisabled,
  onClick,
  onActivate,
}: UseActionActivationOptions): MouseEventHandler<HTMLButtonElement> {
  return useCallback(
    (event) => {
      if (!isActivationAllowed(event, disabled, ariaDisabled)) {
        event.preventDefault();
        return;
      }

      onClick?.(event);

      // The consumer may cancel the event or disable the element during onClick.
      if (!isActivationAllowed(event, disabled, ariaDisabled)) {
        event.preventDefault();
        return;
      }

      onActivate?.(event);
    },
    [disabled, ariaDisabled, onClick, onActivate],
  );
}
