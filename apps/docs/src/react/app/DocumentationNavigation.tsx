import { layersIcon } from '@vyrnforge/icons/layers';
import { cubeIcon } from '@vyrnforge/icons/cube';
import { paletteIcon } from '@vyrnforge/icons/palette';
import { panelTopIcon } from '@vyrnforge/icons/panel-top';
import { Icon } from '@vyrnforge/react/icon';
import { homeIcon } from '@vyrnforge/icons/home';
import { gridIcon } from '@vyrnforge/icons/grid';
import { listIcon } from '@vyrnforge/icons/list';
import { chartBarIcon } from '@vyrnforge/icons/chart-bar';
import { imageIcon } from '@vyrnforge/icons/image';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { folderIcon } from '@vyrnforge/icons/folder';
import { lightningIcon } from '@vyrnforge/icons/lightning';
import { codeIcon } from '@vyrnforge/icons/code';
import { messageIcon } from '@vyrnforge/icons/message';
import { editIcon } from '@vyrnforge/icons/edit';
import { tableIcon } from '@vyrnforge/icons/table';
import { memo } from 'react';
import { SideNavBranch, SideNavBranchTrigger, SideNavBranchContent, SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { topicTitle } from './topic-search.ts';
import type { DocsLinks } from './page-model.ts';

export const DocumentationNavigation = memo(function DocumentationNavigation({ links, playground }: { links: DocsLinks; playground: boolean }) {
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
  if (playground) {
    const currentHref = families.find(family => family.children.some(member => member.href === links.self))?.canonical.href ?? links.self;
    const icons: Record<string, typeof gridIcon> = {
      Actions: lightningIcon, 'Forms & Inputs': editIcon, Navigation: listIcon, 'Layout & Structure': panelTopIcon,
      'Content & Media': imageIcon, 'Feedback & Status': messageIcon, 'Collections & Browsing': tableIcon,
      Foundations: layersIcon, 'Overlays & Disclosure': layersIcon, 'API Reference': codeIcon, Customization: settingsIcon,
    };
    const catalog = new Set(links.catalog.groups.map(group => group.label));
    const shortLabels: Record<string, string> = { 'Forms & Inputs': 'Inputs', 'Layout & Structure': 'Layout', 'Content & Media': 'Content', 'Feedback & Status': 'Feedback', 'Overlays & Disclosure': 'Overlays', 'Collections & Browsing': 'Collections' };
    const branches = (section: 'foundations' | 'components' | 'resources') => visibleGroups.filter(group =>
      !['Explore','React','Libraries'].includes(group.label) &&
      section === (group.label === 'Foundations' ? 'foundations' : catalog.has(group.label) ? 'components' : 'resources')
    ).map(group => <SideNavBranch key={group.label} defaultOpen={group.items.some(item => item.href === currentHref)}>
      <SideNavBranchTrigger><Icon icon={icons[group.label] ?? folderIcon} />{shortLabels[group.label] ?? group.label}</SideNavBranchTrigger><SideNavBranchContent>
      <SideNavList>{group.items.map(item => <SideNavItem key={item.id}>
        <SideNavLink href={item.href} aria-label={item.title} leading={item.href === currentHref ? <Icon icon={panelTopIcon} /> : undefined} current={item.href === currentHref}>
          {item.href === currentHref ? links.studioPage?.family?.label ?? item.title : item.title}
        </SideNavLink>
      </SideNavItem>)}</SideNavList>
    </SideNavBranchContent></SideNavBranch>);
    return <SideNav aria-label="Documentation" className="vf-studio-library">
      <SideNavGroup>
        <SideNavGroupLabel>Library</SideNavGroupLabel>
        <SideNavList><SideNavItem><SideNavLink href={links.home} aria-label="React overview" leading={<Icon icon={homeIcon} />}>Overview</SideNavLink></SideNavItem></SideNavList>
        {branches('foundations')}
        <SideNavBranch defaultOpen>
          <SideNavBranchTrigger><Icon icon={cubeIcon} />Components</SideNavBranchTrigger><SideNavBranchContent>
          {branches('components')}
        </SideNavBranchContent></SideNavBranch>
      </SideNavGroup>
      <SideNavGroup>
        <SideNavGroupLabel>Resources</SideNavGroupLabel>
        <SideNavList>
          <SideNavItem><SideNavLink href={links.builder} leading={<Icon icon={paletteIcon} />}>Theme Studio</SideNavLink></SideNavItem>
          <SideNavItem><SideNavLink href={links.icon.library} leading={<Icon icon={gridIcon} />}>Icon browser</SideNavLink></SideNavItem>
          <SideNavItem><SideNavLink href={links.insights} leading={<Icon icon={chartBarIcon} />}>Library Insights</SideNavLink></SideNavItem>
          <SideNavItem><SideNavLink href={links.catalogIndex.patterns} leading={<Icon icon={listIcon} />}>Browse patterns</SideNavLink></SideNavItem>
        </SideNavList>
        {branches('resources')}
      </SideNavGroup>
    </SideNav>;
  }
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
