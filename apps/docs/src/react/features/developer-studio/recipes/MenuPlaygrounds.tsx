import { colors, tokens } from '@vyrnforge/react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { trashIcon } from '@vyrnforge/icons/trash';
import { Icon } from '@vyrnforge/react/icon';
import { Flow } from '@vyrnforge/react/layout';
import { folderIcon } from '@vyrnforge/icons/folder';
import { Text } from '@vyrnforge/react/text';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { downloadIcon } from '@vyrnforge/icons/download';
import { moreHorizontalIcon } from '@vyrnforge/icons/more-horizontal';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { fileIcon } from '@vyrnforge/icons/file';
import { MenuRoot, MenuTrigger, MenuContent, MenuItem, MenuSeparator, type MenuRootProps } from '@vyrnforge/react/menu';
import { MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem } from '@vyrnforge/react/menubar';
import { ContextMenuRoot, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from '@vyrnforge/react/context-menu';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import menuStudio from '../../../../../../../product/components/composite-widgets/commands-actions/menu/docs/studio.json' with { type: 'json' };
import menubarStudio from '../../../../../../../product/components/composite-widgets/commands-actions/menubar/docs/studio.json' with { type: 'json' };
import contextMenuStudio from '../../../../../../../product/components/composite-widgets/commands-actions/context-menu/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, quoted, attribute, content, markup, snippet, iconImports } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type MenuConfig = Configuration & {
  label: string; open: boolean; controlled: boolean; placement: NonNullable<MenuRootProps['placement']>;
  artwork: boolean; descriptions: boolean; shortcuts: boolean; disabledArchive: boolean;
  disabledTrigger: boolean; trigger: string; width: number; submenu: boolean; separator: boolean; danger: boolean; disabledEdit: boolean;
};
type ActionRow = readonly [string, string, ComponentProps<typeof Icon>['icon'], string, string, string];
type Command = keyof typeof commandStudioItems;
const menuActionItems: readonly ActionRow[] = [
  ['edit', 'Edit', editIcon, 'editIcon', 'edit', 'Rename or update project details'],
  ['duplicate', 'Duplicate', copyIcon, 'copyIcon', 'copy', 'Create a separate copy'],
  ['archive', 'Archive', folderIcon, 'folderIcon', 'folder', 'Move out of active projects'],
  ['delete', 'Delete', trashIcon, 'trashIcon', 'trash', 'Request deletion'],
];
const exportItems: readonly ActionRow[] = [
  ['csv', 'CSV', fileIcon, 'fileIcon', 'file', 'Comma-separated data'],
  ['pdf', 'PDF', fileIcon, 'fileIcon', 'file', 'Portable document'],
];
// Shared illustrative labels, never registered keyboard commands.
const commandShortcut = (action: string) => Object.hasOwn(commandStudioItems, action) ? commandStudioItems[action as Command][5] : '';
const shortcutPreview = (config: MenuConfig, action: string) => config.shortcuts && commandShortcut(action)
  ? <span data-vf-menu-trailing="" aria-hidden>{commandShortcut(action)}</span> : null;
const shortcutSource = (config: MenuConfig, action: string) => config.shortcuts && commandShortcut(action)
  ? markup('span', ['data-vf-menu-trailing=""', 'aria-hidden="true"'], commandShortcut(action)) : '';
function MenuPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as MenuConfig;
  const [lastAction, setLastAction] = useState('');
  const name = label(config, 'Actions');
  const select = (action: string) => { setLastAction(action); report?.('onSelect', { action }); };
  const art = (icon: ActionRow[2]) => config.artwork ? <span data-vf-menu-leading="" aria-hidden><Icon icon={icon} /></span> : null;
  const item = ([value, title, icon, , , description]: ActionRow) => <MenuItem key={value} aria-label={title}
    data-vf-text-value={title} aria-description={config.descriptions ? description : undefined}
    data-vf-menu-tone={value === 'delete' ? 'danger' : undefined}
    disabled={value === 'archive' && config.disabledArchive} onSelect={() => select(value)}>
    {art(icon)}<span data-vf-menu-label="">{title}{config.descriptions ? <span data-vf-menu-description="">{description}</span> : null}</span>
    {shortcutPreview(config, value === 'duplicate' ? 'copy' : value)}
  </MenuItem>;
  return <Flow gap="sm" style={{ maxInlineSize: '28rem', inlineSize: '100%' }}>
    <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="sm"
      style={{ border: '1px solid var(--vf-color-border)', borderRadius: 'var(--vf-radius-surface)', padding: 'var(--vf-space-md)' }}>
      <Flow direction="inline" align="center" gap="sm">
        <Icon icon={folderIcon} /><Flow gap="xs"><Text>Project files</Text><Text tone="secondary" variant="body-sm">Example workspace</Text></Flow>
      </Flow>
      <MenuRoot placement={config.placement} open={config.open} onOpenChange={open => { report?.('onOpenChange', { open }); update('open', open); }}>
        <MenuTrigger data-vf-button="" data-vf-variant="secondary" data-vf-icon-only={config.trigger === 'icon' ? '' : undefined}
          aria-label={name} title={config.trigger === 'icon' ? name : undefined} disabled={config.disabledTrigger}>
          {config.trigger === 'icon' ? <Icon icon={moreHorizontalIcon} /> : name}
          {config.trigger === 'chevron' ? <Icon icon={chevronDownIcon} /> : null}
        </MenuTrigger>
        <MenuContent aria-label={name} style={{ minInlineSize: 'min(' + config.width + 'rem, calc(100vw - 1rem))' }}>
          {menuActionItems.slice(0, 2).map(item)}
          {config.submenu ? <MenuRoot><MenuTrigger aria-label="Export" data-vf-text-value="Export">{art(downloadIcon)}<span data-vf-menu-label="">Export</span></MenuTrigger>
            <MenuContent aria-label="Export options">{exportItems.map(item)}</MenuContent></MenuRoot> : null}
          {config.separator ? <MenuSeparator /> : null}
          {menuActionItems.slice(2, 3).map(item)}{config.danger ? menuActionItems.slice(3).map(item) : null}
        </MenuContent>
      </MenuRoot>
    </Flow>
    <Text role="status" variant="body-sm">{lastAction ? 'Selected action: ' + lastAction : 'Choose an action. No external action is executed.'}</Text>
  </Flow>;
}
export const menuPlayground = {
  recipeUnit: 'component:menu',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(menuStudio.configuration), {
    "open": { available: (c: Configuration) => !c.disabledTrigger, hideWhenUnavailable: true },
  }),
  Preview: MenuPreview,
  source(configuration: Configuration) {
    const config = configuration as MenuConfig;
    const name = label(config, 'Actions');
    const imports = [importLine('MenuRoot, MenuTrigger, MenuContent, MenuItem' + (config.separator ? ', MenuSeparator' : ''), 'menu'), "import '@vyrnforge/react/button';"];
    const setup = config.controlled ? ['const [open, setOpen] = useState(' + config.open + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    const icon = (symbol: string, path: string) => { imports.push(...iconImports(symbol, path)); return '<Icon icon={' + symbol + '} />'; };
    const art = (symbol: string, path: string) => config.artwork ? markup('span', ['data-vf-menu-leading=""', 'aria-hidden="true"'], icon(symbol, path)) : '';
    const item = ([value, title, , symbol, path, description]: ActionRow) => markup('MenuItem', ['aria-label=' + quoted(title), 'data-vf-text-value=' + quoted(title), config.descriptions ? 'aria-description=' + quoted(description) : '',
      value === 'delete' ? 'data-vf-menu-tone="danger"' : '', flag('disabled', value === 'archive' && config.disabledArchive),
      'onSelect={() => onAction("' + value + '")}'], [art(symbol, path), markup('span', ['data-vf-menu-label=""'], [title,
        config.descriptions ? markup('span', ['data-vf-menu-description=""'], description) : ''].filter(Boolean).join('\n')),
        shortcutSource(config, value === 'duplicate' ? 'copy' : value)].filter(Boolean).join('\n'));
    const nested = config.submenu ? markup('MenuRoot', [], [
      markup('MenuTrigger', ['aria-label="Export"', 'data-vf-text-value="Export"'], [art('downloadIcon', 'download'), markup('span', ['data-vf-menu-label=""'], 'Export')].filter(Boolean).join('\n')),
      markup('MenuContent', ['aria-label="Export options"'], exportItems.map(item).join('\n'))].join('\n')) : '';
    const items = [...menuActionItems.slice(0, 2).map(item), nested, config.separator ? markup('MenuSeparator', []) : '', menuActionItems.slice(2, 3).map(item).join(''), config.danger ? menuActionItems.slice(3).map(item).join('') : ''].filter(Boolean);
    const trigger = config.trigger === 'icon' ? icon('moreHorizontalIcon', 'more-horizontal') : [content(name),
      config.trigger === 'chevron' ? icon('chevronDownIcon', 'chevron-down') : ''].filter(Boolean).join('\n');
    const jsx = markup('MenuRoot', [attribute('placement', config.placement, 'bottom-start'),
      config.controlled ? 'open={open}' : flag('defaultOpen', config.open), config.controlled ? 'onOpenChange={setOpen}' : ''],
      [markup('MenuTrigger', ['data-vf-button=""', 'data-vf-variant="secondary"', config.trigger === 'icon' ? 'data-vf-icon-only=""' : '',
        'aria-label=' + quoted(name), config.trigger === 'icon' ? 'title=' + quoted(name) : '', flag('disabled', config.disabledTrigger)], trigger),
        markup('MenuContent', ['aria-label=' + quoted(name), 'style={{ minInlineSize: "min(' + config.width + 'rem, calc(100vw - 1rem))" }}'], items.join('\n'))].join('\n'));
    return snippet(imports, jsx, { setup, signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
} satisfies StudioAdapter & { recipeUnit: string };


const commandStudioItems = {
  open: ['Open', folderIcon, 'folderIcon', 'folder', 'Open the project', 'Ctrl+O'],
  edit: ['Rename', editIcon, 'editIcon', 'edit', 'Change the project name', 'F2'],
  copy: ['Duplicate', copyIcon, 'copyIcon', 'copy', 'Create a copy', 'Ctrl+D'],
  archive: ['Archive', fileIcon, 'fileIcon', 'file', 'Move to archive', ''],
  delete: ['Delete', trashIcon, 'trashIcon', 'trash', 'Remove the project', 'Del'],
  csv: ['CSV', downloadIcon, 'downloadIcon', 'download', 'Export as CSV', ''],
  pdf: ['PDF', fileIcon, 'fileIcon', 'file', 'Export as PDF', ''],
} as const;
function commandStudioRow(config: MenuConfig, Part: typeof MenuItem | typeof MenubarItem | typeof ContextMenuItem, action: Command, select: (action: Command) => void) {
  const [title, icon, , , description] = commandStudioItems[action];
  return <Part key={action} aria-label={title} data-vf-text-value={title}
    aria-description={config.descriptions ? description : undefined}
    disabled={action === 'archive' && config.disabledArchive} data-vf-menu-tone={action === 'delete' ? 'danger' : undefined}
    onSelect={() => select(action)}>
    {config.artwork ? <span data-vf-menu-leading="" aria-hidden><Icon icon={icon} /></span> : null}
    <span data-vf-menu-label="">{title}{config.descriptions ? <span data-vf-menu-description="">{description}</span> : null}</span>
    {shortcutPreview(config, action)}
  </Part>;
}
function commandStudioSourceRow(config: MenuConfig, part: string, action: Command, imports: string[]) {
  const [title, , symbol, path, description] = commandStudioItems[action];
  if (config.artwork) imports.push(...iconImports(symbol, path));
  return markup(part, ['aria-label=' + quoted(title), 'data-vf-text-value=' + quoted(title),
    config.descriptions ? 'aria-description=' + quoted(description) : '',
    flag('disabled', action === 'archive' && config.disabledArchive),
    action === 'delete' ? 'data-vf-menu-tone="danger"' : '', 'onSelect={() => onAction("' + action + '")}'],
    [config.artwork ? markup('span', ['data-vf-menu-leading=""', 'aria-hidden="true"'], '<Icon icon={' + symbol + '} />') : '',
      markup('span', ['data-vf-menu-label=""'], [title, config.descriptions ? markup('span', ['data-vf-menu-description=""'], description) : ''].filter(Boolean).join('\n')),
      shortcutSource(config, action)].filter(Boolean).join('\n'));
}
function MenubarPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as MenuConfig;
  const [action, setAction] = useState('');
  const select = (value: Command) => { setAction(value); report?.('onSelect', { action: value }); };
  const row = (value: Command) => commandStudioRow(config, MenubarItem, value, select);
  const group = (name: string, children: ReactNode, disabled = false) => <MenubarMenu key={name} onOpenChange={open => report?.('onOpenChange', { group: name, open })}>
    <MenubarTrigger disabled={disabled}>{name}</MenubarTrigger><MenubarContent aria-label={name}>{children}</MenubarContent>
  </MenubarMenu>;
  return <Flow gap="sm" style={{ inlineSize: '100%', maxInlineSize: '32rem' }}>
    <MenubarRoot aria-label="Workspace commands">
      {group('File', [row('open'), config.submenu ? <MenuRoot key="export"><MenuTrigger data-vf-text-value="Export"><span data-vf-menu-label="">Export</span></MenuTrigger>
        <MenuContent aria-label="Export options">{row('csv')}{row('pdf')}</MenuContent></MenuRoot> : null,
        config.separator ? <MenuSeparator key="separator" /> : null, row('archive')])}
      {group('Edit', [row('edit'), row('copy'), config.danger ? row('delete') : null], config.disabledEdit)}
    </MenubarRoot>
    <Text role="status" variant="body-sm">{action ? 'Selected action: ' + action : 'Choose a command. Shortcut labels are illustrative.'}</Text>
  </Flow>;
}
export const menubarPlayground = {
  recipeUnit: 'component:menubar',
  studio: true,
  compactPresets: true,
  ...resolveStudioConfiguration(menubarStudio.configuration),
  Preview: MenubarPreview,
  source(configuration: Configuration) {
    const config = configuration as MenuConfig;
    const imports = [importLine('MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem', 'menubar')];
    const menuParts = [...(config.submenu ? ['MenuRoot', 'MenuTrigger', 'MenuContent'] : []), ...(config.separator ? ['MenuSeparator'] : [])];
    if (menuParts.length) imports.push(importLine(menuParts.join(', '), 'menu'));
    const row = (action: Command) => commandStudioSourceRow(config, 'MenubarItem', action, imports);
    const nested = config.submenu ? markup('MenuRoot', [], [
      markup('MenuTrigger', ['data-vf-text-value="Export"'], markup('span', ['data-vf-menu-label=""'], 'Export')),
      markup('MenuContent', ['aria-label="Export options"'], [row('csv'), row('pdf')].join('\n'))].join('\n')) : '';
    const group = (name: string, children: string[], disabled = false) => markup('MenubarMenu', [], [
      markup('MenubarTrigger', [flag('disabled', disabled)], name),
      markup('MenubarContent', ['aria-label=' + quoted(name)], children.filter(Boolean).join('\n'))].join('\n'));
    const jsx = markup('MenubarRoot', ['aria-label="Workspace commands"'], [
      group('File', [row('open'), nested, config.separator ? markup('MenuSeparator', []) : '', row('archive')]),
      group('Edit', [row('edit'), row('copy'), config.danger ? row('delete') : ''], config.disabledEdit)].join('\n'));
    return snippet(imports, jsx, { signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
} satisfies StudioAdapter & { recipeUnit: string };
function ContextMenuPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as MenuConfig;
  const [action, setAction] = useState('');
  const menuId = useId();
  const hintId = useId();
  const select = (value: Command) => { setAction(value); report?.('onSelect', { action: value }); };
  const row = (value: Command) => commandStudioRow(config, ContextMenuItem, value, select);
  const actions: Command[] = ['open', 'edit', 'copy', 'archive', ...(config.danger ? ['delete' as const] : [])];
  const targetName = label(config, 'Project file');
  return <Flow gap="sm" style={{ inlineSize: '100%', maxInlineSize: '32rem' }}>
    <ContextMenuRoot open={config.open} onOpenChange={open => { report?.('onOpenChange', { open }); update('open', open); }}>
      <ContextMenuTrigger role="group" aria-label={targetName} aria-describedby={hintId} aria-controls={menuId}
        style={{ padding: tokens.space.md, border: '1px solid ' + colors.borderRequired, borderRadius: tokens.radius.surface }}>
        <Flow gap="xs"><Text>{targetName}</Text><Text id={hintId} variant="body-sm" tone="secondary">Right-click or press Shift+F10.</Text></Flow>
      </ContextMenuTrigger>
      <ContextMenuContent id={menuId} aria-label="File commands">
        {actions.slice(0, 3).map(row)}{config.separator ? <MenuSeparator /> : null}{actions.slice(3).map(row)}
      </ContextMenuContent>
    </ContextMenuRoot>
    <MenuRoot><MenuTrigger data-vf-button="" data-vf-variant="secondary">File actions</MenuTrigger>
      <MenuContent aria-label="File actions">{actions.map(value => commandStudioRow(config, MenuItem, value, select))}</MenuContent></MenuRoot>
    <Text role="status" variant="body-sm">{action ? 'Selected action: ' + action : 'Use either action surface. No external action is executed.'}</Text>
  </Flow>;
}
export const contextMenuPlayground = {
  recipeUnit: 'component:context-menu',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...resolveStudioConfiguration(contextMenuStudio.configuration),
  Preview: ContextMenuPreview,
  source(configuration: Configuration) {
    const config = configuration as MenuConfig;
    const imports = [importLine('ContextMenuRoot, ContextMenuTrigger, ContextMenuContent, ContextMenuItem', 'context-menu'),
      importLine('MenuRoot, MenuTrigger, MenuContent, MenuItem' + (config.separator ? ', MenuSeparator' : ''), 'menu'),
      importLine('Flow', 'layout'), importLine('Text', 'text'), "import { colors, tokens } from '@vyrnforge/react';", "import '@vyrnforge/react/button';", "import { useId, useState } from 'react';"];
    const actions: Command[] = ['open', 'edit', 'copy', 'archive', ...(config.danger ? ['delete' as const] : [])];
    const name = label(config, 'Project file');
    const row = (action: Command) => commandStudioSourceRow(config, 'ContextMenuItem', action, imports);
    const context = markup('ContextMenuRoot', ['open={open}', 'onOpenChange={setOpen}'], [
      markup('ContextMenuTrigger', ['role="group"', 'aria-label=' + quoted(name), 'aria-describedby={hintId}', 'aria-controls={menuId}', 'style={{ padding: tokens.space.md, border: "1px solid " + colors.borderRequired, borderRadius: tokens.radius.surface }}'],
        markup('Flow', ['gap="xs"'], [markup('Text', [], content(name)), markup('Text', ['id={hintId}', 'variant="body-sm"', 'tone="secondary"'], 'Right-click or press Shift+F10.')].join('\n'))),
      markup('ContextMenuContent', ['id={menuId}', 'aria-label="File commands"'], [...actions.slice(0,3).map(row), config.separator ? markup('MenuSeparator', []) : '', ...actions.slice(3).map(row)].filter(Boolean).join('\n'))].join('\n'));
    const fallback = markup('MenuRoot', [], [
      markup('MenuTrigger', ['data-vf-button=""', 'data-vf-variant="secondary"'], 'File actions'),
      markup('MenuContent', ['aria-label="File actions"'], actions.map(action => commandStudioSourceRow(config, 'MenuItem', action, imports)).join('\n'))].join('\n'));
    return snippet(imports, markup('Flow', ['gap="sm"'], [context, fallback].join('\n')), {
      setup: ['const [open, setOpen] = useState(' + config.open + ');', 'const menuId = useId();', 'const hintId = useId();'], signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
} satisfies StudioAdapter & { recipeUnit: string };
