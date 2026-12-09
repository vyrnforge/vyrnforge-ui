import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import { Button } from '@vyrnforge/react/button';
import { Link } from '@vyrnforge/react/link';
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
  compact?: boolean;
  ownedFields?: readonly string[];
  quickFields?: readonly Field[];
  quickId?: string;
  previewFirst: boolean;
  ready: boolean;
  direction: 'ltr' | 'rtl';
  themeControls?: ReactNode;
  openPlayground?: (() => void) | undefined;
}

export function PropertyInspector({ fields, sections = [], presets = [], studio, developerStudio, compact = false, ownedFields = [], quickFields = [], quickId, previewFirst, ready, direction, themeControls, openPlayground }: PropertyInspectorProps) {
  const id = useId();
  const { config, revision } = useStudioConfiguration();
  const { restore } = useStudioActions();
  const quickKeys = new Set(quickFields.map(field => field.key));
  const ownedKeys = new Set(ownedFields);
  const direct = compact && developerStudio;
  const groups = (studio ? configurationGroups(fields, sections) : []).map(group => ({
    ...group, keys: group.keys.filter(key => !quickKeys.has(key)),
  })).filter(group => group.keys.length > 0);
  // The first two authored property groups are the compact starting view,
  // not a second component-specific field registry.
  const essentials = compact && developerStudio && groups.length > 1 && fields.some(field => field.visual)
    ? { id: 'essentials', label: 'Essentials', keys: groups.slice(0, 2).flatMap(group => group.keys) } : null;
  const categories = [...(essentials ? [essentials] : []), ...groups, { id: 'all', label: 'All properties', keys: [] }];
  const [category, setCategory] = useState(() => essentials ? 'essentials' : fields.length <= 7 ? 'all' : groups[0]?.id ?? 'all');
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(''), [revision]);
  const allVisible = fields.filter(field => !field.hideWhenUnavailable || !field.available || field.available(config));
  const visible = allVisible.filter(field => !quickKeys.has(field.key) && !ownedKeys.has(field.key));
  // Compact family members have a bounded set of fields. Show each applicable
  // editor exactly once, using authored group order, with no search/category
  // gate or duplicated help catalogue.
  const directGroups = groups.map(group => ({ ...group,
    items: group.keys.flatMap(key => visible.filter(field => field.key === key)) })).filter(group => group.items.length > 0);
  const match = (field: Field) => !search.trim() || (field.label + ' ' + field.key + ' ' + (field.description ?? '')).toLowerCase().includes(search.trim().toLowerCase());
  const compactEditors = developerStudio && fields.some(field => field.visual !== undefined);
  const renderFields = (items: readonly Field[]) => items.map(field => <PropertyField key={field.key} field={field} disabled={!ready} compactHelp={compactEditors} visualCards={compact && developerStudio} quietHelp={compact} />);
  const quickMatches = search.trim() ? allVisible.filter(field => quickKeys.has(field.key) && match(field)) : [];
  const activeGroups = (category === 'all' ? groups : category === 'essentials' && essentials ? [essentials] : groups.filter(group => group.id === category)).map(group => {
    const items = visible.filter(field => group.keys.includes(field.key) && match(field) &&
      !(compact && category === 'essentials' && field.key === 'presentation'));
    return items.length ? (
      <Flow as="fieldset" gap="sm" key={group.id} className={'vf-docs-playground-options' + (developerStudio && category !== 'all' ? ' vf-docs-review-group-single' : '')}>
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
    <NativeSelect id={id + '-category'} value={category} disabled={!ready}
      onChange={event => { setCategory(event.currentTarget.value); setSearch(''); }}>
      {categories.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
    </NativeSelect>
  </>;
  const searchInput = <Input type="search" aria-label="Find properties" placeholder="Find a property…" value={search} disabled={!ready}
    onChange={event => { setSearch(event.currentTarget.value); setCategory('all'); }} />;
  const booleanFields = visible.filter(field => field.kind === 'boolean');
  const matchingCount = visible.filter(field => match(field) && (category === 'all' || categories.some(group => group.id === category && group.keys.includes(field.key)))).length;
  return (
    <Flow as="section" className="vf-docs-playground-configuration" gap={developerStudio ? 'sm' : 'md'} aria-labelledby={id + '-config'}>
      <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs" className="vf-docs-studio-properties-heading">
        <Text as="h3" id={id + '-config'} variant="heading-sm">{developerStudio ? 'Properties' : 'Configuration'}</Text>
        {compactEditors ? <TooltipRoot><TooltipTrigger>
          <Button type="button" size="sm" variant="ghost" disabled={!ready} onClick={() => restore()} aria-label="Reset playground">Reset</Button>
        </TooltipTrigger><TooltipContent>Reset component properties to defaults</TooltipContent></TooltipRoot> :
        <Button type="button" size="sm" variant="ghost" disabled={!ready} onClick={() => restore()} aria-label="Reset playground">Reset</Button>}
      </Flow>
      {!previewFirst && themeControls}
      {direct ? <Flow gap="md" className="vf-docs-direct-properties" data-vf-docs-direct-properties="">
        {directGroups.map(group => <Flow as="fieldset" key={group.id} gap="sm" className="vf-docs-playground-options vf-docs-review-group-single">
          <legend><Text as="span" variant="label-md" tone="secondary">{group.label}</Text></legend>
          <AutoGrid minItemSize="14rem" gap="sm">{renderFields(group.items)}</AutoGrid>
        </Flow>)}
      </Flow> : studio ? (
        <Flow gap="sm">
          {!developerStudio && searchInput}
          {developerStudio ? (
            <Flow gap="sm" className={compact ? "vf-docs-compact-property-groups" : undefined}>
              {!compact && filter}
              {!compact && <Text as="p" variant="body-sm" tone="secondary" className="vf-docs-studio-property-count">{matchingCount} of {visible.length} inspector properties</Text>}
              {quickId && (quickMatches.length > 0 || (!compact && !search.trim() && quickFields.length > 0)) && <Text as="p" variant="body-sm" tone="secondary">
                <Link href={'#' + quickId} onClick={openPlayground}>{quickMatches.length ? quickMatches.map(field => field.label).join(', ') + ' in preview controls' : 'Size and state controls are beside the preview.'}</Link>
              </Text>}
              {groupContent}
              {compact && <details className="vf-docs-property-filters"><summary>Find or filter properties</summary>
                <Flow gap="xs">{filter}
                  <details className="vf-docs-inspector-help"><summary>Property help</summary>
                    <dl>{allVisible.filter(field => field.description).map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.description}</dd></div>)}</dl>
                  </details>
                </Flow>
              </details>}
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
