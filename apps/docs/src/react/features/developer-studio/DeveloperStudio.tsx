import { useId } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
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

function StudioView({ adapter, title, measurements, componentRelations, relatedLinks = {}, previewFirst = false, developerStudio = false }: StudioProps) {
  const id = useId();
  const { ready, documentDirection } = useStudioEnvironment();
  const presentations = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind === 'presentation') : [];
  const scenarios = previewFirst ? (adapter.presets ?? []).filter(preset => preset.kind !== 'presentation') : (adapter.presets ?? []);
  const relationships = componentRelations && (!developerStudio || componentRelations.length > 0)
    ? <ComponentRelationships relations={componentRelations} links={relatedLinks} id={id + '-relationships'} /> : null;
  return <StudioLayout adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} developerStudio={developerStudio}
    header={developerStudio ? <Flow as="header" gap="xs" className="vf-docs-developer-studio-header">
      <Text variant="body-sm" tone="secondary">Developer Studio / React</Text>
      <Text as="h3" variant="heading-md">{title}</Text>
      <Text variant="body-sm" tone="secondary">Live preview · Public React API · Generated usage</Text>
    </Flow> : null}
    presentations={<PresentationPicker presets={presentations} developerStudio={developerStudio} />}
    toolbar={<StudioToolbar adapter={adapter} presentations={presentations} scenarios={scenarios} previewFirst={previewFirst} developerStudio={developerStudio} />}
    preview={<PreviewCanvas adapter={adapter} title={title} measurements={measurements} previewFirst={previewFirst} />}
    properties={<PropertyInspector fields={adapter.fields} sections={adapter.sections} presets={adapter.presets} studio={adapter.studio}
      developerStudio={developerStudio} previewFirst={previewFirst} ready={ready} direction={documentDirection} themeControls={<SavedThemeControls />} />}
    details={<>
      {!developerStudio && relationships}
      <SourcePanel generateSource={adapter.source} companionSource={adapter.companionSource} developerStudio={developerStudio} ready={ready} />
      {developerStudio && relationships}
      {adapter.studio && <EventInspector ready={ready} />}
    </>}
  />;
}
