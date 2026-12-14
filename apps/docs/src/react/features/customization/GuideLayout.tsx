import { useClipboardFeedback } from '../../shared/actions/useClipboardFeedback.ts';
import type { ReactNode } from 'react';
import { CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';

export function GuideLayout({ children, sections }: { children: ReactNode; sections: readonly { id: string; title: string }[] }) {
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout">{children}
    <aside className="vf-docs-toc-region"><nav className="vf-docs-toc" aria-label="On this page">
      <Text as="p">On this page</Text>
      <ol>{sections.map(entry => <li key={entry.id}><Link href={'#' + entry.id}>{entry.title}</Link></li>)}</ol>
    </nav></aside>
  </div>;
}
export function GuideHeader({ title, description }: { title: string; description: string }) {
  return <header className="vf-docs-component-header">
    <Text as="p" className="vf-docs-eyebrow">Foundations / Customization</Text>
    <Text as="h1" variant="heading-lg">{title}</Text>
    <Text as="p" variant="body-lg">{description}</Text>
  </header>;
}
export function GuideSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <Flow as="section" gap="md" aria-labelledby={id}><Text as="h2" variant="heading-md" id={id}>{title}</Text>{children}</Flow>;
}
export function CodeExample({ source, label = 'Example source' }: { source: string; label?: string }) {
  const { copy, pending, feedback } = useClipboardFeedback(source);
  const copied = feedback === 'Code copied to clipboard';
  return <div className="vf-docs-customization-code">
    <Flow direction="inline" wrap="wrap" justify="space-between" align="center" gap="sm">
      <Text as="span" variant="body-sm">{label}</Text>
      <Button type="button" size="sm" variant="ghost" loading={pending !== null} aria-disabled={pending !== null || undefined} onClick={() => void copy({ key: 'source', text: source, success: 'Code copied to clipboard' })}>{copied ? 'Copied' : 'Copy code'}</Button>
    </Flow>
    <CodeBlock tabIndex={0}>{source}</CodeBlock>
    <Text as="span" role="status" className="vf-docs-customization-copy-status" aria-live="polite">{feedback}</Text>
  </div>;
}
