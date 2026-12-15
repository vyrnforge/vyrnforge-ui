import { memo } from 'react';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { topicTitle } from './topic-search.ts';
import type { DocsLinks } from './page-model.ts';

export const DocumentationNavigation = memo(function DocumentationNavigation({ links }: { links: DocsLinks }) {
  const groups = [
    { label: 'Explore', items: [{ id: 'insights', title: 'Library Insights', href: links.insights }] },
    { label: 'React', items: [
      { id: 'home', title: 'React overview', href: links.home },
      { id: 'components', title: 'Browse components', href: links.catalogIndex.components },
      { id: 'patterns', title: 'Browse patterns', href: links.catalogIndex.patterns },
      { id: 'component-api-index', title: 'Component API reference', href: links.catalogIndex.componentApi },
      { id: 'pattern-api-index', title: 'Pattern API reference', href: links.catalogIndex.patternApi },
    ] },
    { label: 'Foundations', items: [
      { id: 'tokens', title: 'Design tokens', href: links.tokens },
      { id: 'styling', title: 'Styling & CSS', href: links.styling },
    ] },
    { label: 'Customization', items: [
      { id: 'builder', title: 'Theme Studio', href: links.builder },
      { id: 'dark-mode', title: 'Dark mode', href: links.darkMode },
      { id: 'themes', title: 'Theming', href: links.themes },
      { id: 'rtl', title: 'Right-to-left', href: links.rtl },
    ] },
    { label: 'Utilities', items: [
      { id: 'overlay', title: 'Overlay', href: links.overlay },
      { id: 'motion', title: 'Motion', href: links.motion },
    ] },
    ...links.catalog.groups.map(group => ({ label: group.label, items: group.items.map(topic => ({
      id: topic.unit, title: topicTitle(topic, true), href: topic.href,
    })) })),
    { label: 'Libraries', items: [{ id: 'icon-library', title: 'VyrnForge Icons', href: links.icon.library }] },
    { label: 'API Reference', items: links.catalog.api.map(topic => ({
      id: topic.unit + '-api', title: topicTitle(topic, true), href: topic.href,
    })) },
  ];
  const families = links.familyDiscovery ?? [];
  const secondaryHrefs = new Set(families.flatMap(family => family.children.map(member => member.href)));
  const visibleGroups = groups.map(group => ({
    ...group,
    items: group.label === 'API Reference' ? group.items : group.items.filter(entry => !secondaryHrefs.has(entry.href)),
  })).filter(group => group.items.length);
  return <SideNav aria-label="Documentation">
    {visibleGroups.map(group => <SideNavGroup key={group.label}>
      <SideNavGroupLabel>{group.label}</SideNavGroupLabel>
      <SideNavList>{group.items.map(entry => {
        const activeChild = group.label !== 'API Reference' ? families.find(family => family.canonical.href === entry.href)
          ?.children.find(member => member.href === links.self && member.pageKind === 'showcase') : null;
        return <SideNavItem key={entry.id}>
          <SideNavLink current={entry.href === links.self} href={entry.href}>{entry.title}</SideNavLink>
          {activeChild && <SideNavList><SideNavItem><SideNavLink current href={activeChild.href}>{activeChild.title}</SideNavLink></SideNavItem></SideNavList>}
        </SideNavItem>;
      })}</SideNavList>
    </SideNavGroup>)}
  </SideNav>;
});
