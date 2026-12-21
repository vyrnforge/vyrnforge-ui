import { useStudioWorkspace } from '../state/StudioWorkspace.ts';
import { sunIcon } from '@vyrnforge/icons/sun';
import { moonIcon } from '@vyrnforge/icons/moon';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { useId } from 'react';
import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Icon } from '@vyrnforge/react/icon';
import { refreshIcon } from '@vyrnforge/icons/refresh';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/react/popover';
import { VisualChoiceGroup } from '../fields/VisualChoiceField.tsx';
import { normalizeConfiguration, sameConfigurationValue } from '../../../../../playground-config.mjs';
import type { Field, Preset } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
import { useStudioSelector, useStudioActions } from '../state/StudioStateProvider.tsx';
import { useStudioEnvironment } from '../state/EnvironmentProvider.tsx';
import type { PreviewWidth, PreviewAppearance, PreviewDirection, PreviewDensity, SavedThemeMode } from '../state/EnvironmentProvider.tsx';

export function SavedThemeControls() {
  const env = useStudioEnvironment();
  return <>
    <Flow direction="inline" wrap="wrap" align="center" gap="xs">
      <Button type="button" size="sm" variant="secondary" disabled={!env.ready} onClick={env.reloadTheme}>Load Studio theme</Button>
      {env.draft && <NativeSelect aria-label="Playground theme" value={env.themeMode} onChange={event => env.setThemeMode(event.currentTarget.value as SavedThemeMode)}>
        <option value="default">Documentation theme</option><option value="light">Saved light</option><option value="dark">Saved dark</option>
      </NativeSelect>}
    </Flow>
    {env.themeNotice && <Text as="p" variant="body-sm" role="status">{env.themeNotice}</Text>}
  </>;
}

function EnvironmentControls({ adapter, developerStudio, omitQuick = false }: { adapter: StudioAdapter; developerStudio: boolean; omitQuick?: boolean }) {
  const env = useStudioEnvironment();
  const { update } = useStudioActions();
  const legacyDirection = !developerStudio && adapter.fields.some(field => field.key === 'direction');
  const direction = useStudioSelector(({config}) => legacyDirection ? String(config.direction) : '');
  return <Flow direction="inline" wrap="wrap" align="center" gap="sm">
    {!omitQuick && <><NativeSelect aria-label="Preview width" value={env.previewWidth} disabled={!env.ready} onChange={event => env.setPreviewWidth(event.currentTarget.value as PreviewWidth)}>
      <option value="fluid">Responsive width</option>
      <option value="320">Up to 320 px</option><option value="480">Up to 480 px</option><option value="768">Up to 768 px</option>
      {adapter.canvas === 'wide' && <option value="1024">Up to 1024 px</option>}
    </NativeSelect>
    <NativeSelect aria-label="Preview appearance" value={env.previewTheme} disabled={!env.ready || Boolean(env.theme)} onChange={event => env.setPreviewTheme(event.currentTarget.value as PreviewAppearance)}>
      <option value="inherit">Page appearance</option><option value="light">Light preview</option><option value="dark">Dark preview</option>
    </NativeSelect></>}
    {!omitQuick && <NativeSelect aria-label="Preview direction" value={legacyDirection ? direction : env.previewDirection} disabled={!env.ready}
      onChange={event => legacyDirection ? update('direction', event.currentTarget.value) : env.setPreviewDirection(event.currentTarget.value as PreviewDirection)}>
      {!legacyDirection && <option value="inherit">Page direction</option>}<option value="ltr">Left to right</option><option value="rtl">Right to left</option>
    </NativeSelect>}
    <NativeSelect aria-label="Preview density" value={env.previewDensity} disabled={!env.ready} onChange={event => env.setPreviewDensity(event.currentTarget.value as PreviewDensity)}>
      <option value="inherit">Page density</option><option value="comfortable">Comfortable</option><option value="compact">Compact</option>
    </NativeSelect>
  </Flow>;
}

