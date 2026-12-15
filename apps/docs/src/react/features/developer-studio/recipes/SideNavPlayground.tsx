import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { Flow } from '@vyrnforge/react/layout';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink, SideNavBranch, SideNavBranchTrigger, SideNavBranchContent, type SideNavProps } from '@vyrnforge/react/side-nav';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import sideNavStudio from '../../../../../../../product/components/application-structures/side-nav/docs/studio.json' with { type: 'json' };
import { importLine, flag, attribute, indent, markup, snippet } from './helpers.mjs';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type SideNavConfig = Configuration & Required<Pick<SideNavProps, 'variant' | 'size' | 'orientation' | 'layout' | 'collapsed'>> & {
  current: string;
  artwork: boolean;
  composition: 'flat' | 'grouped' | 'branch';
  trailing: boolean;
  branchOpen: boolean;
  controlledBranch: boolean;
};

const navigationDestinations = [
  ['overview', 'Overview', homeIcon, 'homeIcon', 'home'],
  ['projects', 'Projects', folderIcon, 'folderIcon', 'folder'],
  ['settings', 'Settings', settingsIcon, 'settingsIcon', 'settings'],
] as const;

const sideNavCanCollapse = (config: Configuration) => config.layout === 'standard' && config.orientation === 'vertical' && Boolean(config.artwork) && config.composition === 'flat' && !config.trailing;
function SideNavPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as SideNavConfig;
  const id = useId();
  const [focusName, setFocusName] = useState('');
  const canCollapse = sideNavCanCollapse(config);
  const collapsed = canCollapse && config.collapsed;
  const link = ([key, name, icon]: typeof navigationDestinations[number]) => <SideNavItem key={key}>
    <SideNavLink href={'#' + id + '-' + key} current={config.current === key}
      title={collapsed ? name : undefined}
      leading={config.artwork ? <Icon icon={icon} /> : undefined}
      trailing={config.trailing && key === 'projects' ? '4' : undefined}
      onFocus={() => setFocusName(name)} onBlur={() => setFocusName('')}
      onClick={event => {
        if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault(); update('current', key); report?.('Destination selected', { destination: key });
        }
      }}>{name}</SideNavLink>
  </SideNavItem>;
  const group = (name: string, children: ReactNode) => <SideNavGroup key={name}>
    <SideNavGroupLabel>{name}</SideNavGroupLabel><SideNavList>{children}</SideNavList>
  </SideNavGroup>;
  const tree = config.composition === 'grouped'
    ? [group('Workspace', navigationDestinations.slice(0, 2).map(link)), group('Administration', link(navigationDestinations[2]))]
    : config.composition === 'branch'
      ? <SideNavList>{link(navigationDestinations[0])}
        <SideNavItem><SideNavBranch open={config.branchOpen} onOpenChange={open => { update('branchOpen', open); report?.('onOpenChange', { open }); }}>
          <SideNavBranchTrigger>Project folders</SideNavBranchTrigger>
          <SideNavBranchContent><SideNavList>{link(navigationDestinations[1])}</SideNavList></SideNavBranchContent>
        </SideNavBranch></SideNavItem>
        {link(navigationDestinations[2])}
      </SideNavList>
      : <SideNavList>{navigationDestinations.map(link)}</SideNavList>;
  return <Flow gap="sm" style={{ inlineSize: '100%' }}>
    {canCollapse ? <Button variant="secondary" size="sm" aria-controls={id} aria-expanded={!collapsed}
      onClick={() => update('collapsed', !collapsed)}>{collapsed ? 'Expand navigation' : 'Collapse navigation'}</Button> : null}
    <div style={{ maxInlineSize: config.layout === 'bottom' ? '24rem' : config.orientation === 'horizontal' ? '100%' : collapsed ? '4rem' : '15rem' }}>
      <SideNav id={id} aria-label="Workspace" variant={config.variant} size={config.size}
        {...(config.layout === 'bottom' ? {} : { orientation: config.orientation })} collapsed={collapsed} layout={config.layout}>{tree}</SideNav>
    </div>
    {collapsed && focusName ? <Text as="p" variant="body-sm" aria-hidden={true}>{'Navigation: ' + focusName}</Text> : null}
    <Text variant="body-sm" tone="secondary">Current page is authored by the application.</Text>
  </Flow>;
}

