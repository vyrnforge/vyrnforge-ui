import { useStudioWorkspace } from '../state/StudioWorkspace.ts';
import type { ReactNode } from 'react';
import type { StudioProps } from '../model.ts';
import { StudioKnowledge } from './StudioKnowledge.tsx';
import type { StudioSection, StudioSectionId } from './StudioKnowledge.tsx';

interface LayoutProps extends Pick<StudioProps, 'adapter' | 'title' | 'measurements' | 'previewFirst' | 'developerStudio' | 'compact'> {
  knowledge?: { sections: readonly StudioSection[]; selected: StudioSectionId; onSelect: (value: StudioSectionId) => void; direction: 'ltr' | 'rtl'; ready: boolean } | undefined;
  priority?: boolean; header: ReactNode; presentations: ReactNode; toolbar: ReactNode; options: ReactNode; preview: ReactNode; quick: ReactNode; properties: ReactNode; source: ReactNode; details: ReactNode;
}
export function StudioLayout({ adapter, title, measurements, previewFirst, developerStudio, compact, priority = false, knowledge, header, presentations, toolbar, options, preview, quick, properties, source, details }: LayoutProps) {
  const pinned = useStudioWorkspace();
  const measured = Boolean(measurements);
  const workbench = <div className="vf-docs-playground-workbench">{!measured && !knowledge && preview}{properties}</div>;
  const workspace = developerStudio ? <>{toolbar}{measured && preview}{quick}{options}{workbench}{source}</> : <>{measured && preview}{toolbar}{workbench}</>;
  return <div className="vf-docs-playground"
    data-vf-docs-developer-studio={developerStudio ? '' : undefined}
    data-vf-docs-compact-workspace={compact ? '' : undefined}
    data-vf-docs-preview-priority={priority ? '' : undefined}
    data-vf-docs-preview-first={previewFirst ? '' : undefined}
    data-vf-docs-has-measurement={measured ? '' : undefined}
    data-vf-docs-pinned-workspace={pinned ? '' : undefined}
    data-vf-docs-component-playground={title}
    data-vf-docs-component-studio={adapter.studio ? '' : undefined}
    data-vf-docs-playground-canvas-size={adapter.canvas}>
    {header}{presentations}
    {knowledge ? <StudioKnowledge {...knowledge} pinned={pinned} workspace
      previewId={measurements ? 'react-' + measurements.unit.split(':').at(-1) + '-measurement' : undefined} before={<>{toolbar}{preview}</>}
      controls={<div className="vf-docs-workspace-inspector">{properties}</div>} /> : previewFirst ? <div className="vf-docs-preview-workspace">{workspace}</div> : workspace}
    {!developerStudio && source}
    {!knowledge && details}
  </div>;
}
