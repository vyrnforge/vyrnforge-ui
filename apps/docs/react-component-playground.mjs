import { createElement as h, useEffect, useId, useRef, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { Radio } from '@vyrnforge/react/radio';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { CodeBlock } from '@vyrnforge/react/code';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { ThemeScope } from '@vyrnforge/react';
import { defaultsFor, changeConfiguration, normalizeConfiguration, configurationGroups } from './playground-config.mjs';
import { savedTheme, themeDefinitions } from './react-theme-authoring.mjs';
import { DraftPreviewScope } from './react-theme-studio.mjs';
import { Link } from '@vyrnforge/react/link';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { Icon } from '@vyrnforge/react/icon';
import { copyIcon } from '@vyrnforge/icons/copy';
import { ComponentMeasurements } from './react-component-measurements.mjs';

function ComponentRelationships({ relations, links, id }) {
  return h(Flow, { as: 'section', className: 'vf-docs-component-relationships', gap: 'sm', id, 'aria-label': 'Component relationships' },
    h(Text, { as: 'h3', variant: 'heading-sm' }, 'Component relationships'),
    relations.length ? h(Flow, { gap: 'sm' },
      h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Reused library components and patterns in this implementation.'),
      h(AutoGrid, { as: 'ul', minItemSize: '12rem', gap: 'sm', className: 'vf-docs-component-relationship-list' }, ...relations.map(relation =>
        h(Flow, { as: 'li', key: relation.target, gap: 'xs' },
          links[relation.target] ? h(Link, { href: links[relation.target] }, relation.label) : h(Text, { as: 'span' }, relation.label),
          h(Text, { variant: 'body-sm', tone: 'secondary' }, relation.target.startsWith('pattern:') ? 'Reusable pattern' : 'Reused component'))))) :
      h(Text, { variant: 'body-sm', tone: 'secondary' }, 'No direct references to other VyrnForge components were resolved.'));
}

function ConfigurationField({ field, config, update, disabled }) {
  const id = useId();
  const value = config[field.key];
  const locked = disabled || (field.available && !field.available(config));
  const description = field.description
    ? h(Text, { id: id + '-description', variant: 'body-sm' }, field.description) : null;
  const common = { id, disabled: locked, 'aria-describedby': description ? id + '-description' : undefined };
  if (field.kind === 'boolean') return h(Flow, { gap: 'xs' },
    h(Flow, { as: 'label', direction: 'inline', gap: 'xs', align: 'center' },
      h(Checkbox, { ...common, checked: value, onChange: e => update(field.key, e.currentTarget.checked) }),
      h(Text, { as: 'span' }, field.label)), description);
  // Use the public native-radio-backed segmented control for short, mutually exclusive choices.
  // Longer labels retain radios/selects instead of squeezing text into tiny segments.
  if (field.kind === 'choice' && field.options.length <= 3 && field.options.every(option => option.label.length <= 10)) {
    return h(Flow, { gap: 'xs', className: 'vf-docs-playground-field' },
      h(Text, { as: 'span', id: id + '-label', variant: 'body-sm' }, field.label),
      h(SegmentedControlRoot, { value, name: id, 'aria-labelledby': id + '-label',
        'aria-describedby': common['aria-describedby'], onValueChange: next => update(field.key, next) },
        ...field.options.map(option => h(SegmentedControlItem, { key: option.value, value: option.value, disabled: locked }, option.label))),
      description);
  }
  if (field.kind === 'choice' && field.options.length <= 4) return h(Flow, {
    as: 'fieldset', gap: 'xs', disabled: locked, className: 'vf-docs-playground-field',
    'aria-describedby': common['aria-describedby'],
    style: { border: 0, margin: 0, padding: 0, minInlineSize: 0 },
  }, h('legend', null, h(Text, { as: 'span', variant: 'body-sm' }, field.label)),
  h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'sm', align: 'center' },
    ...field.options.map(option => h(Flow, { as: 'label', key: option.value, direction: 'inline', gap: 'xs', align: 'center' },
      h(Radio, { name: id, value: option.value, checked: value === option.value,
        onChange: () => update(field.key, option.value) }),
      h(Text, { as: 'span', variant: 'body-sm' }, option.label)))), description);
  return h(Flow, { gap: 'xs', className: 'vf-docs-playground-field' },
    h('label', { htmlFor: id }, h(Text, { as: 'span', variant: 'body-sm' }, field.label)),
    field.kind === 'choice'
      ? h(NativeSelect, { ...common, value, onChange: e => update(field.key, e.currentTarget.value) },
          ...field.options.map(option => h('option', { key: option.value, value: option.value }, option.label)))
      : h(Input, { ...common, type: field.kind === 'number' ? 'number' : 'text', value,
          min: field.min, max: field.maxFor ? Math.min(field.max ?? Infinity, field.maxFor(config)) : field.max, step: field.step,
          onChange: e => {
            const next = field.kind === 'number' ? e.currentTarget.valueAsNumber : e.currentTarget.value;
            if (field.kind !== 'number' || Number.isFinite(next)) update(field.key, next);
          } }), description);
}

