import { useEffect, useState, type CSSProperties } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { maximizeIcon } from '@vyrnforge/icons/maximize';
import { gripHorizontalIcon } from '@vyrnforge/icons/grip-horizontal';
import { minimizeIcon } from '@vyrnforge/icons/minimize';
import type { ReactNode } from 'react';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';

export type StudioSectionId = 'playground' | 'events' | 'api' | 'css' | 'standards' | 'insights';
export interface StudioSection {
  id: StudioSectionId;
  label: string;
  content: ReactNode;
}
interface KnowledgeProps {
  sections: readonly StudioSection[];
  selected: StudioSectionId;
  onSelect: (value: StudioSectionId) => void;
  direction: 'ltr' | 'rtl';
  ready: boolean;
  before?: ReactNode;
  controls?: ReactNode;
  workspace?: boolean;
  pinned?: boolean;
  previewId?: string | undefined;
}

/** The specimen and controls are siblings of the reference panels, not
 * duplicated inside them. Public Tabs retain mounted panels and keyboard
 * semantics. Native details keep the references readable before hydration. */
export function StudioKnowledge({ sections, selected, onSelect, direction, ready, before, controls, previewId, pinned = false, workspace = false }: KnowledgeProps) {
  const [height, setHeight] = useState(54);
  const [expanded, setExpanded] = useState(false);
  const resize = (value: number) => setHeight(Math.min(72, Math.max(32, Math.round(value))));
  const className = workspace ? 'vf-docs-preview-workspace vf-docs-integrated-knowledge' : 'vf-docs-integrated-knowledge';
  const sectionIds = sections.map(section => section.id).join(' ');
  useEffect(() => {
    if (!ready) return;
    const navigate = () => {
      const hash = window.location.hash;
      const value = (hash.startsWith('#vf-insights-') ? 'insights' : hash.replace(/^#studio-/, '')) as StudioSectionId;
      if (sectionIds.split(' ').includes(value)) onSelect(value);
    };
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [ready, sectionIds, onSelect]);
  if (!ready) return <div className={className} data-vf-docs-studio-knowledge="">
    {before}{controls}
    <div className="vf-docs-workspace-tab-panel">
      {sections.map(section => section.id === 'playground' ? <div key={section.id} id="studio-playground">{section.content}</div> :
        <details key={section.id} id={'studio-' + section.id} className="vf-docs-knowledge-fallback">
          <summary>{section.label}</summary>{section.content}
        </details>)}
    </div>
  </div>;
  const tabs = <TabsList aria-label="Playground sections" className="vf-docs-knowledge-tabs vf-docs-workspace-tabs">
    {sections.map(section => <TabsTab key={section.id} value={section.id}>{section.label}</TabsTab>)}
  </TabsList>;
  return <TabsRoot className={className}
    style={pinned ? { '--vf-preview-height': height + '%' } as CSSProperties : undefined}
    data-output-expanded={pinned && expanded && selected !== 'insights' ? '' : undefined} data-vf-docs-studio-knowledge="" data-vf-docs-knowledge-view={selected} value={selected} dir={direction} activation="manual"
    onValueChange={value => { const next = sections.find(section => section.id === value); if (next) onSelect(next.id); }}>
    {before}
    {pinned ? <div className="vf-studio-output-bar">
      {selected !== 'insights' && !expanded && <div role="separator" aria-label="Resize preview" aria-orientation="horizontal"
        aria-controls={previewId} aria-valuenow={height} aria-valuemin={32} aria-valuemax={72}
        tabIndex={0} className="vf-studio-resize"
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={event => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const area = event.currentTarget.closest('[data-vf-docs-studio-knowledge]')?.getBoundingClientRect();
          if (!area?.height) return;
          resize(100 * (event.clientY - area.top) / area.height);
        }}
        onDoubleClick={() => resize(54)}
        onKeyDown={event => {
          const sizes: Record<string, number> = { ArrowUp: height - 4, ArrowDown: height + 4, Home: 32, End: 72 };
          if (Object.hasOwn(sizes, event.key)) { event.preventDefault(); resize(sizes[event.key]!); }
        }}><Icon icon={gripHorizontalIcon} size="lg" /></div>}
      {tabs}
      {selected !== 'insights' && <Button type="button" size="sm" variant="ghost" iconOnly
        aria-label={expanded ? 'Restore preview' : 'Expand output'} onClick={() => setExpanded(!expanded)}>
        <Icon icon={expanded ? minimizeIcon : maximizeIcon} />
      </Button>}
    </div> : tabs}
    {controls}
    {sections.map(section => <TabsPanel key={section.id} value={section.id} className="vf-docs-workspace-tab-panel" data-vf-docs-knowledge-panel={section.id}>
      {section.content}
    </TabsPanel>)}
  </TabsRoot>;
}
