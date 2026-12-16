import { useState } from 'react';
import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Input } from '@vyrnforge/react/input';
import { ReferenceTable } from './ReferenceTable.tsx';
import { Link } from '@vyrnforge/react/link';
import type { StudioReference, StudioGuideBlock, StudioGuideSection, RenderStandards } from '../model.ts';

function PublicApiReference({ reference, title, embedded = false }: { reference: StudioReference; title: string; embedded?: boolean }) {
  const [query, setQuery] = useState('');
  const rows = reference.apiRows ?? [];
  const visible = rows.filter(row => [row.owner,row.name,row.type,row.description ?? ''].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <Flow gap="sm" className={embedded ? undefined : 'vf-docs-workspace-reference'}>
    <Flow direction="inline" wrap="wrap" justify="space-between" align="center" gap="xs">
      <Text as="h3" variant="heading-sm">Public React API</Text>
      <Flow direction="inline" wrap="wrap" gap="sm">
        {reference.apiHref && <Link href={reference.apiHref}>{title} public React API</Link>}
      </Flow>
    </Flow>
    {reference.entrypoints.map(entrypoint => <Code key={entrypoint}>{entrypoint}</Code>)}
    {rows.length > 0 && <>
      <Text variant="body-sm" tone="secondary">Declared React properties and types from the public source. Inherited contracts are linked by type name, not expanded; defaults are not inferred.</Text>
      <Input type="search" aria-label="Find API declarations" placeholder="Find a prop or type…" value={query} onChange={event => setQuery(event.currentTarget.value)} />
      <Text role="status" variant="body-sm" tone="secondary">{visible.length} of {rows.length} declarations</Text>
      {visible.length > 0 ? <ReferenceTable label="Public API declarations" columns={['Declaration','Member','Type','Contract']} rows={visible.map((row,index)=>({key:row.owner + ':' + row.name + ':' + index, cells:[<Code dir="ltr">{row.owner}</Code>, <Flow gap="xs"><Code dir="ltr">{row.name}</Code>{row.description && <Text variant="body-sm" tone="secondary">{row.description}</Text>}</Flow>,<Code dir="ltr">{row.type}</Code>,row.requirement]}))} /> : <Text variant="body-sm">No matching declarations.</Text>}
    </>}
    {reference.publicTypes && <details className="vf-docs-source-disclosure"><summary>View source reference</summary><CodeBlock tabIndex={0}>{reference.publicTypes}</CodeBlock></details>}
  </Flow>;
}
function InlineGuideText({ value }: { value: string }) {
  return <>{value.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith('`') && part.endsWith('`')
    ? <Code key={index}>{part.slice(1, -1)}</Code> : part.startsWith('**') && part.endsWith('**')
      ? <Text as="strong" variant="label-md" key={index}>{part.slice(2,-2)}</Text> : part)}</>;
}
function GuideBlocks({ blocks }: { blocks: readonly StudioGuideBlock[] }) {
  return <>{blocks.map((block, index) => block.type === 'list'
    ? <Flow key={index} as="ul" gap="xs">{block.items.map((item, itemIndex) => <li key={itemIndex}><InlineGuideText value={item} /></li>)}</Flow>
    : block.type === 'code' ? <CodeBlock key={index} tabIndex={0}>{block.text}</CodeBlock>
    : <Text key={index} as="p" variant="body-sm"><InlineGuideText value={block.text} /></Text>)}</>;
}
const isStandardsSection = (section: StudioGuideSection) => /accessibility|keyboard|standards/i.test(section.heading);
function GuideSections({ sections }: { sections: readonly StudioGuideSection[] }) {
  return <>{sections.map(section => <Flow key={section.heading} gap="xs"><Text as="h4" variant="label-md">{section.heading}</Text><GuideBlocks blocks={section.blocks} /></Flow>)}</>;
}
function ComponentGuideReferences({reference, panel}: {reference:StudioReference; panel:'api'|'css'|'standards'}) {
  const sections = (reference.guidance ?? []).filter(section => {
    const destination = /styling|token|customization|appearance|sizing/i.test(section.heading) ? 'css' : /accessibility|behavior|keyboard|semantics|guidance|usage|boundaries|when to use/i.test(section.heading) ? 'standards' : 'api';
    return destination === panel;
  });
  return <>
    {panel === 'api' && Boolean(reference.examples?.length) && <details className="vf-docs-source-disclosure"><summary>Runnable examples</summary>
      <Flow as="ul" gap="xs" aria-label="Runnable examples">{reference.examples?.map(example => <li key={example.id} data-vf-docs-reference-example={example.id}>
        <Link href={example.href}>{example.title}</Link>
        {example.description && <Text as="p" variant="body-sm">{example.description}</Text>}
        {example.source && <details className="vf-docs-source-disclosure"><summary>View React TSX source</summary><CodeBlock tabIndex={0}>{example.source}</CodeBlock></details>}
        {example.styleSource && <details className="vf-docs-source-disclosure"><summary>View companion CSS</summary><CodeBlock tabIndex={0}>{example.styleSource}</CodeBlock></details>}
      </li>)}</Flow>
    </details>}
    {panel === 'api' && Boolean(reference.unpublishedExamples?.length) && <details className="vf-docs-source-disclosure" data-vf-docs-unpublished-examples=""><summary>Examples not published in this build</summary>
      <Text as="p" variant="body-sm" tone="secondary">These authored scenarios do not have a runnable documentation page in the current build.</Text>
      <Flow as="ul" gap="xs">{reference.unpublishedExamples?.map(example => <li key={example.id}>{example.title}</li>)}</Flow>
    </details>}
    {sections.length > 0 && <details className="vf-docs-source-disclosure"><summary>{panel === 'api' ? 'Setup and usage reference' : panel === 'css' ? 'Authored styling guidance' : 'Authored behavior and accessibility guidance'}</summary><GuideSections sections={sections} /></details>}
  </>;
}
export function ApiPanel({ reference, title }: { reference: StudioReference; title: string }) {
  const related = reference.related ?? [];
  const [selected, setSelected] = useState(related[0]?.unit ?? '');
  const active = related.find(entry => entry.unit === selected) ?? related[0];
  if (!reference.composition && !related.length) return <Flow gap="sm" className="vf-docs-workspace-reference"><PublicApiReference reference={reference} title={title} embedded /><ComponentGuideReferences reference={reference} panel="api" /></Flow>;
  const relatedPanel = active && <Flow gap="sm">
    <Text as="h3" variant="heading-sm">Referenced public components</Text>
    <NativeSelect aria-label="Referenced component API" value={active.unit} onChange={event => setSelected(event.currentTarget.value)}>
      {related.map(entry => <option key={entry.unit} value={entry.unit}>{entry.title}</option>)}
    </NativeSelect>
    <PublicApiReference key={active.unit} reference={active.reference} title={active.title} embedded />
  </Flow>;
  return <Flow gap="md" className="vf-docs-workspace-reference">
    {reference.composition ? <Flow gap="sm">
      <Text as="h3" variant="heading-sm">Composition contract</Text>
      <Text variant="body-sm" tone="secondary">This pattern composes public controls; it has no standalone component API. Playground configuration is not a public prop contract.</Text>
      <GuideBlocks blocks={reference.composition.intro} />
      <GuideSections sections={reference.composition.sections.filter(section => !isStandardsSection(section) && !/interactive studio/i.test(section.heading))} />
    </Flow> : <PublicApiReference reference={reference} title={title} embedded />}
    <ComponentGuideReferences reference={reference} panel="api" />
    {relatedPanel && (reference.composition ? relatedPanel : <details className="vf-docs-source-disclosure">
      <summary>Referenced public components</summary>{relatedPanel}
    </details>)}
  </Flow>;
}

