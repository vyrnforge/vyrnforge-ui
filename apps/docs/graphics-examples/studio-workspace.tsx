import type { ReactNode } from 'react';
import { Text } from '@vyrnforge/react/text';

const styles = `
.vf-graphics-studio { color: var(--vf-color-text); min-inline-size: 0; }
.vf-graphics-studio * { box-sizing: border-box; }
.vf-graphics-studio .studio-workspace { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--vf-space-sm); align-items: start; }
.vf-graphics-studio .studio-panel { min-inline-size: 0; border: 1px solid var(--vf-color-border); border-radius: var(--vf-radius-surface); padding: var(--vf-space-sm); background: var(--vf-color-surface); }
.vf-graphics-studio .studio-panel h3 { margin-block: 0 var(--vf-space-sm); }
.vf-graphics-studio .studio-viewport { min-inline-size: 0; background: var(--vf-color-surface-subtle); }
.vf-graphics-studio .studio-field { display: grid; gap: var(--vf-space-xs); min-inline-size: 0; }
.vf-graphics-studio .studio-field input[type=range] { inline-size: 100%; accent-color: auto; }
.vf-graphics-studio .studio-field input[type=color] { inline-size: 100%; min-block-size: 2rem; }
.vf-graphics-studio .studio-field :focus-visible { outline: 2px solid var(--vf-color-focus-ring); outline-offset: 2px; }
.vf-graphics-studio .studio-code { inline-size: 100%; min-block-size: 13rem; resize: vertical; font: inherit; font-family: monospace; color: var(--vf-color-text); background: var(--vf-color-surface-subtle); border: 1px solid var(--vf-color-border); padding: var(--vf-space-sm); }
.vf-graphics-studio .studio-metrics { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,8rem),1fr)); gap: var(--vf-space-sm); margin: 0; }
.vf-graphics-studio .studio-metrics dt { color: var(--vf-color-text-muted); }
.vf-graphics-studio .studio-metrics dd { margin: 0; font-variant-numeric: tabular-nums; }
.vf-graphics-studio button, .vf-graphics-studio select { max-inline-size: 100%; }
@media (min-width: 46rem) {
  .vf-graphics-studio .studio-workspace { grid-template-columns: minmax(8rem,.8fr) minmax(0,2.5fr); }
  .vf-graphics-studio .studio-inspector { grid-column: 1 / -1; }
}
@media (min-width: 67rem) {
  .vf-graphics-studio .studio-workspace { grid-template-columns: minmax(8rem,.75fr) minmax(0,2.1fr) minmax(13rem,1.1fr); }
  .vf-graphics-studio .studio-inspector { grid-column: auto; max-block-size: 36rem; overflow: auto; }
}
`;

export function StudioPanel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return <section className={'studio-panel ' + className} aria-label={title}>
    <Text as="h3" variant="heading-sm">{title}</Text>{children}
  </section>;
}

/** Shared presentation slots; each studio owns its own configuration and runtime. */
export function StudioWorkspace({ toolbar, scene, viewport, inspector, details }: {
  toolbar: ReactNode; scene: ReactNode; viewport: ReactNode; inspector: ReactNode; details: ReactNode;
}) {
  return <div className="vf-graphics-studio" data-vf-graphics-studio>
    <style>{styles}</style>
    {toolbar}
    <div className="studio-workspace">
      <StudioPanel title="Scene explorer">{scene}</StudioPanel>
      <StudioPanel title="Viewport" className="studio-viewport">{viewport}</StudioPanel>
      <StudioPanel title="Inspector" className="studio-inspector">{inspector}</StudioPanel>
    </div>
    {details}
  </div>;
}
