import { useId, useMemo, useRef, useState } from 'react';
import { QuickControls } from './components/QuickControls.tsx';
import { StudioHeader } from './components/StudioHeader.tsx';
import { StudioStateProvider, useStudioConfiguration } from './state/StudioStateProvider.tsx';
import { normalizeConfiguration } from '../../../../playground-config.mjs';
import { useStudioEnvironment } from './state/EnvironmentProvider.tsx';
import { StudioLayout } from './components/StudioLayout.tsx';
import { PreviewCanvas } from './components/PreviewCanvas.tsx';
import { StudioToolbar, PresentationPicker, SavedThemeControls } from './components/StudioToolbar.tsx';
import { PropertyInspector } from './components/PropertyInspector.tsx';
import { SourcePanel } from './components/SourcePanel.tsx';
import { EventInspector } from './components/EventInspector.tsx';
import { ComponentRelationships } from './components/ComponentRelationships.tsx';
import { ApiPanel, CssPanel, CompositionStandardsPanel } from './components/ReferencePanels.tsx';
import type { StudioSectionId, StudioSection } from './components/StudioKnowledge.tsx';
import type { StudioProps } from './model.ts';

export function DeveloperStudio(props: StudioProps) {
  const { adapter, measurements, previewFirst = false, developerStudio = false } = props;
  const hasPresentations = previewFirst && adapter.presets?.some(preset => preset.kind === 'presentation');
  const initialPreset = props.initialPreset ?? (measurements && !hasPresentations && !developerStudio ? adapter.measurementPreset : null);
  // A rail presentation is the capability's baseline, not a disposable preset.
  // Reset uses this baseline and no editor or scenario may change an owned field.
  const scopedAdapter = useMemo(() => {
    if (!props.ownedFields?.length) return adapter;
    const defaults = normalizeConfiguration(adapter.fields, props.initialPreset?.values ?? {});
    return { ...adapter, fields: adapter.fields.map(field => ({ ...field, default: defaults[field.key] ?? field.default })) };
  }, [adapter, props.initialPreset, props.ownedFields]);
  return <StudioStateProvider fields={scopedAdapter.fields} initialValues={initialPreset?.values} initialScenario={initialPreset?.label} markCustom={developerStudio}>
    <StudioView {...props} adapter={scopedAdapter} />
  </StudioStateProvider>;
}

function StudioView({ adapter, title, measurements: measurementModel, componentRelations, relatedLinks = {}, previewFirst = false, developerStudio = false, compact = false, reference, renderStandards, ownedFields = [] }: StudioProps) {
  const id = useId();
  const { config } = useStudioConfiguration();
  const measurements = adapter.measurementAvailable?.(config) === false ? null : measurementModel;
  const { ready, documentDirection } = useStudioEnvironment();
  const [selected, setSelected] = useState<StudioSectionId>('playground');
  const previewSection = useRef<HTMLElement>(null);
  const focusPreview = () => { previewSection.current?.focus(); };
  const [cssTarget, setCssTarget] = useState<HTMLDivElement | null>(null);
  const direct = compact && developerStudio;
  const inspectorOwnedFields = direct ? [...ownedFields, ...(adapter.previewOwnedFields ?? [])] : ownedFields;
  const presentations = previewFirst && !direct ? (adapter.presets ?? []).filter(preset => preset.kind === 'presentation') : [];
  const scenarios = direct ? [] : previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind !== 'presentation') : (adapter.presets ?? []);
  const relationships = componentRelations && (!developerStudio || componentRelations.length > 0)
    ? <ComponentRelationships relations={componentRelations} links={relatedLinks} id={id + '-relationships'} /> : null;
  const quickFields = direct && !reference && adapter.studio && adapter.canvas !== 'wide' &&
    adapter.fields.some(field => field.visual === 'control-size')
    ? adapter.fields.filter(field => field.visual === 'control-size' || (field.kind === 'boolean' && ['loading', 'pressed', 'disabled'].includes(field.key))) : [];
  const quickId = id + '-preview-controls';
  const priority = Boolean(compact && developerStudio && previewFirst && adapter.studio && adapter.canvas !== 'wide');
  const picker = <PresentationPicker presets={presentations} fields={adapter.fields} developerStudio={developerStudio} />;
  const toolbarProps = { adapter, presentations, scenarios, previewFirst, developerStudio, direct };
  const integrated = Boolean(compact && developerStudio && reference);
  const source = <SourcePanel generateSource={adapter.source} companionSource={adapter.companionSource} developerStudio={developerStudio} ready={ready} compact={compact} />;
  const sections: StudioSection[] = [{ id: 'playground', label: 'Playground', content: source }];
  if (integrated && reference) {
    if (adapter.studio && adapter.previewEvents !== false) sections.push({ id: 'events', label: 'Events', content: <EventInspector ready={ready} embedded focusPreview={focusPreview} /> });
    if (reference.apiHref || reference.composition || reference.related?.length) sections.push({ id: 'api', label: 'API', content: <><ApiPanel reference={reference} title={title} />{relationships}</> });
    if (measurements || reference.stylesheet || reference.composition || reference.related?.some(entry => entry.reference.stylesheet)) sections.push({ id: 'css', label: 'CSS', content: <CssPanel reference={reference} ready={ready} hasMeasurements={Boolean(measurements)}><div ref={setCssTarget} /></CssPanel> });
    if (reference.composition || reference.standards && renderStandards) sections.push({ id: 'standards', label: 'Standards', content: <CompositionStandardsPanel reference={reference} renderStandards={renderStandards} /> });
  }
  return <StudioLayout adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} developerStudio={developerStudio}
    compact={compact} priority={priority} knowledge={integrated ? { sections, selected, onSelect: setSelected, direction: documentDirection, ready } : undefined} header={developerStudio && !compact ? <StudioHeader title={title} /> : null}
    presentations={priority ? null : picker}
    toolbar={integrated ? null : <StudioToolbar {...toolbarProps} placement={priority ? 'preview' : 'all'} />}
    options={!integrated && priority ? <StudioToolbar {...toolbarProps} placement="settings" presentationPicker={direct ? undefined : picker} /> : null}
    preview={<PreviewCanvas adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} integrated={integrated} cssTarget={cssTarget} sectionRef={previewSection} previewTools={integrated ? <StudioToolbar {...toolbarProps} placement="preview" /> : undefined} />}
    quick={quickFields.length ? <QuickControls id={quickId} fields={quickFields} ready={ready} /> : null}
    properties={<PropertyInspector fields={adapter.fields} sections={adapter.sections} quickFields={quickFields} quickId={quickId} presets={adapter.presets} compactPresets={adapter.compactPresets === true} studio={adapter.studio}
      developerStudio={developerStudio} compact={compact} ownedFields={inspectorOwnedFields} previewFirst={previewFirst} ready={ready} direction={documentDirection} openPlayground={integrated ? () => setSelected('playground') : undefined} themeControls={<SavedThemeControls />} />}
    source={<>
      {!developerStudio && relationships}
      {source}
    </>}
    details={<>
      {developerStudio && relationships}
      {adapter.studio && <EventInspector ready={ready} />}
    </>}
  />;
}
