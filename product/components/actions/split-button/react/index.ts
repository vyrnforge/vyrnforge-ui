import {
  createElement,
  forwardRef,
  type ComponentPropsWithRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
  type MenuContentProps,
  type MenuItemProps,
  type MenuTriggerProps,
} from '@vyrnforge/react/menu';
import { guardActionActivation, useActionActivation } from '../../shared/react/use-action-activation.js';

export interface SplitButtonRootProps extends ComponentPropsWithoutRef<'div'> {
  children?: ReactNode;
}
export const SplitButtonRoot = forwardRef<HTMLDivElement, SplitButtonRootProps>(function SplitButtonRoot(
  { children, ...props },
  ref,
) {
  return createElement(
    MenuRoot,
    null,
    createElement('div', { ...props, ref, 'data-vf-split-button-root': '' }, children),
  );
});
export type SplitButtonActionProps = ComponentPropsWithoutRef<'button'>;
export const SplitButtonAction = forwardRef<HTMLButtonElement, SplitButtonActionProps>(function SplitButtonAction(
  { onClick, type = 'button', ...props },
  ref,
) {
  const handleClick = useActionActivation(onClick ? { onClick } : {});
  return createElement('button', { ...props, ref, type, onClick: handleClick, 'data-vf-split-button-action': '' });
});
export type SplitButtonTriggerProps = MenuTriggerProps & { 'data-vf-split-button-trigger'?: string };
type SplitButtonTriggerRenderProps = ComponentPropsWithRef<typeof MenuTrigger> & {
  'data-vf-split-button-trigger': string;
};
export const SplitButtonTrigger = forwardRef<HTMLButtonElement, SplitButtonTriggerProps>(
  function SplitButtonTrigger({ onClick, onKeyDown, ...props }, ref) {
    const handleClick = useActionActivation(onClick ? { onClick } : {});
    const triggerProps: SplitButtonTriggerRenderProps = {
      ...props,
      ref,
      onClick: handleClick,
      onKeyDown(event) {
        // Menu owns opening and focus. Only guard its activation keys.
        const activates = !event.nativeEvent.isComposing && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key);
        if (activates && !guardActionActivation(event)) return;
        onKeyDown?.(event);
        if (activates) guardActionActivation(event);
      },
      'data-vf-split-button-trigger': '',
    };
    return createElement(MenuTrigger, triggerProps);
  },
);
export type SplitButtonContentProps = MenuContentProps;
export const SplitButtonContent = MenuContent;
export type SplitButtonItemProps = MenuItemProps;
export const SplitButtonItem = MenuItem;