export const sideNavPlayground = {
  recipeUnit: 'component:side-nav',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(sideNavStudio.configuration), {
    "orientation": { available: (config: Configuration) => config.layout !== 'bottom', hideWhenUnavailable: true },
    "collapsed": { available: sideNavCanCollapse, hideWhenUnavailable: true },
    "composition": { available: (config: Configuration) => config.layout === 'standard' && config.orientation === 'vertical' && !config.collapsed, hideWhenUnavailable: true },
    "trailing": { available: (config: Configuration) => config.layout === 'standard' && !config.collapsed, hideWhenUnavailable: true },
    "branchOpen": { available: (config: Configuration) => config.composition === 'branch', hideWhenUnavailable: true },
    "controlledBranch": { available: (config: Configuration) => config.composition === 'branch', hideWhenUnavailable: true },
  }),
  Preview: SideNavPreview,
  source(configuration: Configuration) {
    const config = configuration as SideNavConfig;
    const names = ['SideNav', 'SideNavList', 'SideNavItem', 'SideNavLink'];
    if (config.composition === 'grouped') names.push('SideNavGroup', 'SideNavGroupLabel');
    if (config.composition === 'branch') names.push('SideNavBranch', 'SideNavBranchTrigger', 'SideNavBranchContent');
    const imports = [importLine(names.join(', '), 'side-nav')];
    if (config.artwork) imports.push(importLine('Icon', 'icon'), ...navigationDestinations.map(([, , , symbol, path]) =>
      "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';"));
    const collapsed = sideNavCanCollapse(config) && config.collapsed;
    const setup = [];
    if (collapsed) {
      imports.push("import { useId, useState } from 'react';", importLine('Button', 'button'), importLine('Text', 'text'));
      setup.push('const id = useId();', 'const [collapsed, setCollapsed] = useState(true);', 'const [focusName, setFocusName] = useState("");');
    }
    if (config.composition === 'branch' && config.controlledBranch) {
      imports.push("import { useState } from 'react';"); setup.push('const [open, setOpen] = useState(' + config.branchOpen + ');');
    }
    const renderItem = ([key, name, , symbol]: typeof navigationDestinations[number]) => markup('SideNavItem', [],
      markup('SideNavLink', ['href="/' + key + '"', flag('current', config.current === key),
        config.artwork ? 'leading={<Icon icon={' + symbol + '} />}' : '',
        config.trailing && key === 'projects' ? 'trailing="4"' : '',
        collapsed ? 'title="' + name + '"' : '', collapsed ? 'onFocus={() => setFocusName("' + name + '")}' : '',
        collapsed ? 'onBlur={() => setFocusName("")}' : ''], name));
    const items = [renderItem(navigationDestinations[0]), renderItem(navigationDestinations[1]), renderItem(navigationDestinations[2])] as const;
    const list = (children: readonly string[]) => markup('SideNavList', [], children.join('\n'));
    const group = (name: string, children: readonly string[]) => markup('SideNavGroup', [], [markup('SideNavGroupLabel', [], name), list(children)].join('\n'));
    const tree = config.composition === 'grouped'
      ? [group('Workspace', items.slice(0, 2)), group('Administration', items.slice(2))].join('\n')
      : config.composition === 'branch'
        ? list([items[0], markup('SideNavItem', [], markup('SideNavBranch',
          [config.controlledBranch ? 'open={open}' : flag('defaultOpen', config.branchOpen), config.controlledBranch ? 'onOpenChange={setOpen}' : ''],
          [markup('SideNavBranchTrigger', [], 'Project folders'), markup('SideNavBranchContent', [], list([items[1]]))].join('\n'))), items[2]])
        : list(items);
    const nav = markup('SideNav', ['aria-label="Workspace"', attribute('variant', config.variant, 'subtle'),
      attribute('size', config.size), attribute('layout', config.layout, 'standard'), config.layout === 'bottom' ? '' : attribute('orientation', config.orientation, 'vertical'),
      collapsed ? 'id={id}' : '', collapsed ? 'collapsed={collapsed}' : ''], tree);
    const jsx = collapsed ? '<>\n' + indent('<Button aria-controls={id} aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>{collapsed ? "Expand navigation" : "Collapse navigation"}</Button>\n' + nav + '\n{collapsed && focusName && <Text as="p" variant="body-sm" aria-hidden="true">Navigation: {focusName}</Text>}', 2) + '\n</>' : nav;
    return snippet(imports, jsx, { setup });
  },
} satisfies StudioAdapter & { recipeUnit: string };
