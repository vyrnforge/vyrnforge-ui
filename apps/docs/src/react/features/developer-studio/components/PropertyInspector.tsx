import { DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react/disclosure';
import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import { Icon } from '@vyrnforge/react/icon';
import { undoIcon } from '@vyrnforge/icons/undo';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { Button } from '@vyrnforge/react/button';
import { Link } from '@vyrnforge/react/link';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { visibleConfigurationGroups } from '../../../../../playground-config.mjs';
import type { Field, Preset } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioSelector } from '../state/StudioStateProvider.tsx';
import { useVisibleFields } from '../state/field-state.ts';
import { PropertyField } from './PropertyField.tsx';

interface PropertyInspectorProps {
  fields: readonly Field[];
  sections?: readonly { label: string; keys: readonly string[] }[] | undefined;
  presets?: readonly Preset[] | undefined;
  studio?: boolean | undefined;
  developerStudio: boolean;
  compact?: boolean;
  compactPresets?: boolean;
  pinned?: boolean;
  ownedFields?: readonly string[];
  quickFields?: readonly Field[];
  quickId?: string;
  previewFirst: boolean;
  ready: boolean;
  direction: 'ltr' | 'rtl';
  themeControls?: ReactNode;
  openPlayground?: (() => void) | undefined;
}

