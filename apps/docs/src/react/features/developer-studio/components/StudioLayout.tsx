import type { ReactNode } from 'react';
import type { StudioProps } from '../model.ts';

interface LayoutProps extends Pick<StudioProps, 'adapter' | 'title' | 'measurements' | 'previewFirst' | 'developerStudio' | 'compact'> {
  header: ReactNode; presentations: ReactNode; toolbar: ReactNode; preview: ReactNode; quick: ReactNode; properties: ReactNode; source: ReactNode; details: ReactNode;
}
export function StudioLayout({ adapter, title, measurements, previewFirst, developerStudio, compact, header, presentations, toolbar, preview, quick, properties, source, details }: LayoutProps) {
  const measured = Boolean(measurements);
  const workbench = <div className="vf-docs-playground-workbench">{!measured && preview}{properties}</div>;
  const workspace = developerStudio ? <>{toolbar}{measured && preview}{quick}{workbench}{source}</> : <>{measured && preview}{toolbar}{workbench}</>;
  return <div className="vf-docs-playground"
    data-vf-docs-developer-studio={developerStudio ? '' : undefined}
    data-vf-docs-compact-workspace={compact ? '' : undefined}
    data-vf-docs-preview-first={previewFirst ? '' : undefined}
    data-vf-docs-has-measurement={measured ? '' : undefined}
    data-vf-docs-component-playground={title}
    data-vf-docs-component-studio={adapter.studio ? '' : undefined}
    data-vf-docs-playground-canvas-size={adapter.canvas}>
    {header}{presentations}
    {previewFirst ? <div className="vf-docs-preview-workspace">{workspace}</div> : workspace}
    {!developerStudio && source}
    {details}
  </div>;
}
