import { useState } from 'react';
import type { Fact, Layer, Layers, MeasurementModel, Snapshot } from './types.ts';

export const overlayOptions: readonly [Layer, string][] = [
  ['padding', 'Padding'], ['margin', 'Margin'], ['gap', 'Content gap'], ['border', 'Border / radius'],
  ['dimensions', 'Dimensions'], ['content', 'Icon / label bounds'], ['focus', 'Focus boundary'],
];
export function measurementFactEnabled(fact: Fact, layers: Layers) {
  switch (fact.kind) {
    case 'padding': return layers.padding;
    case 'gap': return layers.gap;
    case 'focus': return layers.focus;
    case 'box': return layers.border;
    case 'content': return layers.content;
    case 'travel': return layers.dimensions;
    default: return true;
  }
}

export function magnification(rootSnapshot: Snapshot | null | undefined, zoom: string, inspecting: boolean) {
  const specimen = rootSnapshot?.specimen;
  const canZoom = Boolean(specimen);
  const maxZoom = specimen && specimen.width > 0 ? Math.max(1, Math.floor(((rootSnapshot?.available ?? 0) - 96) / specimen.width * 100) / 100) : 1;
  const fitZoom = specimen && specimen.height > 0 ? Math.max(1, Math.min(6, Math.round(112 / specimen.height * 10) / 10)) : 1;
  const appliedZoom = inspecting && canZoom ? Math.min(zoom === 'fit' ? fitZoom : Number(zoom), maxZoom) : 1;
  return { specimen, canZoom, appliedZoom };
}

/** Inspection-specific state never changes recipe configuration or source. */
export function useInspectionState(model: MeasurementModel, previewFirst: boolean, initialZoom = 'fit') {
  const [active, setActive] = useState('Geometry');
  const [inspect, setInspect] = useState(!previewFirst);
  const [layers, setLayers] = useState<Layers>({
    padding: true, margin: false, gap: true, border: true, dimensions: true,
    content: Boolean(model.overview?.some(note => note.kind === 'content')),
    focus: Boolean(model.overview?.some(note => note.kind === 'focus')),
  });
  const [expanded, setExpanded] = useState(false);
  const [selectedFact, setSelectedFact] = useState<string | null>(null);
  const [hoveredFact, setHoveredFact] = useState<string | null>(null);
  const [focusedFact, setFocusedFact] = useState<string | null>(null);
  const [zoom, setZoom] = useState(initialZoom);
  return { active, setActive, inspecting: !previewFirst || inspect, setInspect, layers, setLayers,
    expanded, setExpanded, selectedFact, setSelectedFact, setHoveredFact, setFocusedFact,
    requestedFact: hoveredFact ?? focusedFact ?? selectedFact, zoom, setZoom };
}
