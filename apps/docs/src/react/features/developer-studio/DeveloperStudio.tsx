import { useId } from 'react';
import { QuickControls } from './components/QuickControls.tsx';
import { StudioHeader } from './components/StudioHeader.tsx';
import { StudioStateProvider } from './state/StudioStateProvider.tsx';
import { EnvironmentProvider, useStudioEnvironment } from './state/EnvironmentProvider.tsx';
import { StudioLayout } from './components/StudioLayout.tsx';
import { PreviewCanvas } from './components/PreviewCanvas.tsx';
import { StudioToolbar, PresentationPicker, SavedThemeControls } from './components/StudioToolbar.tsx';
import { PropertyInspector } from './components/PropertyInspector.tsx';
import { SourcePanel } from './components/SourcePanel.tsx';
import { EventInspector } from './components/EventInspector.tsx';
import { ComponentRelationships } from './components/ComponentRelationships.tsx';
import type { StudioProps } from './model.ts';

export function DeveloperStudio(props: StudioProps) {
  const { adapter, measurements, previewFirst = false, developerStudio = false } = props;
  const hasPresentations = previewFirst && adapter.presets?.some(preset => preset.kind === 'presentation');
  const initialPreset = measurements && !hasPresentations && !developerStudio ? adapter.measurementPreset : null;
  return <StudioStateProvider fields={adapter.fields} initialValues={initialPreset?.values} initialScenario={initialPreset?.label} markCustom={developerStudio}>
    <EnvironmentProvider studio={Boolean(adapter.studio)}><StudioView {...props} /></EnvironmentProvider>
  </StudioStateProvider>;
}

function StudioView({ adapter, title, measurements, componentRelations, relatedLinks = {}, previewFirst = false, developerStudio = false, compact = false }: StudioProps) {
  const id = useId();
  const { ready, documentDirection } = useStudioEnvironment();
  const presentations = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind === 'presentation') : [];
  const scenarios = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind !== 'presentation') : (adapter.presets ?? []);
  const relationships = componentRelations && (!developerStudio || componentRelations.length > 0)
    ? <ComponentRelationships relations={componentRelations} links={relatedLinks} id={id + '-relationships'} /> : null;
  const quickFields = compact && developerStudio && adapter.studio && measurements && adapter.canvas !== 'wide'
    ? adapter.fields.filter(field => field.visual === 'control-size' || (field.kind === 'boolean' && ['loading', 'disabled'].includes(field.key))) : [];
  const quickId = id + '-preview-controls';
  const priority = Boolean(compact && developerStudio && measurements && previewFirst && adapter.studio && adapter.canvas !== 'wide');
  const picker = <PresentationPicker presets={presentations} fields={adapter.fields} developerStudio={developerStudio} />;
  const toolbarProps = { adapter, presentations, scenarios, previewFirst, developerStudio };
  return <StudioLayout adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} developerStudio={developerStudio}
    compact={compact} priority={priority} header={developerStudio && !compact ? <StudioHeader title={title} /> : null}
    presentations={priority ? null : picker}
    toolbar={<StudioToolbar {...toolbarProps} placement={priority ? 'preview' : 'all'} />}
    options={priority ? <StudioToolbar {...toolbarProps} placement="settings" presentationPicker={picker} /> : null}
    preview={<PreviewCanvas adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} />}
    quick={quickFields.length ? <QuickControls id={quickId} fields={quickFields} ready={ready} /> : null}
    properties={<PropertyInspector fields={adapter.fields} sections={adapter.sections} quickFields={quickFields} quickId={quickId} presets={adapter.presets} studio={adapter.studio}
      developerStudio={developerStudio} compact={compact} previewFirst={previewFirst} ready={ready} direction={documentDirection} themeControls={<SavedThemeControls />} />}
    source={<>
      {!developerStudio && relationships}
      <SourcePanel generateSource={adapter.source} companionSource={adapter.companionSource} developerStudio={developerStudio} ready={ready} compact={compact} />
    </>}
    details={<>
      {developerStudio && relationships}
      {adapter.studio && <EventInspector ready={ready} />}
    </>}
  />;
}