interface ToolbarProps {
  adapter: StudioAdapter;
  developerStudio: boolean;
  previewFirst: boolean;
  presentations: readonly Preset[];
  scenarios: readonly Preset[];
  placement?: 'all' | 'preview' | 'settings';
  presentationPicker?: ReactNode;
  direct?: boolean;
}
export function StudioToolbar({ adapter, developerStudio, previewFirst, presentations, scenarios, placement = 'all', presentationPicker, direct = false }: ToolbarProps) {
  const pinned = useStudioWorkspace();
  const id = useId();
  const scenario = useStudioSelector(state => state.scenario);
  const { restore } = useStudioActions();
  const env = useStudioEnvironment();
  if (!adapter.studio) return null;
  // Preview environment is a workspace capability, not a component property.
  const visualTools = developerStudio && (direct || adapter.fields.some(field => field.visual !== undefined));
  const environment = <EnvironmentControls adapter={adapter} developerStudio={developerStudio} omitQuick={direct && visualTools} />;
  const modified = env.previewWidth !== 'fluid' || env.previewTheme !== 'inherit' || env.previewDirection !== 'inherit' || env.previewDensity !== 'inherit' || Boolean(env.theme);
  const scenarioControl = scenarios.length > 0 && <Flow direction="inline" wrap="wrap" align="center" gap="sm">
        <label htmlFor={id}><Text as="span" variant="body-sm">Scenario</Text></label>
        <NativeSelect id={id} value={scenarios.some(preset => preset.label === scenario) ? scenario : scenario === 'Default' ? '' : '__current'} disabled={!env.ready}
          onChange={event => { const preset = scenarios.find(entry => entry.label === event.currentTarget.value); if (preset) restore(preset.values, preset.label); else restore(); }}>
          {scenario !== 'Default' && !scenarios.some(preset => preset.label === scenario) && <option value="__current" disabled>{scenario === 'Custom' ? 'Custom configuration' : presentations.some(p => p.label === scenario) ? scenario : 'Current configuration'}</option>}
          <option value="">Default configuration</option>
          {scenarios.map(preset => <option key={preset.label} value={preset.label}>{preset.label}</option>)}
        </NativeSelect>
      </Flow>;
  const secondaryEnvironment = direct && placement === 'preview' && <Flow direction="inline" gap="xs" align="center" role="group" aria-label="Preview environment actions">
    <PopoverRoot placement="bottom-end">
      <PopoverTrigger data-vf-button="" data-vf-variant="ghost" data-vf-size="sm" data-vf-icon-only="" disabled={!env.ready} title="Preview settings" aria-label="Preview environment settings"><Icon icon={settingsIcon} /></PopoverTrigger>
      <PopoverContent aria-label="Preview environment settings" className="vf-docs-preview-environment-popover">
        <Flow gap="sm">
          <Text as="h3" variant="heading-sm">Preview environment</Text>
          {pinned && <>
            <label htmlFor={id + '-exact-width'}><Text variant="label-md">Viewport width</Text></label>
            <NativeSelect id={id + '-exact-width'} value={env.previewWidth} onChange={event => env.setPreviewWidth(event.currentTarget.value as PreviewWidth)}>
              <option value="fluid">Responsive</option>
              {['320','480','768','1024'].map(width => <option key={width} value={width}>{width} px</option>)}
            </NativeSelect>
          </>}
          <Text variant="label-md">Density</Text>
          {environment}
          <Text variant="label-md">Theme source</Text>
          <SavedThemeControls />
        </Flow>
      </PopoverContent>
    </PopoverRoot>
    <Button type="button" size="sm" variant="ghost" disabled={!env.ready || !modified} onClick={env.resetPreview} iconOnly title="Reset preview environment" aria-label="Reset preview environment"><Icon icon={refreshIcon} /></Button>
  </Flow>;
  const visualControls = visualTools && <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs" className="vf-docs-quick-preview-tools" data-vf-docs-compact-preview-tools={direct ? '' : undefined}>
        <VisualChoiceGroup kind="preview-width" label="Quick preview width" id={id + '-width'} value={env.previewWidth}
          options={pinned ? [
            {value:'fluid', label:'Responsive', tooltip:'Responsive width'},
            {value:'768', label:'768 px', tooltip:'Tablet (768 px)'},
            {value:'320', label:'320 px', tooltip:'Phone (320 px)'},
            ...(['480','1024'].includes(env.previewWidth) ? [{value:env.previewWidth,label:env.previewWidth + ' px'}] : []),
          ] : [{value:'fluid',label:'Responsive',tooltip:'Responsive width'}, {value:'320',label:'320 px'}, {value:'480',label:'480 px'}, {value:'768',label:'768 px'}, ...(direct || adapter.canvas === 'wide' ? [{value:'1024',label:'1024 px'}] : [])]}
          disabled={!env.ready} onValueChange={value => env.setPreviewWidth(value as PreviewWidth)} compact />
        {pinned ? <>
          <NativeSelect variant="plain" fieldSize="sm"
            leading={<Icon icon={env.previewTheme === 'dark' ? moonIcon : sunIcon} />}
            indicator={<Icon icon={chevronDownIcon} />} aria-label="Quick preview appearance" value={env.previewTheme} disabled={!env.ready || Boolean(env.theme)}
            onChange={event => env.setPreviewTheme(event.currentTarget.value as PreviewAppearance)}>
            <option value="inherit">Page</option><option value="light">Light</option><option value="dark">Dark</option>
          </NativeSelect>
          <NativeSelect variant="plain" fieldSize="sm" indicator={<Icon icon={chevronDownIcon} />} aria-label="Quick preview direction" value={env.previewDirection} disabled={!env.ready}
            onChange={event => env.setPreviewDirection(event.currentTarget.value as PreviewDirection)}>
            <option value="inherit">Auto</option><option value="ltr">LTR</option><option value="rtl">RTL</option>
          </NativeSelect>
        </> : <>
        <VisualChoiceGroup kind="preview-theme" label="Quick preview appearance" id={id + '-appearance'} value={env.previewTheme}
          options={[{value:'inherit',label:'Page appearance',tooltip:'Follow the documentation page theme'}, {value:'light',label:'Light preview'}, {value:'dark',label:'Dark preview'}]}
          disabled={!env.ready || Boolean(env.theme)} onValueChange={value => env.setPreviewTheme(value as PreviewAppearance)} compact />
        {direct && <VisualChoiceGroup kind="preview-direction" label="Quick preview direction" id={id + '-direction'} value={env.previewDirection}
          options={[{value:'inherit',label:'Page direction',tooltip:'Follow the page direction'}, {value:'ltr',label:'LTR',tooltip:'Left to right'}, {value:'rtl',label:'RTL',tooltip:'Right to left'}]}
          disabled={!env.ready} onValueChange={value => env.setPreviewDirection(value as PreviewDirection)} compact />}
        </>}
        {secondaryEnvironment}
      </Flow>;
  const status = <Flow direction="inline" align="center" wrap="wrap" gap="xs" className="vf-docs-studio-environment-status" aria-label="Preview environment">
        <Text as="span" variant="body-sm" tone="secondary">{env.theme ? 'Custom theme' : env.previewTheme === 'inherit' ? 'Page theme' : env.previewTheme === 'dark' ? 'Dark' : 'Light'}</Text>
        <Text as="span" variant="body-sm" tone="secondary">{env.previewWidth === 'fluid' ? 'Responsive' : env.previewWidth + ' px'}</Text>
        <Text as="span" variant="body-sm" tone="secondary">{(env.previewDirection === 'inherit' ? env.documentDirection : env.previewDirection).toUpperCase()}</Text>
        {env.previewDensity !== 'inherit' && <Text as="span" variant="body-sm" tone="secondary">{env.previewDensity}</Text>}
      </Flow>;
  if (developerStudio && placement === 'preview') return visualControls || null;
  if (developerStudio && placement === 'settings') return <details data-vf-docs-preview-options="" className="vf-docs-preview-options">
    <summary><Icon icon={settingsIcon} /> {direct ? 'Preview settings' : 'Presets & preview settings'}{modified ? ' (modified)' : ''}</summary>
    <Flow gap="sm" className="vf-docs-preview-options-body">
      {presentationPicker}
      {scenarioControl}
      {!direct && status}
      {environment}
      <SavedThemeControls />
    </Flow>
  </details>;
  return <Flow gap="sm" className="vf-docs-studio-toolbar">
    {developerStudio ? <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs" className="vf-docs-review-tools">
      {scenarioControl}
      {visualControls}
      {status}
      <details className="vf-docs-playground-preview-settings vf-docs-review-environment">
        <summary><Icon icon={settingsIcon} /> Preview settings{modified ? ' (modified)' : ''}</summary>
        <Flow gap="sm">{environment}<SavedThemeControls /></Flow>
      </details>
    </Flow> : <>
      <Flow direction="inline" align="center" wrap="wrap" justify="space-between" gap="xs">
        <Text as="h3" variant="heading-sm">Scenarios</Text><Text variant="body-sm" tone="secondary">Loaded: {scenario}</Text>
      </Flow>
      {scenarios.length > 0 && <Flow direction="inline" wrap="wrap" gap="xs" align="center">
        {scenarios.map(preset => <Button key={preset.label} type="button" variant={scenario === preset.label ? 'primary' : 'secondary'} size="sm"
          disabled={!env.ready} onClick={() => restore(preset.values, preset.label)}>{preset.label}</Button>)}
      </Flow>}
      {previewFirst ? <details className="vf-docs-playground-preview-settings">
        <summary>Preview settings</summary><Flow gap="sm">{environment}<SavedThemeControls /></Flow>
      </details> : environment}
    </>}
  </Flow>;
}

