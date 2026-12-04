import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavItem, SideNavLink, SideNavList } from '@vyrnforge/vue/side-nav'; void SideNav; void SideNavGroup; void SideNavGroupLabel; void SideNavList; void SideNavItem; void SideNavLink;

const valid1: InstanceType<typeof SideNav>['$props'] = { variant: 'outlined', size: 'lg', orientation: 'vertical', collapsed: true };
// @ts-expect-error unsupported orientation.
const invalid1: InstanceType<typeof SideNav>['$props'] = { orientation: 'diagonal' };
void [valid1, invalid1];

const valid2: InstanceType<typeof SideNavLink>['$props'] = { current: true };
// @ts-expect-error current is boolean.
const invalid2: InstanceType<typeof SideNavLink>['$props'] = { current: 'page' };
void [valid2, invalid2];
