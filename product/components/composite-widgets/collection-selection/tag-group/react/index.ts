import { createElement, forwardRef, useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { attachRemovalFocus } from './removal-focus.js';
const removeSelector = 'button[data-vf-tag-group-remove],button[data-vf-chip-remove]';

export type TagGroupRootProps = ComponentPropsWithoutRef<'div'>;
export const TagGroupRoot = forwardRef<HTMLDivElement, TagGroupRootProps>(function TagGroupRoot(props, forwardedRef) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof MutationObserver === 'undefined') return;
    return attachRemovalFocus(root, removeSelector);
  }, []);
  return createElement('div', {
    ...props,
    ref(node: HTMLDivElement | null) {
      rootRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    role: props.role ?? 'list',
    tabIndex: props.tabIndex ?? -1,
    'data-vf-tag-group-root': '',
  });
});
export interface TagGroupItemProps extends ComponentPropsWithoutRef<'div'> {
  children?: ReactNode;
}
export const TagGroupItem = forwardRef<HTMLDivElement, TagGroupItemProps>(function TagGroupItem(props, ref) {
  return createElement('div', { ...props, ref, role: props.role ?? 'listitem', 'data-vf-tag-group-item': '' });
});
export interface TagGroupRemoveProps extends ComponentPropsWithoutRef<'button'> {
  label?: string;
}
export const TagGroupRemove = forwardRef<HTMLButtonElement, TagGroupRemoveProps>(function TagGroupRemove(
  { label, ...props },
  ref,
) {
  return createElement('button', {
    ...props,
    ref,
    type: props.type ?? 'button',
    'aria-label': props['aria-label'] ?? label,
    'data-vf-tag-group-remove': '',
  });
});
