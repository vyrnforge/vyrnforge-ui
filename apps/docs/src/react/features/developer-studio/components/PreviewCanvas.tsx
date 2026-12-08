import { useRef } from 'react';
import type { ComponentType, ReactNode, RefObject } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { ThemeScope } from '@vyrnforge/react';
import { DraftPreviewScope } from '../../../../../react-theme-studio.mjs';
import { ComponentMeasurements } from '../../../../../react-component-measurements.mjs';
import type { Configuration, Value } from '../../../../../playground-config.mjs';
import type { StudioProps, StudioAdapter } from '../model.ts';
import { useStudioConfiguration, useStudioActions, useStudioReport } from '../state/StudioStateProvider.tsx';
import { useStudioEnvironment } from '../state/EnvironmentProvider.tsx';

// Narrow integration boundary to the existing DOM measurement implementation.
// Its internals are migrated independently; the same mounted specimen is kept.
interface MeasurementProps {
  model: object; title: string; adapter: StudioAdapter; previewRegion: RefObject<HTMLElement | null>;
  config: Configuration; update: (key: string, value: Value) => void; ready: boolean;
  direction: 'ltr' | 'rtl'; previewFirst: boolean; environment: string; children: ReactNode;
}
const MeasurementPanel = ComponentMeasurements as ComponentType<MeasurementProps>;

export function PreviewCanvas({ adapter, title, measurements, previewFirst = false }: Pick<StudioProps, 'adapter' | 'title' | 'measurements' | 'previewFirst'>) {
  const { config, revision } = useStudioConfiguration();
  const { update } = useStudioActions();
  const report = useStudioReport();
  const env = useStudioEnvironment();
  const previewRegion = useRef<HTMLElement>(null);
  const Preview = adapter.Preview;
  const canvas = <DraftPreviewScope theme={env.theme} className="vf-docs-playground-canvas"
    {...(measurements ? { role: 'region', 'aria-label': title + ' specimen canvas', tabIndex: 0 } : {})}>
    <Flow data-vf-docs-specimen-content="" gap="sm" align="center" justify="center" style={{ inlineSize: '100%' }}>
      <Preview key={revision} config={config}
        update={adapter.studio ? (key, value) => { report('Preview value changed', { property: key }); update(key, value); } : update}
        report={adapter.studio ? report : undefined} />
    </Flow>
  </DraftPreviewScope>;
  const section = <Flow as="section" ref={previewRegion} className="vf-docs-component-playground-preview" gap="sm" aria-label={title + ' preview'}>
    {!(previewFirst && measurements) && <Text as="h3" variant="body-sm" {...(measurements ? { style: { color: 'var(--vf-docs-measurement-canvas-fg, var(--vf-color-text))' } } : { tone: 'secondary' as const })}>Preview</Text>}
    {adapter.studio ? <ThemeScope
      {...(env.previewTheme === 'inherit' ? {} : { theme: env.previewTheme })}
      {...(env.previewDirection === 'inherit' ? {} : { dir: env.previewDirection })}
      {...(env.previewDensity === 'inherit' ? {} : { 'data-vf-density': env.previewDensity })}
      className="vf-docs-studio-viewport" style={{ inlineSize: env.previewWidth === 'fluid' ? '100%' : env.previewWidth + 'px' }}>{canvas}</ThemeScope> : canvas}
  </Flow>;
  if (!measurements) return section;
  return <MeasurementPanel model={measurements} title={title} adapter={adapter} previewRegion={previewRegion}
    config={config} update={update} ready={env.ready} direction={env.documentDirection} previewFirst={previewFirst}
    environment={JSON.stringify([config, revision, env.previewTheme, env.previewDirection, env.previewWidth, env.previewDensity, env.themeMode, env.theme])}>
    {section}
  </MeasurementPanel>;
}