export function PropertyInspector({ fields, sections = [], presets = [], studio, developerStudio, compact = false, compactPresets = false, pinned = false, ownedFields = [], quickFields = [], quickId, previewFirst, ready, direction, themeControls, openPlayground }: PropertyInspectorProps) {
  const id = useId();
  const revision = useStudioSelector(state => state.revision);
  const scenario = useStudioSelector(state => state.scenario);
  const { restore } = useStudioActions();
  const quickKeys = new Set(quickFields.map(field => field.key));
  const ownedKeys = new Set(ownedFields);
  const direct = compact && developerStudio;
  const allVisible = useVisibleFields(fields);
  const visible = allVisible.filter(field => !quickKeys.has(field.key) && !ownedKeys.has(field.key));
  // Both workspace modes use the same ordered, applicable group projection.
  const groups = studio || sections.length ? visibleConfigurationGroups(fields, sections, visible) : [];
  const categories = [...groups, { id: 'all', label: 'All properties', keys: [] }];
  const [category, setCategory] = useState(() => fields.length <= 7 ? 'all' : groups[0]?.id ?? 'all');
  const activeCategory = categories.some(group => group.id === category) ? category : 'all';
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(''), [revision]);
  useEffect(() => { if (category !== activeCategory) setCategory(activeCategory); }, [category, activeCategory]);
  const match = (field: Field) => !search.trim() || (field.label + ' ' + field.key + ' ' + (field.description ?? '')).toLowerCase().includes(search.trim().toLowerCase());
  const compactEditors = developerStudio && fields.some(field => field.visual !== undefined);
  const renderFields = (items: readonly Field[]) => items.map(field => <PropertyField key={field.key} field={field} pinned={pinned} disabled={!ready} compactHelp={compactEditors} visualCards={compact && developerStudio} quietHelp={compact} compactSize={compact} compactChoices={direct} immediate={direct && field.kind === 'boolean' && (pinned || ['loading', 'pressed', 'disabled'].includes(field.key))} />);
  const quickMatches = search.trim() ? allVisible.filter(field => quickKeys.has(field.key) && match(field)) : [];
  const activeGroups = (activeCategory === 'all' ? groups : groups.filter(group => group.id === activeCategory)).map(group => {
    const items = group.items.filter(match);
    return items.length ? (
      <Flow as="fieldset" gap="sm" key={group.id} className={'vf-docs-playground-options' + (developerStudio && activeCategory !== 'all' ? ' vf-docs-review-group-single' : '')}>
        <legend><Text as="span" variant="body-sm" tone="secondary">{group.label}</Text></legend>
        <AutoGrid minItemSize={developerStudio ? '14rem' : '20rem'} gap={developerStudio ? 'sm' : 'md'}>{renderFields(items)}</AutoGrid>
      </Flow>
    ) : null;
  }).filter(Boolean);
  const groupContent = activeGroups.length ? activeGroups : quickMatches.length ? null : <Text variant="body-sm">No matching properties for this configuration.</Text>;
  const filter = <>
    <Input type="search" aria-label="Find properties" placeholder="Find a property…" value={search} disabled={!ready}
      onChange={event => { setSearch(event.currentTarget.value); setCategory('all'); }} />
    <label htmlFor={id + '-category'}><Text as="span" variant="body-sm">Property group</Text></label>
    <NativeSelect id={id + '-category'} value={activeCategory} disabled={!ready}
      onChange={event => { setCategory(event.currentTarget.value); setSearch(''); }}>
      {categories.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
    </NativeSelect>
  </>;
  const searchInput = <Input type="search" aria-label="Find properties" placeholder="Find a property…" value={search} disabled={!ready}
    onChange={event => { setSearch(event.currentTarget.value); setCategory('all'); }} />;
  const booleanFields = visible.filter(field => field.kind === 'boolean');
  const matchingCount = visible.filter(field => match(field) && (activeCategory === 'all' || groups.some(group => group.id === activeCategory && group.keys.includes(field.key)))).length;
  return (
    <Flow as="section" className="vf-docs-playground-configuration" gap={developerStudio ? 'sm' : 'md'} aria-labelledby={id + '-config'}>
      <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs" className="vf-docs-studio-properties-heading">
        <Text as="h3" id={id + '-config'} variant="heading-sm">{developerStudio ? 'Properties' : 'Configuration'}</Text>
        {compactEditors ? <TooltipRoot><TooltipTrigger>
          <Button type="button" size="sm" variant="ghost" leading={pinned ? <Icon icon={undoIcon} /> : undefined} disabled={!ready} onClick={() => restore()} aria-label="Reset playground">Reset</Button>
        </TooltipTrigger><TooltipContent>Reset component properties to defaults</TooltipContent></TooltipRoot> :
        <Button type="button" size="sm" variant="ghost" disabled={!ready} onClick={() => restore()} aria-label="Reset playground">Reset</Button>}
      </Flow>
      {!previewFirst && themeControls}
      {direct ? <Flow gap="sm" className="vf-docs-direct-properties" data-vf-docs-direct-properties="">
        {compactPresets && presets.length > 0 && <Flow gap="xs">
          <label htmlFor={id + '-scenario'}><Text as="span" variant="body-sm">Scenario</Text></label>
          <NativeSelect id={id + '-scenario'} disabled={!ready}
            value={presets.some(preset => preset.label === scenario) ? scenario : scenario === 'Default' ? '' : '__custom'}
            onChange={event => { const preset = presets.find(entry => entry.label === event.currentTarget.value); if (preset) restore(preset.values, preset.label); else restore(); }}>
            {scenario !== 'Default' && !presets.some(preset => preset.label === scenario) && <option value="__custom" disabled>Custom configuration</option>}
            <option value="">Default configuration</option>
            {presets.map(preset => <option key={preset.label} value={preset.label}>{preset.label}</option>)}
          </NativeSelect>
        </Flow>}
        {groups.map(group => pinned ? <DisclosureRoot key={group.id} defaultOpen className="vf-studio-property-group">
          <DisclosureTrigger><Text variant="label-md">{group.label}</Text><Icon icon={chevronDownIcon} /></DisclosureTrigger>
          <DisclosurePanel><Flow gap="sm">{renderFields(group.items)}</Flow></DisclosurePanel>
        </DisclosureRoot> : <Flow as="fieldset" key={group.id} gap="sm" className="vf-docs-playground-options vf-docs-review-group-single">
          <legend><Text as="span" variant="label-md" tone="secondary">{group.label}</Text></legend>
          {renderFields(group.items)}
        </Flow>)}
      </Flow> : studio ? (
        <Flow gap="sm">
          {!developerStudio && searchInput}
          {developerStudio ? (
            <Flow gap="sm">
              {filter}
              <Text as="p" variant="body-sm" tone="secondary" className="vf-docs-studio-property-count">{matchingCount} of {visible.length} inspector properties</Text>
              {quickId && (quickMatches.length > 0 || (!search.trim() && quickFields.length > 0)) && <Text as="p" variant="body-sm" tone="secondary">
                <Link href={'#' + quickId} onClick={openPlayground}>{quickMatches.length ? quickMatches.map(field => field.label).join(', ') + ' in preview controls' : 'Size and state controls are beside the preview.'}</Link>
              </Text>}
              {groupContent}

            </Flow>
          ) : (
            <TabsRoot value={activeCategory} onValueChange={next => { setCategory(next); if (next !== 'all') setSearch(''); }} dir={direction} className="vf-docs-studio-inspector">
              <TabsList aria-label="Configuration categories" className="vf-docs-studio-tabs">
                {categories.map(group => <TabsTab key={group.id} value={group.id} disabled={!ready}>{group.label}</TabsTab>)}
              </TabsList>
              {categories.map(group => <TabsPanel key={group.id} value={group.id}>
                {activeCategory === group.id && <Flow gap="md">{groupContent}</Flow>}
              </TabsPanel>)}
            </TabsRoot>
          )}
        </Flow>
      ) : sections.length ? (
        <Flow gap="md">
          {groups.map(group => pinned ? <DisclosureRoot key={group.id} defaultOpen className="vf-studio-property-group">
          <DisclosureTrigger><Text variant="label-md">{group.label}</Text><Icon icon={chevronDownIcon} /></DisclosureTrigger>
          <DisclosurePanel><Flow gap="sm">{renderFields(group.items)}</Flow></DisclosurePanel>
        </DisclosureRoot> : <Flow as="fieldset" key={group.id} gap="sm" className="vf-docs-playground-options">
            <legend><Text as="span" variant="body-sm" tone="secondary">{group.label}</Text></legend>
            <AutoGrid minItemSize="11rem" gap="sm">{renderFields(group.items)}</AutoGrid>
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
