import { createElement, forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { DisclosureRoot, DisclosureTrigger, DisclosurePanel, type DisclosureRootProps, type DisclosureTriggerProps, type DisclosurePanelProps } from '@vyrnforge/react/disclosure';
export interface SideNavProps extends ComponentPropsWithoutRef<'nav'> {
  variant?: 'subtle' | 'filled' | 'outlined' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  orientation?: 'vertical' | 'horizontal';
  collapsed?: boolean;
  layout?: 'standard' | 'bottom';
}
export type SideNavGroupProps = ComponentPropsWithoutRef<'section'>;
export type SideNavGroupLabelProps = ComponentPropsWithoutRef<'h2'>;
export type SideNavListProps = ComponentPropsWithoutRef<'ul'>;
export type SideNavItemProps = ComponentPropsWithoutRef<'li'>;
export interface SideNavLinkProps extends ComponentPropsWithoutRef<'a'> {
  current?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}
export const SideNav = forwardRef<HTMLElement,SideNavProps>(function SideNav({variant,size,orientation,collapsed,layout,...props},ref){
  return createElement('nav',{
    ...props,ref,'data-vf-side-nav':'',
    ...(variant === undefined ? {} : {'data-vf-variant':variant}),
    ...(size === undefined ? {} : {'data-vf-size':size}),
    ...(orientation === undefined ? {} : {'data-vf-orientation':orientation}),
    ...(layout === undefined ? {} : {'data-vf-layout':layout === 'bottom' ? 'bottom' : undefined}),
    ...(collapsed === undefined ? {} : {'data-vf-collapsed':collapsed ? 'true' : undefined}),
  });
});
export const SideNavGroup = forwardRef<HTMLElement,SideNavGroupProps>(function SideNavGroup(props,ref){return createElement('section',{...props,ref,'data-vf-side-nav-group':''});});
export const SideNavGroupLabel = forwardRef<HTMLHeadingElement,SideNavGroupLabelProps>(function SideNavGroupLabel(props,ref){return createElement('h2',{...props,ref,'data-vf-side-nav-group-label':''});});
export const SideNavList = forwardRef<HTMLUListElement,SideNavListProps>(function SideNavList(props,ref){return createElement('ul',{...props,ref,'data-vf-side-nav-list':''});});
export const SideNavItem = forwardRef<HTMLLIElement,SideNavItemProps>(function SideNavItem(props,ref){return createElement('li',{...props,ref,'data-vf-side-nav-item':''});});
export const SideNavLink = forwardRef<HTMLAnchorElement,SideNavLinkProps>(function SideNavLink({current=false,leading,trailing,children,...props},ref){
  const decorated = leading != null || trailing != null;
  return createElement('a',{...props,ref,'data-vf-side-nav-link':'','data-vf-current':current?'true':undefined,'aria-current':current?'page':props['aria-current']},
    leading != null ? createElement('span',{'data-vf-side-nav-leading':'','aria-hidden':true},leading) : null,
    decorated ? createElement('span',{'data-vf-side-nav-label':''},children) : children,
    trailing != null ? createElement('span',{'data-vf-side-nav-trailing':''},trailing) : null);
});

export type SideNavBranchProps = DisclosureRootProps;
export type SideNavBranchTriggerProps = DisclosureTriggerProps;
export type SideNavBranchContentProps = DisclosurePanelProps;
export const SideNavBranch = forwardRef<HTMLDivElement, SideNavBranchProps>(function SideNavBranch(props, ref) {
  const partProps = { ...props, ref, 'data-vf-side-nav-branch': '' };
  return createElement(DisclosureRoot, partProps);
});
export const SideNavBranchTrigger = forwardRef<HTMLButtonElement, SideNavBranchTriggerProps>(function SideNavBranchTrigger(props, ref) {
  const partProps = { ...props, ref, 'data-vf-side-nav-branch-trigger': '' };
  return createElement(DisclosureTrigger, partProps);
});
export const SideNavBranchContent = forwardRef<HTMLDivElement, SideNavBranchContentProps>(function SideNavBranchContent(props, ref) {
  const partProps = { ...props, ref, 'data-vf-side-nav-branch-content': '' };
  return createElement(DisclosurePanel, partProps);
});