export function PresentationPicker({ presets, fields, developerStudio }: { presets: readonly Preset[]; fields: readonly Field[]; developerStudio: boolean }) {
  const id = useId();
  const active = useStudioSelector(({scenario,config}) => scenario === 'Default' ? presets.find(preset => {
    const normalized = normalizeConfiguration(fields, preset.values);
    return fields.every(field => sameConfigurationValue(normalized[field.key], config[field.key]));
  })?.label : scenario);
  const { restore } = useStudioActions();
  const { ready } = useStudioEnvironment();
  if (!presets.length) return null;
  return <Flow gap="xs" className="vf-docs-presentation-presets">
    <Text as="span" variant="label-md" id={id}>{developerStudio ? 'Presentation' : 'Try a presentation'}</Text>
    <Flow direction="inline" wrap="wrap" gap="xs" role="group" aria-labelledby={id} className="vf-docs-studio-presentation-options">
      {presets.map(preset => <Button key={preset.label} type="button" size="sm" variant={developerStudio ? 'ghost' : 'outline'} tone={active === preset.label ? 'accent' : 'neutral'}
        {...(developerStudio ? { 'aria-pressed': active === preset.label } : {})} disabled={!ready} onClick={() => restore(preset.values, preset.label)}>{preset.label}</Button>)}
    </Flow>
    {!developerStudio && <Text variant="body-sm" tone="secondary">Presets replace the current configuration.</Text>}
  </Flow>;
}
