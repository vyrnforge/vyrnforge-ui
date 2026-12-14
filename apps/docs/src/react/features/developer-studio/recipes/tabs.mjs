import { createElement as h, useState } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { homeIcon } from '@vyrnforge/icons/home';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { fileIcon } from '@vyrnforge/icons/file';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import tabsStudio from '../../../../../../../product/components/composite-widgets/disclosure-view-switching/tabs/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, quoted, attribute, markup, snippet, iconImports } from './helpers.mjs';

const accountTabs = [
  ['overview', 'Overview', homeIcon, 'homeIcon', 'home', 'Account overview'],
  ['billing', 'Billing', fileIcon, 'fileIcon', 'file', 'Billing and invoices'],
  ['security', 'Security', settingsIcon, 'settingsIcon', 'settings', 'Security and access'],
];
function TabsPreview({ config, update, report, previewDirection = 'ltr' }) {
  return h(TabsRoot, { value: config.selected, orientation: config.orientation, activation: config.activation, dir: previewDirection,
    'data-vf-tabs-layout': config.orientation === 'vertical' && config.side ? 'side' : undefined,
    style: { inlineSize: '100%', minInlineSize: 0 },
    onValueChange: value => { report?.('onValueChange', { value }); update('selected', value); } },
    h(TabsList, { 'aria-label': 'Account sections',
      'data-vf-tabs-overflow': config.orientation === 'horizontal' ? config.overflow : undefined,
      'data-vf-tabs-appearance': config.appearance === 'pill' ? 'pill' : undefined,
      'data-vf-tabs-size': config.size === 'default' ? undefined : config.size },
      ...accountTabs.map(([value, name, icon, , , longName]) => h(TabsTab, { key: value, value, disabled: value === 'billing' && config.disabledBilling },
        config.artwork ? h('span', { 'data-vf-tabs-label': '' }, h(Icon, { icon }), config.longLabels ? longName : name) : config.longLabels ? longName : name))),
    ...accountTabs.map(([value, name]) => h(TabsPanel, { key: value, value }, name + ' settings')));
}
export const tabsPlayground = {
  recipeUnit: 'component:tabs',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  measurementControls: () => ['orientation','appearance','size'],
  ...bindStudioConfiguration(resolveStudioConfiguration(tabsStudio.configuration), {
    "overflow": { available: c => c.orientation === 'horizontal', hideWhenUnavailable: true },
    "side": { available: c => c.orientation === 'vertical', hideWhenUnavailable: true },
    "disabledBilling": { available: c => c.selected !== 'billing', hideWhenUnavailable: true },
  }),
  Preview: TabsPreview,
  source(config) {
    const imports = [importLine('TabsRoot, TabsList, TabsTab, TabsPanel', 'tabs')];
    const setup = config.controlled ? ['const [value, setValue] = useState(' + JSON.stringify(config.selected) + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    const list = markup('TabsList', ['aria-label="Account sections"',
      config.orientation === 'horizontal' ? 'data-vf-tabs-overflow=' + quoted(config.overflow) : '',
      config.appearance === 'pill' ? 'data-vf-tabs-appearance="pill"' : '',
      config.size !== 'default' ? 'data-vf-tabs-size=' + quoted(config.size) : ''], accountTabs.map(([value, name, , symbol, path, longName]) => {
      if (config.artwork) imports.push(...iconImports(symbol, path));
      const title = config.longLabels ? longName : name;
      return markup('TabsTab', ['value="' + value + '"', flag('disabled', value === 'billing' && config.disabledBilling)],
        config.artwork ? markup('span', ['data-vf-tabs-label=""'], '<Icon icon={' + symbol + '} />\n' + title) : title);
    }).join('\n'));
    const panels = accountTabs.map(([value, name]) => markup('TabsPanel', ['value="' + value + '"'], name + ' settings'));
    return snippet(imports, markup('TabsRoot', [config.controlled ? 'value={value}' : 'defaultValue="' + config.selected + '"',
      config.controlled ? 'onValueChange={setValue}' : '', attribute('orientation', config.orientation, 'horizontal'),
      attribute('activation', config.activation, 'automatic'),
      config.orientation === 'vertical' && config.side ? 'data-vf-tabs-layout="side"' : '',
      'style={{ inlineSize: "100%", minInlineSize: 0 }}'], [list, ...panels].join('\n')), { setup });
  },
};
