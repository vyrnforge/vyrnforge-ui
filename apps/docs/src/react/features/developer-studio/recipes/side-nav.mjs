import { createElement as h, useId, useState } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { Flow } from '@vyrnforge/react/layout';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink, SideNavBranch, SideNavBranchTrigger, SideNavBranchContent } from '@vyrnforge/react/side-nav';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import sideNavStudio from '../../../../../../../product/components/application-structures/side-nav/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, indent, markup, snippet } from './helpers.mjs';

const navigationDestinations = [
  ['overview', 'Overview', homeIcon, 'homeIcon', 'home'],
  ['projects', 'Projects', folderIcon, 'folderIcon', 'folder'],
  ['settings', 'Settings', settingsIcon, 'settingsIcon', 'settings'],
];

const sideNavCanCollapse = config => config.layout === 'standard' && config.orientation === 'vertical' && config.artwork && config.composition === 'flat' && !config.trailing;
function SideNavPreview({ config, update, report }) {
  const id = useId();
  const [focusName, setFocusName] = useState('');
  const canCollapse = sideNavCanCollapse(config);
  const collapsed = canCollapse && config.collapsed;
  const link = ([key, name, icon]) => h(SideNavItem, { key },
    h(SideNavLink, { href: '#' + id + '-' + key, current: config.current === key,
      title: collapsed ? name : undefined,
      leading: config.artwork ? h(Icon, { icon }) : undefined,
      trailing: config.trailing && key === 'projects' ? '4' : undefined,
      onFocus: () => setFocusName(name), onBlur: () => setFocusName(''),
      onClick: event => {
        if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault(); update('current', key); report?.('Destination selected', { destination: key });
        }
      } }, name));
  const group = (name, children) => h(SideNavGroup, null,
    h(SideNavGroupLabel, null, name), h(SideNavList, null, children));
  const tree = config.composition === 'grouped'
    ? [group('Workspace', navigationDestinations.slice(0, 2).map(link)), group('Administration', [link(navigationDestinations[2])])]
    : config.composition === 'branch'
      ? [h(SideNavList, null, link(navigationDestinations[0]),
        h(SideNavItem, null, h(SideNavBranch, { open: config.branchOpen,
          onOpenChange: open => { update('branchOpen', open); report?.('onOpenChange', { open }); } },
          h(SideNavBranchTrigger, null, 'Project folders'),
          h(SideNavBranchContent, null, h(SideNavList, null, link(navigationDestinations[1]))))),
        link(navigationDestinations[2]))]
      : [h(SideNavList, null, ...navigationDestinations.map(link))];
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%' } },
    canCollapse ? h(Button, { variant: 'secondary', size: 'sm', 'aria-controls': id, 'aria-expanded': !collapsed,
      onClick: () => update('collapsed', !collapsed) }, collapsed ? 'Expand navigation' : 'Collapse navigation') : null,
    h('div', { style: { maxInlineSize: config.layout === 'bottom' ? '24rem' : config.orientation === 'horizontal' ? '100%' : collapsed ? '4rem' : '15rem' } },
      h(SideNav, { id, 'aria-label': 'Workspace', variant: config.variant, size: config.size,
        orientation: config.layout === 'bottom' ? undefined : config.orientation, collapsed, layout: config.layout }, ...tree)),
    collapsed && focusName ? h(Text, { as: 'p', variant: 'body-sm', 'aria-hidden': true }, 'Navigation: ' + focusName) : null,
    h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Current page is authored by the application.'));
}

export const sideNavPlayground = {
  recipeUnit: 'component:side-nav',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(sideNavStudio.configuration), {
    "orientation": { available: config => config.layout !== 'bottom', hideWhenUnavailable: true },
    "collapsed": { available: sideNavCanCollapse, hideWhenUnavailable: true },
    "composition": { available: config => config.layout === 'standard' && config.orientation === 'vertical' && !config.collapsed, hideWhenUnavailable: true },
    "trailing": { available: config => config.layout === 'standard' && !config.collapsed, hideWhenUnavailable: true },
    "branchOpen": { available: config => config.composition === 'branch', hideWhenUnavailable: true },
    "controlledBranch": { available: config => config.composition === 'branch', hideWhenUnavailable: true },
  }),
  Preview: SideNavPreview,
  source(config) {
    const names = ['SideNav', 'SideNavList', 'SideNavItem', 'SideNavLink'];
    if (config.composition === 'grouped') names.push('SideNavGroup', 'SideNavGroupLabel');
    if (config.composition === 'branch') names.push('SideNavBranch', 'SideNavBranchTrigger', 'SideNavBranchContent');
    const imports = [importLine(names.join(', '), 'side-nav')];
    if (config.artwork) imports.push(importLine('Icon', 'icon'), ...navigationDestinations.map(([, , , symbol, path]) =>
      "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';"));
    const collapsed = sideNavCanCollapse(config) && config.collapsed;
    const setup = [];
    if (collapsed) {
      imports.push("import { useId, useState } from 'react';", importLine('Button', 'button'));
      setup.push('const id = useId();', 'const [collapsed, setCollapsed] = useState(true);', 'const [focusName, setFocusName] = useState("");');
    }
    if (config.composition === 'branch' && config.controlledBranch) {
      imports.push("import { useState } from 'react';"); setup.push('const [open, setOpen] = useState(' + config.branchOpen + ');');
    }
    const items = navigationDestinations.map(([key, name, , symbol]) => markup('SideNavItem', [],
      markup('SideNavLink', ['href="/' + key + '"', flag('current', config.current === key),
        config.artwork ? 'leading={<Icon icon={' + symbol + '} />}' : '',
        config.trailing && key === 'projects' ? 'trailing="4"' : '',
        collapsed ? 'title="' + name + '"' : '', collapsed ? 'onFocus={() => setFocusName("' + name + '")}' : '',
        collapsed ? 'onBlur={() => setFocusName("")}' : ''], name)));
    const list = children => markup('SideNavList', [], children.join('\n'));
    const group = (name, children) => markup('SideNavGroup', [], [markup('SideNavGroupLabel', [], name), list(children)].join('\n'));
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
    const jsx = collapsed ? '<>\n' + indent('<Button aria-controls={id} aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>{collapsed ? "Expand navigation" : "Collapse navigation"}</Button>\n' + nav + '\n{collapsed && focusName && <p aria-hidden="true">Navigation: {focusName}</p>}', 2) + '\n</>' : nav;
    return snippet(imports, jsx, { setup });
  },
};