/**
 * React presentation only. Adapters own real component props, behavior and usage source.
 * This is deliberately not a public component or a live code evaluator.
 * @typedef {import('./playground-config.mjs').Configuration} Configuration
 * @typedef {{fields: readonly import('./playground-config.mjs').Field[],
 *   presets?: readonly import('./playground-config.mjs').Preset[],
 *   studio?: boolean,
 *   measurementPreset?: import('./playground-config.mjs').Preset,
 *   canvas?: 'wide',
 *   companionSource?: string,
 *   sections?: readonly { label: string, keys: readonly string[] }[],
 *   Preview: import('react').ComponentType<{config: Configuration, update: (key: string, value: string | boolean | number) => void, report?: (name: string, payload?: Record<string, unknown>) => void}>,
 *   source: (config: Configuration) => string}} Adapter
 * @param {{adapter: Adapter, title: string, measurements?: object | null, componentRelations?: {target: string, label: string, ports: string[]}[] | null, relatedLinks?: Record<string, string>, previewFirst?: boolean, developerStudio?: boolean}} props
 */
export function ComponentPlayground({ adapter, title, measurements, componentRelations, relatedLinks = {}, previewFirst = false, developerStudio = false }) {
  const id = useId();
  const presentationPresets = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind === 'presentation') : [];
  const scenarioPresets = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind !== 'presentation') : (adapter.presets ?? []);
  const initialPreset = measurements && !presentationPresets.length && !developerStudio ? adapter.measurementPreset : null;
  const [config, setConfig] = useState(() => normalizeConfiguration(adapter.fields, { ...defaultsFor(adapter.fields), ...initialPreset?.values }));
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [draft, setDraft] = useState(null);
  const [themeMode, setThemeMode] = useState('default');
  const [themeNotice, setThemeNotice] = useState('');
  const [category, setCategory] = useState(() => adapter.fields.length <= 7 ? 'all' : 'group-0');
  const [search, setSearch] = useState('');
  const [previewWidth, setPreviewWidth] = useState('fluid');
  const [previewDensity, setPreviewDensity] = useState('inherit');
  const [previewTheme, setPreviewTheme] = useState('inherit');
  const [previewDirection, setPreviewDirection] = useState('inherit');
  const [documentDirection, setDocumentDirection] = useState('ltr');
  const [events, setEvents] = useState([]);
  const [scenario, setScenario] = useState(initialPreset?.label ?? 'Default');
  const nextEvent = useRef(0);
  const previewRegion = useRef(null);
  const sourceRegion = useRef(null);
  const cssRegion = useRef(null);
  const copyRequest = useRef(0);
  useEffect(() => { setReady(true); return () => { copyRequest.current++; }; }, []);
  useEffect(() => {
    if (!adapter.studio) return;
    const sync = () => setDocumentDirection(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    return () => observer.disconnect();
  }, [adapter.studio]);
  const source = adapter.source(config);
  const groups = adapter.studio ? configurationGroups(adapter.fields, adapter.sections ?? []) : [];
  function report(name, payload) {
    const entry = { id: ++nextEvent.current, name, payload };
    setEvents(old => [...old.slice(-11), entry]);
  }
  const theme = draft && themeMode !== 'default' ? themeDefinitions(draft)[themeMode].theme : null;
  function reloadTheme() {
    try { const next = savedTheme(window.localStorage); setDraft(next); setThemeMode(next ? 'light' : 'default'); setThemeNotice(next ? 'Loaded ' + next.name : 'Save a local draft in Theme Studio first.'); }
    catch (error) { setThemeNotice('Unable to load theme: ' + error.message); }
  }
  function update(key, value) {
    copyRequest.current++;
    setFeedback('');
    if (developerStudio) setScenario('Custom');
    setConfig(current => changeConfiguration(adapter.fields, current, { [key]: value }));
  }
  function restore(values = {}, name = 'Default') {
    setScenario(name);
    setEvents([]);
    setSearch('');
    copyRequest.current++;
    setFeedback('');
    setConfig(normalizeConfiguration(adapter.fields, { ...defaultsFor(adapter.fields), ...values }));
    setRevision(current => current + 1);
  }
  async function copy(isCss = false) {
    const request = ++copyRequest.current;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(isCss ? adapter.companionSource : source);
      if (request === copyRequest.current) setFeedback(isCss ? 'Companion CSS copied.' : 'React usage copied.');
    } catch {
      if (request !== copyRequest.current) return;
      const region = isCss ? cssRegion.current : sourceRegion.current;
      region?.focus();
      const selection = window.getSelection();
      if (region && selection) {
        const range = document.createRange();
        range.selectNodeContents(region);
        selection.removeAllRanges();
        selection.addRange(range);
        setFeedback('Source selected. Use your device copy command.');
      } else setFeedback('Clipboard unavailable. Select and copy the source manually.');
    }
  }
  const visibleFields = adapter.fields.filter(field => !field.hideWhenUnavailable || !field.available || field.available(config));
  const properties = visibleFields.filter(field => field.kind !== 'boolean');
  const options = visibleFields.filter(field => field.kind === 'boolean');
  const field = definition => h(ConfigurationField, {
    key: definition.key, field: definition, config, update, disabled: !ready,
  });
  const match = definition => !search.trim() || (definition.label + ' ' + definition.key + ' ' + (definition.description ?? '')).toLowerCase().includes(search.trim().toLowerCase());
  const groupView = group => {
    const definitions = visibleFields.filter(definition => group.keys.includes(definition.key) && match(definition));
    return definitions.length ? h(Flow, { as: 'fieldset', gap: 'sm', key: group.id, className: 'vf-docs-playground-options' },
      h('legend', null, h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, group.label)),
      h(AutoGrid, { minItemSize: developerStudio ? '14rem' : '20rem', gap: 'md' }, ...definitions.map(field))) : null;
  };
  const activeGroups = (category === 'all' ? groups : groups.filter(group => group.id === category)).map(groupView).filter(Boolean);
  const scenarioButtons = scenarioPresets.length ? h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'xs', align: 'center' },
    ...scenarioPresets.map(preset => h(Button, { key: preset.label, type: 'button', variant: scenario === preset.label ? 'primary' : 'secondary', size: 'sm',
      disabled: !ready, onClick: () => restore(preset.values, preset.label) }, preset.label))) : null;
  const previewContent = h(Flow, { 'data-vf-docs-specimen-content':'', gap: 'sm', align: 'center', justify: 'center', style: { inlineSize: '100%' } },
    h(adapter.Preview, { key: revision, config, update: adapter.studio ? (key, value) => { report('Preview value changed', { property: key }); update(key, value); } : update, report: adapter.studio ? report : undefined }));
  const canvas = h(DraftPreviewScope, { theme, className: 'vf-docs-playground-canvas', ...(measurements ? {role:'region','aria-label':title+' specimen canvas',tabIndex:0}: {}) }, previewContent);
  const previewSection = h(Flow, { as: 'section', ref: previewRegion, className: 'vf-docs-component-playground-preview',
        gap: 'sm', 'aria-label': title + ' preview' },
        previewFirst && measurements ? null : h(Text, { as: 'h3', variant: 'body-sm', ...(measurements
          ? { style: { color: 'var(--vf-docs-measurement-canvas-fg, var(--vf-color-text))' } }
          : { tone: 'secondary' }) }, 'Preview'),
        adapter.studio ? h(ThemeScope, { theme: previewTheme === 'inherit' ? undefined : previewTheme,
          dir: previewDirection === 'inherit' ? undefined : previewDirection, 'data-vf-density': previewDensity === 'inherit' ? undefined : previewDensity, className: 'vf-docs-studio-viewport',
          style: { inlineSize: previewWidth === 'fluid' ? '100%' : previewWidth + 'px' } }, canvas) : canvas);
  const environmentControls = h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', gap: 'sm' },
        h(NativeSelect, { 'aria-label': 'Preview width', value: previewWidth, disabled: !ready, onChange: event => setPreviewWidth(event.currentTarget.value) },
          ...[['fluid','Responsive width'],['320','Up to 320 px'],['480','Up to 480 px'],['768','Up to 768 px'], ...(adapter.canvas === 'wide' ? [['1024','Up to 1024 px']] : [])].map(([value, label]) => h('option', { key: value, value }, label))),
        h(NativeSelect, { 'aria-label': 'Preview appearance', value: previewTheme, disabled: !ready || Boolean(theme), onChange: event => setPreviewTheme(event.currentTarget.value) },
          ...[['inherit','Page appearance'],['light','Light preview'],['dark','Dark preview']].map(([value,label]) => h('option',{ key:value,value },label))),
        h(NativeSelect, { 'aria-label': 'Preview direction', value: !developerStudio && adapter.fields.some(f => f.key === 'direction') ? config.direction : previewDirection, disabled: !ready,
          onChange: event => !developerStudio && adapter.fields.some(f => f.key === 'direction') ? update('direction', event.currentTarget.value) : setPreviewDirection(event.currentTarget.value) },
          ...[...(!developerStudio && adapter.fields.some(f => f.key === 'direction') ? [] : [['inherit','Page direction']]),['ltr','Left to right'],['rtl','Right to left']].map(([value,label]) => h('option',{key:value,value},label))),
        developerStudio ? h(NativeSelect, { 'aria-label': 'Preview density', value: previewDensity, disabled: !ready, onChange: event => setPreviewDensity(event.currentTarget.value) },
          ...[['inherit','Page density'],['comfortable','Comfortable'],['compact','Compact']].map(([value,label]) => h('option', {key:value,value},label))) : null);
  const themeControls = [h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', gap: 'xs' },
          h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !ready, onClick: reloadTheme }, 'Load Studio theme'),
          draft ? h(NativeSelect, { 'aria-label': 'Playground theme', value: themeMode, onChange: e => setThemeMode(e.target.value) }, ...[['default','Documentation theme'],['light','Saved light'],['dark','Saved dark']].map(([value, label]) => h('option', { key: value, value }, label))) : null),
        themeNotice ? h(Text, { as: 'p', variant: 'body-sm', role: 'status' }, themeNotice) : null];
  const workspace = [
    measurements ? h(ComponentMeasurements, { model: measurements, title, adapter, previewRegion, config, update, ready, direction: documentDirection, previewFirst,
      environment: JSON.stringify([config, revision, previewTheme, previewDirection, previewWidth, previewDensity, themeMode, theme]) }, previewSection) : null,
    adapter.studio ? h(Flow, { gap: 'sm', className: 'vf-docs-studio-toolbar' },
      developerStudio ? null : h(Flow, { direction: 'inline', align: 'center', wrap: 'wrap', justify: 'space-between', gap: 'xs' },
        h(Text, { as: 'h3', variant: 'heading-sm' }, 'Scenarios'),
        h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Loaded: ' + scenario)),
      developerStudio ? h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', justify: 'space-between', gap: 'xs', className: 'vf-docs-review-tools' },
        scenarioPresets.length ? h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', gap: 'sm' },
          h('label', { htmlFor: id + '-scenario' }, h(Text, { as: 'span', variant: 'body-sm' }, 'Scenario')),
          h(NativeSelect, { id: id + '-scenario', value: scenarioPresets.some(preset => preset.label === scenario) ? scenario : '', disabled: !ready, onChange: event => { const preset = scenarioPresets.find(entry => entry.label === event.currentTarget.value); if (preset) restore(preset.values, preset.label); else restore(); } },
            h('option', { value: '' }, scenario === 'Custom' ? 'Custom configuration' : presentationPresets.some(p => p.label === scenario) ? scenario : 'Default configuration'),
            ...scenarioPresets.map(preset => h('option', { key: preset.label, value: preset.label }, preset.label)))) : null,
        h('details', { className: 'vf-docs-playground-preview-settings vf-docs-review-environment' },
          h('summary', null, 'Preview settings' + ([previewWidth !== 'fluid', previewTheme !== 'inherit', previewDirection !== 'inherit', previewDensity !== 'inherit', Boolean(theme)].some(Boolean) ? ' (modified)' : '')),
          h(Flow, { gap: 'sm' }, environmentControls, ...themeControls)))
      : scenarioButtons,
      developerStudio ? null : previewFirst ? h('details', { className: 'vf-docs-playground-preview-settings' },
        h('summary', null, 'Preview settings'),
        h(Flow, { gap: 'sm' }, environmentControls, ...themeControls))
        : environmentControls) : null,
    h('div', { className: 'vf-docs-playground-workbench' },
      measurements ? null : previewSection,
      h(Flow, { as: 'section', className: 'vf-docs-playground-configuration', gap: 'md', 'aria-labelledby': id + '-config' },
        h(Flow, { direction: 'inline', align: 'center', justify: 'space-between', wrap: 'wrap', gap: 'xs' },
          h(Text, { as: 'h3', id: id + '-config', variant: 'heading-sm' }, developerStudio ? 'Properties' : 'Configuration'),
          h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: !ready,
            onClick: () => restore(), 'aria-label': 'Reset playground' }, 'Reset')),
        ...(previewFirst ? [] : themeControls),
        adapter.studio ? h(Flow, { gap: 'sm' },
          h(Input, { type: 'search', 'aria-label': 'Find properties', placeholder: 'Find a property…', value: search, disabled: !ready,
            onChange: event => { setSearch(event.currentTarget.value); setCategory('all'); } }),
          developerStudio ? h(Flow, { gap: 'sm' },
            h('label', { htmlFor: id + '-category' }, h(Text, { as: 'span', variant: 'body-sm' }, 'Property group')),
            h(NativeSelect, { id: id + '-category', value: category, disabled: !ready, onChange: event => { setCategory(event.currentTarget.value); setSearch(''); } },
              ...[...groups, { id: 'all', label: 'All properties' }].map(group => h('option', { key: group.id, value: group.id }, group.label))),
            ...(activeGroups.length ? activeGroups : [h(Text, { key:'empty', variant:'body-sm' }, 'No matching properties for this configuration.')]))
          : h(TabsRoot, { value: category, onValueChange: next => { setCategory(next); if (next !== 'all') setSearch(''); }, dir: documentDirection, className: 'vf-docs-studio-inspector' },
            h(TabsList, { 'aria-label': 'Configuration categories', className: 'vf-docs-studio-tabs' },
              ...[...groups, { id: 'all', label: 'All properties' }].map(group => h(TabsTab, { key: group.id, value: group.id, disabled: !ready }, group.label))),
            ...[...groups, { id: 'all', label: 'All properties' }].map(group => h(TabsPanel, { key: group.id, value: group.id },
              category === group.id ? h(Flow, { gap: 'md' },
                ...(activeGroups.length ? activeGroups : [h(Text, { key:'empty', variant:'body-sm' }, 'No matching properties for this configuration.')])) : null)))) :
        adapter.sections?.length ? h(Flow, { gap: 'md' },
          ...adapter.sections.map(section => h(Flow, { as: 'fieldset', key: section.label, gap: 'sm', className: 'vf-docs-playground-options' },
            h('legend', null, h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, section.label)),
            h(AutoGrid, { minItemSize: '11rem', gap: 'sm' }, ...visibleFields.filter(definition => section.keys.includes(definition.key)).map(field))))) :
          h(Flow, { gap: 'md' },
            h(AutoGrid, { minItemSize: '16rem', gap: 'md', className: 'vf-docs-playground-properties' }, ...properties.map(field)),
            options.length ? h(Flow, { as: 'fieldset', gap: 'xs', className: 'vf-docs-playground-options' },
              h('legend', null, h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, 'Options')),
              h(AutoGrid, { minItemSize: '11rem', gap: 'sm' }, ...options.map(field))) : null),
        !adapter.studio && adapter.presets?.length ? h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'xs', align: 'center' },
          h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, 'Presets'),
          ...adapter.presets.map(preset => h(Button, { key: preset.label, type: 'button', variant: 'secondary', size: 'sm',
            disabled: !ready, onClick: () => restore(preset.values) }, preset.label))) : null))
  ];
  return h('div', { className: 'vf-docs-playground', ...(developerStudio ? {'data-vf-docs-developer-studio':''} : {}), ...(previewFirst ? {'data-vf-docs-preview-first':''} : {}), ...(measurements ? {'data-vf-docs-has-measurement':''} : {}), 'data-vf-docs-component-playground': title, ...(adapter.studio ? { 'data-vf-docs-component-studio': '' } : {}), 'data-vf-docs-playground-canvas-size': adapter.canvas },
    developerStudio ? h(Flow, { as: 'header', gap: 'xs', className: 'vf-docs-developer-studio-header' },
      h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Developer Studio / React'),
      h(Text, { as: 'h3', variant: 'heading-md' }, title),
      h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Live preview · Public React API · Generated usage')) : null,
    presentationPresets.length ? h(Flow, { gap: 'xs', className: 'vf-docs-presentation-presets' },
      h(Text, { as: 'span', variant: 'label-md', id: id + '-presentations' }, developerStudio ? 'Presentation' : 'Try a presentation'),
      h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'xs', role: 'group', 'aria-labelledby': id + '-presentations' },
        ...presentationPresets.map(preset => h(Button, { key: preset.label, type: 'button', size: 'sm',
          variant: developerStudio && scenario === preset.label ? 'primary' : 'secondary', 'aria-pressed': developerStudio ? scenario === preset.label : undefined, disabled: !ready, onClick: () => restore(preset.values, preset.label) }, preset.label))),
      developerStudio ? null : h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Presets replace the current configuration.')) : null,
    ...(previewFirst ? [h('div', { className: 'vf-docs-preview-workspace' }, ...(developerStudio ? [workspace[1], workspace[0], workspace[2]] : workspace))] : workspace),
    !developerStudio && componentRelations?.length ? h(ComponentRelationships, { relations: componentRelations, links: relatedLinks, id: id + '-relationships' }) : null,
    h(Flow, { as: 'section', className: 'vf-docs-playground-source', gap: 'sm', 'aria-labelledby': id + '-source' },
      h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', justify: 'space-between', gap: 'xs' },
        h(Text, { as: 'h3', id: id + '-source', variant: 'heading-sm' }, 'React usage'),
        developerStudio ? h(TooltipRoot, { placement: 'bottom' },
          h(TooltipTrigger, null, h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !ready, onClick: () => copy(), 'aria-label': 'Copy code' }, h(Icon, { icon: copyIcon }), 'Copy code')),
          h(TooltipContent, null, 'Copy generated React usage for the current configuration.'))
          : h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !ready, onClick: () => copy(),
          'aria-label': 'Copy code' }, 'Copy code')),
      h('div', { role: 'region', 'aria-label': 'Generated React usage' },
        h(CodeBlock, { ref: sourceRegion, tabIndex: 0, dir: 'ltr', 'aria-label': 'React source code' }, source)),
      adapter.companionSource ? h('details', { className: 'vf-docs-source-disclosure' },
        h('summary', null, 'View companion CSS (example.css)'),
        h(Button, { type:'button', size:'sm', variant:'secondary', disabled:!ready, onClick:() => copy(true) }, 'Copy CSS'),
        h(CodeBlock, { ref:cssRegion, tabIndex:0, dir:'ltr', 'aria-label':'Companion CSS source' }, adapter.companionSource)) : null,
      h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, feedback)),
    developerStudio && componentRelations ? h(ComponentRelationships, { relations: componentRelations, links: relatedLinks, id: id + '-relationships' }) : null,
    adapter.studio ? h('details', { className: 'vf-docs-studio-events' },
      h('summary', null, 'Interaction inspector'),
      h(Flow, { gap: 'sm' },
        h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Recent observed preview interactions (last 12). Input contents are not recorded. Not every public event is instrumented.'),
        h(Button, { type:'button', size:'sm', variant:'ghost', disabled:!ready || !events.length, onClick: () => setEvents([]) }, 'Clear events'),
        events.length ? h(Flow, { as:'ol', gap:'xs', 'aria-label':'Preview events' }, ...events.map(event => h('li', { key:event.id }, h(Text, { as:'span', variant:'body-sm' }, event.name + (event.payload ? ' ' + JSON.stringify(event.payload) : ''))))) : h(Text, { variant:'body-sm' }, 'Interact with the preview to see callbacks.'))) : null);
}