export function CompositionStandardsPanel({ reference, renderStandards }: { reference: StudioReference; renderStandards?: RenderStandards | undefined }) {
  const mapped = reference.related?.filter(entry => entry.reference.standards) ?? [];
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    {reference.composition && <>
      <Text as="h3" variant="heading-sm">Composition accessibility and behavior</Text>
      <GuideSections sections={reference.composition.sections.filter(isStandardsSection)} />
      <Text variant="body-sm" tone="secondary">Referenced component mappings do not establish conformance of this composition. Validate the assembled controls and consumer behavior.</Text>
    </>}
    {reference.standards && renderStandards ? renderStandards(reference.standards) : null}
    <ComponentGuideReferences reference={reference} panel="standards" />
    {reference.composition && renderStandards && mapped.map(entry => <details key={entry.unit} className="vf-docs-source-disclosure">
      <summary>{entry.title} standards references</summary>{renderStandards(entry.reference.standards)}
    </details>)}
  </Flow>;
}

export function CssPanel({ reference, ready, hasMeasurements, children }: { reference: StudioReference; ready: boolean; hasMeasurements: boolean; children: ReactNode }) {
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    {reference.composition && <Flow gap="sm">
      <Text as="h3" variant="heading-sm">Composition styling</Text>
      {reference.composition.hooks.length > 0 && <ReferenceTable label="Composition styling hooks" columns={['Hook','Ownership']} rows={reference.composition.hooks.map(hook => ({ key: hook, cells: [<Code>{hook}</Code>, 'Authored composition guidance'] }))} />}
      <GuideSections sections={reference.composition.sections.filter(section => !isStandardsSection(section) && !/interactive studio/i.test(section.heading))} />
    </Flow>}
    {reference.related?.some(entry => entry.reference.stylesheet) && <Flow gap="xs">
      <Text as="h3" variant="heading-sm">Referenced stylesheets</Text>
      <ReferenceTable label="Referenced stylesheets" columns={['Owner','Public stylesheet']} rows={reference.related.filter(entry => entry.reference.stylesheet).map(entry => ({ key: entry.unit, cells: [entry.title, <Code>{entry.reference.stylesheet}</Code>] }))} />
    </Flow>}
    {reference.stylesheet && <Flow gap="xs">
      <Text as="h3" variant="heading-sm">Shared stylesheet</Text>
      <Code>{reference.stylesheet}</Code>
    </Flow>}
    <ComponentGuideReferences reference={reference} panel="css" />
    {hasMeasurements ? <>
      <Text as="h3" variant="heading-sm">Computed specimen styles</Text>
      <Text variant="body-sm" tone="secondary">Observed browser values and source-backed token references. Token candidates are not necessarily winning declarations.</Text>
      {!ready && <Text variant="body-sm" tone="secondary">Computed specimen styles are available after hydration.</Text>}
      {children}
    </> : <Text variant="body-sm" tone="secondary">No measurement profile is available for this capability. The source-backed styling guidance remains available.</Text>}
  </Flow>;
}
