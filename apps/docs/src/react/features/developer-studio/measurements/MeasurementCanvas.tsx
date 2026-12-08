import type { CSSProperties, ReactNode, RefObject, ComponentType } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { MeasurementOverlay, OverviewOverlay } from './geometry-overlays.mjs';
import type { Snapshot, Inspection, Layers, PartBox, Fact, FocusRule, Size } from './types.ts';

interface OverlayProps {
  snapshot: Snapshot | null; layers: Layers; focusRule: FocusRule | null | undefined;
  parts: readonly PartBox[]; selectedPart: string; contained: boolean; overview: boolean;
}
interface OverviewProps { snapshot: Snapshot | null; facts: readonly Fact[]; layers: Layers; parts: readonly PartBox[]; emphasized: string | null }
const GeometryOverlay = MeasurementOverlay as ComponentType<OverlayProps>;
const FactOverlay = OverviewOverlay as ComponentType<OverviewProps>;

interface CanvasProps {
  title: string; stageRef: RefObject<HTMLDivElement | null>; children: ReactNode;
  inspection: Inspection | null; snapshot: Snapshot | null; readout: Snapshot | null | undefined;
  historical: boolean; inspecting: boolean; expanded: boolean; canZoom: boolean; overview: boolean;
  specimen: Size | null | undefined; appliedZoom: number; capture: string | undefined;
  overlay: Omit<OverlayProps, 'snapshot'>; facts: readonly Fact[]; emphasized: string | null;
}
export function MeasurementCanvas({ title, stageRef, children, inspection, snapshot, readout, historical,
  inspecting, expanded, canZoom, overview, specimen, appliedZoom, capture, overlay, facts, emphasized }: CanvasProps) {
  const style = {
    '--vf-docs-measurement-canvas-bg': inspection?.canvasBackground || inspection?.rootSnapshot?.canvasBackground || undefined,
    '--vf-docs-measurement-canvas-fg': inspection?.canvasForeground || inspection?.rootSnapshot?.canvasForeground || undefined,
    '--vf-docs-measurement-surface-room': (inspecting ? inspection?.surfaceRoom ?? 0 : 0) + 'px',
    ...(specimen ? { '--vf-docs-measurement-zoom': appliedZoom,
      '--vf-docs-measurement-reserved-width': Math.ceil(specimen.width * appliedZoom) + 'px',
      '--vf-docs-measurement-reserved-height': Math.ceil(specimen.height * appliedZoom) + 'px' } : {}),
  } as CSSProperties;
  return <div className="vf-docs-measurement-frame">
    <div className="vf-docs-measurement-canvas" ref={stageRef} style={style}
      data-vf-docs-measurement-expanded={inspecting && expanded ? '' : undefined} data-vf-docs-measurement-native={canZoom ? undefined : ''}
      data-vf-docs-measurement-overview={inspecting && overview ? '' : undefined}>
      {children}
      {inspecting && <GeometryOverlay snapshot={snapshot} {...overlay} />}
      {inspecting && overview && <FactOverlay snapshot={snapshot} facts={facts} layers={overlay.layers} parts={overlay.parts} emphasized={emphasized} />}
    </div>
    <Flow gap="xs" className="vf-docs-measurement-readout">
      <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs">
        <Text as="span" variant="heading-sm" data-vf-docs-measurement-part-name="">{title}</Text>
        <Text as="span" variant="heading-sm" data-vf-docs-measurement-size="">{readout ? (historical ? 'Last open: ' : '') + readout.width + ' × ' + readout.height + ' CSS px' : inspection ? 'Specimen not visible' : 'Live size available after hydration.'}</Text>
      </Flow>
      <Text variant="body-sm" data-vf-docs-measurement-state="">{historical ? 'Closed · last observed open surface (not live)' : snapshot ? 'Observed: ' + (snapshot.states.join(', ') || 'resting') : inspection ? (capture === 'modal' ? 'Open the modal, then close it to review its last observed geometry.' : 'No visible measurement target in this configuration.') : 'Waiting for live measurement.'}</Text>
      {readout && <Flow direction="inline" wrap="wrap" gap="sm" className="vf-docs-measurement-metric-strip">
        {[['Padding', Object.values(readout.padding).join(' / ') + ' px'], ['Margin', Object.values(readout.margin).join(' / ') + ' px'],
          ['Radius', readout.properties['border-top-left-radius'] || '—'], ['Border', readout.properties['border-top-width'] || '—'], ['Gap', readout.properties['column-gap'] || '—']].map(([label, value]) => <div key={label}><Text variant="body-sm" tone="secondary">{label}</Text><Code>{value}</Code></div>)}
      </Flow>}
    </Flow>
  </div>;
}
