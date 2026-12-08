import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';

export type StudioSectionId = 'customize' | 'examples' | 'usage' | 'api' | 'styling';
export interface StudioSection {
  id: StudioSectionId;
  label: string;
  content: ReactNode;
}

/** One compact workspace. Until hydration, native disclosures keep all
 * knowledge readable without JS. After hydration, the public Tabs contract
 * keeps panels mounted, so switching sections does not reset the specimen. */
export function StudioKnowledge({ sections }: { sections: readonly StudioSection[] }) {
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<StudioSectionId>('customize');
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const root = useRef<HTMLDivElement>(null);
  const pendingAnchor = useRef<string | null>(null);
  useEffect(() => {
    const sync = () => setDirection(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    setReady(true);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const navigate = () => {
      let id: string;
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      const target = document.getElementById(id);
      if (!target || !root.current?.contains(target)) return;
      const owner = target.closest<HTMLElement>('[data-vf-docs-knowledge-panel]');
      const section = sections.find(entry => entry.id === owner?.dataset.vfDocsKnowledgePanel);
      if (!section) return;
      pendingAnchor.current = id;
      setSelected(section.id);
      // Opening ancestors also makes a deep link within a collapsed example usable.
      for (let node: HTMLElement | null = target; node && node !== root.current; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true;
      }
      requestAnimationFrame(() => {
        if (pendingAnchor.current === id && !target.closest('[hidden]')) {
          target.scrollIntoView({ block: 'start' });
          pendingAnchor.current = null;
        }
      });
    };
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [ready, sections]);
  useEffect(() => {
    if (!ready || !pendingAnchor.current) return;
    const target = document.getElementById(pendingAnchor.current);
    if (target && !target.closest('[hidden]')) {
      target.scrollIntoView({ block: 'start' });
      pendingAnchor.current = null;
    }
  }, [selected, ready]);

  const content = (section: StudioSection) => <div data-vf-docs-knowledge-panel={section.id} className="vf-docs-knowledge-panel">
    {section.content}
  </div>;
  return <div ref={root} className="vf-docs-studio-knowledge" data-vf-docs-studio-knowledge="">
    {ready ? <TabsRoot value={selected} dir={direction} activation="manual" onValueChange={value => {
      const section = sections.find(entry => entry.id === value);
      if (section) { pendingAnchor.current = null; setSelected(section.id); }
    }}>
      <TabsList aria-label="Playground sections" className="vf-docs-knowledge-tabs">
        {sections.map(section => <TabsTab key={section.id} value={section.id}>{section.label}</TabsTab>)}
      </TabsList>
      {sections.map(section => <TabsPanel key={section.id} value={section.id}>{content(section)}</TabsPanel>)}
    </TabsRoot> : <Flow gap="sm">
      {sections.map(section => section.id === 'customize' ? <div key={section.id}>{content(section)}</div> :
        <details key={section.id} className="vf-docs-knowledge-fallback">
          <summary><Text as="span" variant="label-md">{section.label}</Text></summary>
          {content(section)}
        </details>)}
    </Flow>}
  </div>;
}
