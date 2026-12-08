import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { undoIcon } from '@vyrnforge/icons/undo';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { configurationGroups } from '../../../../../playground-config.mjs';
import type { Field, Preset } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioConfiguration } from '../state/StudioStateProvider.tsx';
import { PropertyField } from './PropertyField.tsx';

interface PropertyInspectorProps {
  fields: readonly Field[];
  sections?: readonly { label: string; keys: readonly string[] }[] | undefined;
  presets?: readonly Preset[] | undefined;
  studio?: boolean | undefined;
  developerStudio: boolean;
  previewFirst: boolean;
  ready: boolean;
  direction: 'ltr' | 'rtl';
  themeControls?: ReactNode;
}

export function PropertyInspector({ fields, sections = [], presets = [], studio, developerStudio, previewFirst, ready, direction, themeControls }: PropertyInspectorProps) {
  const id = useId();
  const { config, revision } = useStudioConfiguration();
  const { restore } = useStudioActions();
  const [category, setCategory] = useState(() => fields.length <= 7 ? 'all' : 'group-0');
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(''), [revision]);
  const groups = studio ? configurationGroups(fields, sections) : [];
  const categories = [...groups, { id: 'all', label: 'All properties', keys: [] }];
  const visible = fields.filter(field => !field.hideWhenUnavailable || !field.available || field.available(config));
  const match = (field: Field) => !search.trim() || (field.label + ' ' + field.key + ' ' + (field.description ?? '')).toLowerCase().includes(search.trim().toLowerCase());
  const compactEditors = developerStudio && fields.some(field => field.visual !== undefined);
  const renderFields = (items: readonly Field[]) => items.map(field => <PropertyField key={field.key} field={field} disabled={!ready} compactHelp={compactEditors} />);
  const activeGroups = (category === 'all' ? groups : groups.filter(group => group.id === category)).map(group => {
    const items = visible.filter(field => group.keys.includes(field.key) && match(field));
    return items.length ? (
      <Flow as="fieldset" gap="sm" key={group.id} className={'vf-docs-playground-options' + (developerStudio && category !== 'all' ? ' vf-docs-review-group-single' : '')}>
        <legend><Text as="span" variant="body-sm" tone="secondary">{group.label}</Text></legend>
        <AutoGrid minItemSize={developerStudio ? '14rem' : '20rem'} gap={developerStudio ? 'sm' : 'md'}>{renderFields(items)}</AutoGrid>
      </Flow>
    ) : null;
  }).filter(Boolean);
  const groupContent = activeGroups.length ? activeGroups : <Text variant="body-sm">No matching properties for this configuration.</Text>;
  const booleanFields = visible.filter(field => field.kind === 'boolean');
  const matchingCount = visible.filter(field => match(field) && (category === 'all' || groups.some(group => group.id === category && group.keys.includes(field.key)))).length;
  return (
    <Flow as="section" className="vf-docs-playground-configuration" gap={developerStudio ? 'sm' : 'md'} aria-labelledby={id + '-config'}>
      <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs" className="vf-docs-studio-properties-heading">
        <Text as="h3" id={id + '-config'} variant="heading-sm">{developerStudio ? 'Properties' : 'Configuration'}</Text>
        {compactEditors ? <TooltipRoot><TooltipTrigger>
          <Button type="button" size="sm" variant="ghost" iconOnly disabled={!ready} onClick={() => restore()} aria-label="Reset playground"><Icon icon={undoIcon} /></Button>
        </TooltipTrigger><TooltipContent>Reset playground</TooltipContent></TooltipRoot> :
        <Button type="button" size="sm" variant="ghost" disabled={!ready} onClick={() => restore()} aria-label="Reset playground">Reset</Button>}
      </Flow>
      {!previewFirst && themeControls}
      {studio ? (
        <Flow gap="sm">
          <Input type="search" aria-label="Find properties" placeholder="Find a property…" value={search} disabled={!ready}
            onChange={event => { setSearch(event.currentTarget.value); setCategory('all'); }} />
          {developerStudio ? (
            <Flow gap="sm">
              <label htmlFor={id + '-category'}><Text as="span" variant="body-sm">Property group</Text></label>
              <NativeSelect id={id + '-category'} value={category} disabled={!ready}
                onChange={event => { setCategory(event.currentTarget.value); setSearch(''); }}>
                {categories.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
              </NativeSelect>
              <Text as="p" variant="body-sm" tone="secondary" className="vf-docs-studio-property-count">{matchingCount} of {visible.length} available properties</Text>
              {groupContent}
            </Flow>
          ) : (
            <TabsRoot value={category} onValueChange={next => { setCategory(next); if (next !== 'all') setSearch(''); }} dir={direction} className="vf-docs-studio-inspector">
              <TabsList aria-label="Configuration categories" className="vf-docs-studio-tabs">
                {categories.map(group => <TabsTab key={group.id} value={group.id} disabled={!ready}>{group.label}</TabsTab>)}
              </TabsList>
              {categories.map(group => <TabsPanel key={group.id} value={group.id}>
                {category === group.id && <Flow gap="md">{groupContent}</Flow>}
              </TabsPanel>)}
            </TabsRoot>
          )}
        </Flow>
      ) : sections.length ? (
        <Flow gap="md">
          {sections.map(section => <Flow as="fieldset" key={section.label} gap="sm" className="vf-docs-playground-options">
            <legend><Text as="span" variant="body-sm" tone="secondary">{section.label}</Text></legend>
            <AutoGrid minItemSize="11rem" gap="sm">{renderFields(visible.filter(field => section.keys.includes(field.key)))}</AutoGrid>
          </Flow>)}
        </Flow>
      ) : (
        <Flow gap="md">
          <AutoGrid minItemSize="16rem" gap="md" className="vf-docs-playground-properties">{renderFields(visible.filter(field => field.kind !== 'boolean'))}</AutoGrid>
          {booleanFields.length > 0 && <Flow as="fieldset" gap="xs" className="vf-docs-playground-options">
            <legend><Text as="span" variant="body-sm" tone="secondary">Options</Text></legend>
            <AutoGrid minItemSize="11rem" gap="sm">{renderFields(booleanFields)}</AutoGrid>
          </Flow>}
        </Flow>
      )}
      {!studio && presets.length > 0 && <Flow direction="inline" wrap="wrap" gap="xs" align="center">
        <Text as="span" variant="body-sm" tone="secondary">Presets</Text>
        {presets.map(preset => <Button key={preset.label} type="button" size="sm" variant="secondary" disabled={!ready}
          onClick={() => restore(preset.values)}>{preset.label}</Button>)}
      </Flow>}
    </Flow>
  );
}
