import { createElement, forwardRef, type ComponentPropsWithoutRef } from 'react';
export type PaginationRootProps = ComponentPropsWithoutRef<'nav'>;
export const PaginationRoot = forwardRef<HTMLElement, PaginationRootProps>(function PaginationRoot(props, ref) {
  return createElement('nav', { ...props, ref, 'data-vf-pagination-root': '' });
});
export interface PaginationItemProps extends ComponentPropsWithoutRef<'a'> {
  current?: boolean;
}
export const PaginationItem = forwardRef<HTMLAnchorElement, PaginationItemProps>(function PaginationItem(
  { current, ...props },
  ref,
) {
  return createElement('a', {
    ...props,
    ref,
    'aria-current': current ? 'page' : props['aria-current'],
    'data-vf-pagination-item': '',
  });
});
export const PaginationPrevious = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(
  function PaginationPrevious(props, ref) {
    return createElement('a', { ...props, ref, 'data-vf-pagination-previous': '' });
  },
);
export const PaginationNext = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(
  function PaginationNext(props, ref) {
    return createElement('a', { ...props, ref, 'data-vf-pagination-next': '' });
  },
);
