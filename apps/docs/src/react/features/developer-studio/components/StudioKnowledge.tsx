import { useEffect } from 'react';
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
}

/** The specimen and controls are siblings of the reference panels, not
 * duplicated inside them. Public Tabs retain mounted panels and keyboard
 * semantics. Native details keep the references readable before hydration. */
export function StudioKnowledge({ sections, selected, onSelect, direction, ready, before, controls, workspace = false }: KnowledgeProps) {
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
  return <TabsRoot className={className} data-vf-docs-studio-knowledge="" data-vf-docs-knowledge-view={selected} value={selected} dir={direction} activation="manual"
    onValueChange={value => { const next = sections.find(section => section.id === value); if (next) onSelect(next.id); }}>
    {before}
    <TabsList aria-label="Playground sections" className="vf-docs-knowledge-tabs vf-docs-workspace-tabs">
      {sections.map(section => <TabsTab key={section.id} value={section.id}>{section.label}</TabsTab>)}
    </TabsList>
    {controls}
    {sections.map(section => <TabsPanel key={section.id} value={section.id} className="vf-docs-workspace-tab-panel" data-vf-docs-knowledge-panel={section.id}>
      {section.content}
    </TabsPanel>)}
  </TabsRoot>;
}
