import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { CodeBlock } from '@vyrnforge/react/code';
import { ExampleFrame } from '../../../shared/preview/ExampleFrame.tsx';

interface StudioExampleProps {
  topic: string;
  title: string;
  topicId: string;
  example: { id: string; title: string; source: string };
  exampleId: string;
  href: string;
  frameTitle: string;
  frameHeight: string;
  children: ReactNode;
}

/** Compact, independently opened executable example. The authored topic and
 * example retain their stable anchors and source, without a separate article. */
export function StudioExample({ topic, title, topicId, example, exampleId, href, frameTitle, frameHeight, children }: StudioExampleProps) {
  return <details id={topicId} className="vf-docs-knowledge-example" data-vf-docs-example-topic={topic}>
    <summary><Text as="span" variant="label-md">{title}</Text></summary>
    <Flow gap="md" className="vf-docs-knowledge-example-body">
      {children}
      <article id={exampleId} className="vf-docs-example" data-vf-docs-studio-example={example.id} aria-label={example.title + ' example'}>
        <ExampleFrame className="vf-docs-react-example-frame" title={frameTitle} src={href} sandbox="allow-scripts" loading="lazy" style={{ minBlockSize: frameHeight }} />
        <details className="vf-docs-source-disclosure">
          <summary>{example.id.endsWith('/basic') ? 'View checked-in React source' : 'View React TSX source'}</summary>
          <CodeBlock tabIndex={0}>{example.source}</CodeBlock>
        </details>
      </article>
    </Flow>
  </details>;
}
