import { createElement as h, useEffect, useId, useRef, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { ThemeScope } from '@vyrnforge/react';
import { savedTheme, themeDefinitions } from './react-theme-authoring.mjs';
import { DraftPreviewScope } from './react-theme-studio.mjs';
import { Link } from '@vyrnforge/react/link';
import { ComponentMeasurements } from './react-component-measurements.mjs';
import { StudioStateProvider, useStudioConfiguration, useStudioActions, useStudioInteraction } from './src/react/features/developer-studio/state/StudioStateProvider.tsx';
import { PropertyInspector } from './src/react/features/developer-studio/components/PropertyInspector.tsx';
import { SourcePanel } from './src/react/features/developer-studio/components/SourcePanel.tsx';
import { EventInspector } from './src/react/features/developer-studio/components/EventInspector.tsx';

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
export function ComponentPlayground(props) {
  const { adapter, measurements, previewFirst = false, developerStudio = false } = props;
  const hasPresentations = previewFirst && adapter.presets?.some(preset => preset.kind === 'presentation');
  const initialPreset = measurements && !hasPresentations && !developerStudio ? adapter.measurementPreset : null;
  return h(StudioStateProvider, { fields: adapter.fields, initialValues: initialPreset?.values, initialScenario: initialPreset?.label, markCustom: developerStudio },
    h(PlaygroundView, props));
}

function PlaygroundView({ adapter, title, measurements, componentRelations, relatedLinks = {}, previewFirst = false, developerStudio = false }) {
  const id = useId();
  const presentationPresets = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind === 'presentation') : [];
  const scenarioPresets = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind !== 'presentation') : (adapter.presets ?? []);
  const { config, revision, scenario } = useStudioConfiguration();
  const { update, restore } = useStudioActions();
  const { report } = useStudioInteraction();
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState(null);
  const [themeMode, setThemeMode] = useState('default');
  const [themeNotice, setThemeNotice] = useState('');
  const [previewWidth, setPreviewWidth] = useState('fluid');
  const [previewDensity, setPreviewDensity] = useState('inherit');
  const [previewTheme, setPreviewTheme] = useState('inherit');
  const [previewDirection, setPreviewDirection] = useState('inherit');
  const [documentDirection, setDocumentDirection] = useState('ltr');
  const previewRegion = useRef(null);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    if (!adapter.studio) return;
    const sync = () => setDocumentDirection(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    return () => observer.disconnect();
  }, [adapter.studio]);
  const theme = draft && themeMode !== 'default' ? themeDefinitions(draft)[themeMode].theme : null;
  function reloadTheme() {
    try { const next = savedTheme(window.localStorage); setDraft(next); setThemeMode(next ? 'light' : 'default'); setThemeNotice(next ? 'Loaded ' + next.name : 'Save a local draft in Theme Studio first.'); }
    catch (error) { setThemeNotice('Unable to load theme: ' + error.message); }
  }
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
      h(PropertyInspector, { fields: adapter.fields, sections: adapter.sections, presets: adapter.presets, studio: adapter.studio,
        developerStudio, previewFirst, ready, direction: documentDirection, themeControls }))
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
    !developerStudio && componentRelations ? h(ComponentRelationships, { relations: componentRelations, links: relatedLinks, id: id + '-relationships' }) : null,
    h(SourcePanel, { generateSource: adapter.source, companionSource: adapter.companionSource, developerStudio, ready }),
    developerStudio && componentRelations?.length ? h(ComponentRelationships, { relations: componentRelations, links: relatedLinks, id: id + '-relationships' }) : null,
    adapter.studio ? h(EventInspector, { ready }) : null);
}
