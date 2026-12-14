import type { ReactNode, RefObject } from 'react';
import { useRef } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { ThemeScope } from '@vyrnforge/react';
import { DraftPreviewScope } from '../../../shared/preview/DraftPreviewScope.tsx';
import { PreviewHeader } from './PreviewHeader.tsx';
import { MeasurementInspector } from '../measurements/MeasurementInspector.tsx';
import type { StudioProps } from '../model.ts';
import { useStudioConfiguration, useStudioActions, useStudioReport } from '../state/StudioStateProvider.tsx';
import { useStudioEnvironment } from '../state/EnvironmentProvider.tsx';

export function PreviewCanvas({ adapter, title, measurements, previewFirst = false, integrated = false, cssTarget, previewTools, sectionRef }: Pick<StudioProps, 'adapter' | 'title' | 'measurements' | 'previewFirst'> & { integrated?: boolean; cssTarget?: HTMLElement | null; previewTools?: ReactNode; sectionRef?: RefObject<HTMLElement | null> }) {
  const { config, revision } = useStudioConfiguration();
  const { update } = useStudioActions();
  const report = useStudioReport();
  const env = useStudioEnvironment();
  const localRegion = useRef<HTMLElement>(null);
  const previewRegion = sectionRef ?? localRegion;
  const Preview = adapter.Preview;
  const canvas = <DraftPreviewScope theme={env.theme} className="vf-docs-playground-canvas"
    {...(measurements ? { role: 'region', 'aria-label': title + ' specimen canvas', tabIndex: 0 } : {})}>
    <Flow data-vf-docs-specimen-content="" gap="sm" align="center" justify="center" style={{ inlineSize: '100%' }}>
      <Preview key={revision} config={config} previewDirection={env.previewDirection === 'inherit' ? env.documentDirection : env.previewDirection}
        update={adapter.studio && !adapter.reportsValueChanges ? (key, value) => { report('Preview value changed', { property: key }); update(key, value); } : update}
        report={adapter.studio ? report : undefined} />
    </Flow>
  </DraftPreviewScope>;
  const section = <Flow as="section" ref={previewRegion} tabIndex={integrated ? -1 : undefined} className="vf-docs-component-playground-preview" gap="sm" aria-label={title + ' preview'}>
    {!integrated && !(previewFirst && measurements) && <Text as="h3" variant="body-sm" {...(measurements ? { style: { color: 'var(--vf-docs-measurement-canvas-fg, var(--vf-color-text))' } } : { tone: 'secondary' as const })}>{integrated ? title : 'Preview'}</Text>}
    {adapter.studio ? <ThemeScope
      {...(env.previewTheme === 'inherit' ? {} : { theme: env.previewTheme })}
      {...(env.previewDirection === 'inherit' ? {} : { dir: env.previewDirection })}
      {...(env.previewDensity === 'inherit' ? {} : { 'data-vf-density': env.previewDensity })}
      className="vf-docs-studio-viewport" style={{ inlineSize: env.previewWidth === 'fluid' ? '100%' : env.previewWidth + 'px' }}>{canvas}</ThemeScope> : canvas}
  </Flow>;
  if (!measurements) return integrated ? <Flow gap="none" className="vf-docs-unmeasured-preview" data-vf-docs-preview-panel="">
    <PreviewHeader title={title} tools={previewTools} />
    <div className="vf-docs-preview-stage">{section}</div>
  </Flow> : section;
  return <MeasurementInspector model={measurements} title={title} adapter={adapter} previewRegion={previewRegion}
    config={config} update={update} ready={env.ready} direction={env.documentDirection} previewFirst={previewFirst} integrated={integrated} cssTarget={cssTarget ?? null} previewTools={previewTools}
    environment={JSON.stringify([config, revision, env.previewTheme, env.previewDirection, env.previewWidth, env.previewDensity, env.themeMode, env.theme])}>
    {section}
  </MeasurementInspector>;
}
