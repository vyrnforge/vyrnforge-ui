import { useStudioWorkspace } from '../state/StudioWorkspace.ts';
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode, RefObject } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Icon } from '@vyrnforge/react/icon';
import { maximizeIcon } from '@vyrnforge/icons/maximize';
import type { Configuration, Value } from '../../../../../playground-config.mjs';
import { PreviewHeader } from '../components/PreviewHeader.tsx';
import type { StudioAdapter } from '../model.ts';
import { useSpecimen } from './observe-specimen.ts';
import { useInspectionState, magnification, measurementFactEnabled } from './inspection.ts';
import { MeasurementCanvas } from './MeasurementCanvas.tsx';
import { MeasurementControls, MagnificationControls, OverlayControls } from './MeasurementControls.tsx';
import { OverviewReadout, TokenInspector, StylingInspector } from './MeasurementReadouts.tsx';
import type { MeasurementModel, PartBox } from './types.ts';

interface MeasurementInspectorProps {
  model: MeasurementModel; title: string; adapter: StudioAdapter; previewRegion: RefObject<HTMLElement | null>;
  config: Configuration; update: (key: string, value: Value) => void; ready: boolean;
  direction: 'ltr' | 'rtl'; previewFirst: boolean; environment: string; children: ReactNode; integrated?: boolean; cssTarget?: HTMLElement | null; previewTools?: ReactNode;
}
export function MeasurementInspector({ model, title, previewRegion, environment, config, update, ready, direction, adapter, children, previewFirst, integrated = false, cssTarget, previewTools }: MeasurementInspectorProps) {
  const pinned = useStudioWorkspace();
  const stageRef = useRef<HTMLDivElement>(null);
  const selectedPart = 'root';
  const inspection = useSpecimen(model, previewRegion, stageRef, environment, selectedPart);
  const snapshot = inspection?.selectedPart === selectedPart ? inspection.measured : null;
  const historical = !snapshot && Boolean(inspection?.lastOpen);
  const readout = snapshot ?? inspection?.lastOpen?.snapshot;
  const tokenReferences = historical ? inspection?.lastOpen?.tokenReferences ?? [] : inspection?.tokenReferences ?? [];
  const state = useInspectionState(model, previewFirst, adapter.measurementZoom ?? 'fit');
  const { canZoom, specimen, appliedZoom } = magnification(inspection?.rootSnapshot, state.zoom, state.inspecting);
  const parts: readonly PartBox[] = inspection?.parts ?? [{ key: 'root', label: model.parts.find(part => part.id === 'root')?.label ?? 'Root', available: true }];
  const overview = Boolean(model.overview?.length);
  const facts = inspection?.overview ?? [];
  const readoutFacts = historical ? inspection?.lastOpen?.overview ?? [] : facts;
  const emphasized = facts.some(fact => fact.id === state.requestedFact && fact.rect && !fact.topLayer && fact.highlight !== 'none' && measurementFactEnabled(fact, state.layers)) ? state.requestedFact : null;
  const styles = <StylingInspector model={model} snapshot={readout} historical={historical} active={state.active} setActive={state.setActive} direction={direction} ready={ready} />;
  return <Flow as="section" gap="md" className="vf-docs-measurement" id={'react-' + model.unit.split(':').at(-1) + '-measurement'}
    aria-label="Live measurements" data-vf-docs-preview-panel="" data-vf-docs-component-measurements={model.unit} data-vf-docs-measurement-inspecting={state.inspecting ? '' : undefined}>
    <PreviewHeader title={state.inspecting ? title + ' measurements' : integrated && !pinned ? config.presentation === 'fab' ? 'FAB' : title : 'Preview'}
      live={integrated && !state.inspecting} inspecting={state.inspecting} tools={previewTools}
      actions={<>
        {previewFirst && <ToggleButton size="sm" pressed={state.inspecting} disabled={!ready} onPressedChange={state.setInspect} aria-label="Inspect measurements" >{integrated && <Icon icon={maximizeIcon} />} {integrated ? 'Inspect' : 'Inspect measurements'}</ToggleButton>}
        {state.inspecting && <Button type="button" size="sm" variant="ghost" aria-pressed={state.expanded} disabled={!ready} onClick={() => state.setExpanded(old => !old)}>{state.expanded ? 'Reduce canvas' : 'Expand canvas'}</Button>}
      </>} />
    {!integrated && <MeasurementControls adapter={adapter} config={config} update={update} ready={ready} />}
    <MagnificationControls canZoom={canZoom} zoom={state.zoom} appliedZoom={appliedZoom} ready={ready} setZoom={state.setZoom} />
    <MeasurementCanvas title={title} stageRef={stageRef} inspection={inspection} snapshot={snapshot} readout={readout} historical={historical}
      inspecting={state.inspecting} expanded={state.expanded} canZoom={canZoom} overview={overview} summaryOnly={integrated && !state.inspecting} specimen={specimen} appliedZoom={appliedZoom}
      capture={model.capture} facts={facts} emphasized={emphasized} overlay={{ layers: state.layers, focusRule: model.focusRule, parts, selectedPart,
        contained: overview || model.parts.some(part => part.target?.scope === 'preview' && part.target.surface !== 'top-layer'), overview }}>
      {children}
    </MeasurementCanvas>
    {overview && readoutFacts.length > 0 && <Flow gap="xs">
      {!historical && <Text variant="body-sm" tone="secondary">Select a numbered measurement to emphasize its geometry. When space is limited, the readout retains all measurements even if a leader cannot be drawn.</Text>}
      <OverviewReadout facts={readoutFacts} historical={historical} layers={state.layers} selected={state.selectedFact}
        setSelected={state.setSelectedFact} setHovered={state.setHoveredFact} setFocused={state.setFocusedFact} />
    </Flow>}
    {!integrated && <TokenInspector references={tokenReferences} />}
    <OverlayControls model={model} layers={state.layers} ready={ready} toggle={(key, checked) => state.setLayers(old => ({ ...old, [key]: checked }))} />
    <Text variant="body-sm" tone="secondary">Live values in original CSS pixels. Padding and margin are top / right / bottom / left. Native popups retain their own positioning.</Text>
    {integrated ? cssTarget && createPortal(<Flow gap="sm">
      {styles}
      <TokenInspector references={tokenReferences} />
    </Flow>, cssTarget) : styles}
    <Text variant="body-sm" tone="secondary">Magnification and measurement layers are documentation-only; component size props, tokens and generated usage remain unchanged. Token references are candidates.</Text>
  </Flow>;
}
