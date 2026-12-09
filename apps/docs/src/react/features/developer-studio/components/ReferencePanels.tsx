import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import type { StudioReference } from '../model.ts';

export function ApiPanel({ reference, title }: { reference: StudioReference; title: string }) {
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    <Text as="h3" variant="heading-sm">Public React API</Text>
    {reference.entrypoints.map(entrypoint => <Code key={entrypoint}>{entrypoint}</Code>)}
    {reference.publicTypes && <CodeBlock tabIndex={0}>{reference.publicTypes}</CodeBlock>}
    {reference.apiHref && <Link href={reference.apiHref}>{title} public React API</Link>}
  </Flow>;
}
export function CssPanel({ reference, ready, children }: { reference: StudioReference; ready: boolean; children: ReactNode }) {
  return <Flow gap="sm" className="vf-docs-workspace-reference">
    {reference.stylesheet && <Flow gap="xs">
      <Text as="h3" variant="heading-sm">Shared stylesheet</Text>
      <Code>{reference.stylesheet}</Code>
    </Flow>}
    {!ready && <Text variant="body-sm" tone="secondary">Computed specimen styles are available after hydration.</Text>}
    {children}
  </Flow>;
}
