import { useState } from 'react';
import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Input } from '@vyrnforge/react/input';
import { ReferenceTable } from './ReferenceTable.tsx';
import { Link } from '@vyrnforge/react/link';
import type { StudioReference } from '../model.ts';

export function ApiPanel({ reference, title }: { reference: StudioReference; title: string }) {
  const [query, setQuery] = useState('');
  const rows = reference.apiRows ?? [];
  const visible = rows.filter(row => [row.owner,row.name,row.type,row.description ?? ''].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    <Flow direction="inline" wrap="wrap" justify="space-between" align="center" gap="xs">
      <Text as="h3" variant="heading-sm">Public React API</Text>
      {reference.apiHref && <Link href={reference.apiHref}>{title} public React API</Link>}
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
export function CssPanel({ reference, ready, hasMeasurements, children }: { reference: StudioReference; ready: boolean; hasMeasurements: boolean; children: ReactNode }) {
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    {reference.stylesheet && <Flow gap="xs">
      <Text as="h3" variant="heading-sm">Shared stylesheet</Text>
      <Code>{reference.stylesheet}</Code>
    </Flow>}
    {hasMeasurements ? <>
      <Text as="h3" variant="heading-sm">Computed specimen styles</Text>
      <Text variant="body-sm" tone="secondary">Observed browser values and source-backed token references. Token candidates are not necessarily winning declarations.</Text>
      {!ready && <Text variant="body-sm" tone="secondary">Computed specimen styles are available after hydration.</Text>}
      {children}
    </> : <Text variant="body-sm" tone="secondary">No measurement profile is available for this capability. The stylesheet reference remains available.</Text>}
  </Flow>;
}
