import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { studioSizePresentation } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import type { Configuration, Value } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
import type { MeasurementModel, Layers, Layer } from './types.ts';
import { overlayOptions } from './inspection.ts';

export function MeasurementControls({ adapter, config, update, ready }: {
  adapter: StudioAdapter; config: Configuration; update: (key: string, value: Value) => void; ready: boolean;
}) {
  const fields = (adapter.measurementControls?.(config) ?? []).map(key => adapter.fields.find(field => field.key === key))
    .filter(field => field && field.kind === 'choice' && (!field.available || field.available(config)));
  return <Flow direction="inline" wrap="wrap" align="center" gap="md" className="vf-docs-measurement-controls">
    {fields.map(field => field && <Flow key={field.key} direction="inline" wrap="wrap" gap="xs" role="group" aria-label={'Measurement ' + field.label}>
      {field.options?.map(option => {
        const size = field.visual === 'control-size' ? studioSizePresentation(option.value) : undefined;
        const label = size?.short ?? (option.label.length <= 3 ? option.label.toUpperCase() : option.label.charAt(0).toUpperCase() + option.label.slice(1));
        return <Button key={option.value} type="button" size="sm" variant={config[field.key] === option.value ? 'primary' : 'ghost'}
          aria-pressed={config[field.key] === option.value} aria-label={'Measurement ' + (size?.name ?? label)} title={size?.help} disabled={!ready} onClick={() => update(field.key, option.value)}>{label}</Button>;
      })}
    </Flow>)}
    {(adapter.measurementToggles?.(config) ?? []).map(toggle => <ToggleButton key={toggle.key} size="sm"
      pressed={config[toggle.key] === toggle.on} aria-label={toggle.accessibleLabel} disabled={!ready}
      onPressedChange={pressed => update(toggle.key, pressed ? toggle.on : toggle.off)}>{toggle.label}</ToggleButton>)}
  </Flow>;
}
export function MagnificationControls({ canZoom, zoom, appliedZoom, ready, setZoom }: { canZoom: boolean; zoom: string; appliedZoom: number; ready: boolean; setZoom: (value: string) => void }) {
  return <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="sm" className="vf-docs-measurement-magnification-controls">
    {canZoom && <Flow direction="inline" wrap="wrap" align="center" gap="xs" role="group" aria-label="Specimen magnification">
      {['1', '1.5', '2', '3', '4', 'fit'].map(value => <Button key={value} type="button" size="sm" variant={zoom === value ? 'primary' : 'ghost'}
        aria-pressed={zoom === value} aria-label={value === 'fit' ? 'Magnification fit' : 'Magnification ' + value + '×'}
        disabled={!ready || !canZoom} onClick={() => setZoom(value)}>{value === 'fit' ? 'Fit' : value + '×'}</Button>)}
    </Flow>}
    <Text variant="body-sm" tone="secondary" data-vf-docs-measurement-magnification={String(appliedZoom)}>Displayed at {appliedZoom}×{!canZoom ? ' · native layout' : zoom === 'fit' ? ' · automatic fit' : appliedZoom < Number(zoom) ? ' · fitted to canvas' : ''}</Text>
  </Flow>;
}
export function OverlayControls({ model, layers, ready, toggle }: { model: MeasurementModel; layers: Layers; ready: boolean; toggle: (key: Layer, checked: boolean) => void }) {
  return <Flow direction="inline" wrap="wrap" gap="sm" role="group" aria-label="Measurement overlays">
    {overlayOptions.filter(([key]) => model.content === 'inline' || model.overview?.some(note => note.kind === 'content') || key !== 'content').map(([key, label]) => <label key={key} className="vf-docs-measurement-layer-toggle" data-vf-docs-measurement-toggle={key}>
      <Checkbox checked={layers[key]} disabled={!ready} onChange={event => toggle(key, event.currentTarget.checked)} />
      <span>{key === 'content' && model.content !== 'inline' ? 'Content bounds' : label}</span>
    </label>)}
  </Flow>;
}
