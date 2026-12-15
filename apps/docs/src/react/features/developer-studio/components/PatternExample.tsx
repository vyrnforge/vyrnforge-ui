import { useEffect, useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { ExampleFrame } from '../../../shared/preview/ExampleFrame.tsx';
import type { StudioMember, RenderStandards } from '../model.ts';
import { SourceCodePanel } from './SourcePanel.tsx';
import { StudioKnowledge } from './StudioKnowledge.tsx';
import type { StudioSection, StudioSectionId } from './StudioKnowledge.tsx';
import { ApiPanel, CssPanel, CompositionStandardsPanel } from './ReferencePanels.tsx';
import { ComponentInsightsPanel } from './ComponentInsightsPanel.tsx';

export function PatternExample({ member, ready, compact = false, renderStandards }: { member: StudioMember; ready: boolean; compact?: boolean | undefined; renderStandards?: RenderStandards | undefined }) {
  const id = useId();
  const [selected, setSelected] = useState(member.examples[0]?.id);
  const [section, setSection] = useState<StudioSectionId>('playground');
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  useEffect(() => {
    if (!compact) return;
    const sync = () => setDirection(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    return () => observer.disconnect();
  }, [compact]);
  const example = member.examples.find(entry => entry.id === selected) ?? member.examples[0];
  if (!example) return null;
  const preview = <>
    {!compact && <Text as="p">Composition pattern. These are checked-in executable examples, not a separate component API or a synthetic measurement profile.</Text>}
    <Flow gap="xs" className={compact ? 'vf-docs-pattern-toolbar' : undefined}>
      <label htmlFor={id} data-vf-text="" data-vf-text-variant="label-md">Pattern example</label>
      <NativeSelect id={id} value={example.id} disabled={!ready} onChange={event => setSelected(event.currentTarget.value)}>
        {member.examples.map(entry => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
      </NativeSelect>
    </Flow>
    {example.standalone ? <Flow gap="sm" data-vf-docs-referenced-example="">
      <Text as="p">This checked-in composition runs in its own document so real URL history, deep links and route focus remain intact.</Text>
      <Link href={example.href} target="_blank" rel="noopener noreferrer">Open standalone example (new tab)</Link>
    </Flow> : <ExampleFrame key={example.id} className="vf-docs-react-example-frame" title={'Family pattern: ' + example.title}
      src={example.href} sandbox={member.exampleFrame?.forms ? 'allow-scripts allow-forms' : 'allow-scripts'}
      style={{ minBlockSize: member.exampleFrame?.size === 'tall' ? '19rem' : '14rem' }} />}
  </>;
  const source = <details className="vf-docs-source-disclosure"><summary>View checked-in React source</summary><CodeBlock tabIndex={0}>{example.source}</CodeBlock></details>;
  const referenceSource = <SourceCodePanel key={example.id} source={example.source} developerStudio ready={ready} compact checkedIn />;
  const reference = member.reference;
  const sections: StudioSection[] = [{ id: 'playground', label: 'Playground', content: referenceSource }];
  if (reference?.composition) {
    sections.push({ id: 'api', label: 'API', content: <ApiPanel reference={reference} title={member.title} /> });
    sections.push({ id: 'css', label: 'CSS', content: <CssPanel reference={reference} ready={ready} hasMeasurements={false}>{null}</CssPanel> });
    sections.push({ id: 'standards', label: 'Standards', content: <CompositionStandardsPanel reference={reference} renderStandards={renderStandards} /> });
  } else if (reference?.standards && renderStandards) {
    sections.push({ id: 'standards', label: 'Standards', content: <div className="vf-docs-workspace-reference">{renderStandards(reference.standards)}</div> });
  }
  if (reference?.insights) sections.push({ id: 'insights', label: 'Insights', content: <ComponentInsightsPanel insights={reference.insights} /> });
  return <Flow gap="md" data-vf-docs-family-pattern-example={example.id} className={compact ? 'vf-docs-pattern-workspace' : undefined} data-vf-docs-compact-workspace={compact ? '' : undefined}>
    {compact ? sections.length > 1 ? <StudioKnowledge selected={section} onSelect={setSection} direction={direction} ready={ready} before={preview} sections={sections} /> : <>{preview}<div id="studio-playground">{referenceSource}</div></> : <>{preview}{source}</>}
  </Flow>;
}
