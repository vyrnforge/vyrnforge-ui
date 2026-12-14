import { Flow } from '@vyrnforge/react/layout';
import { Link } from '@vyrnforge/react/link';
import { GuideHeader } from './GuideLayout.tsx';
import type { DocsLinks } from '../../app/page-model.ts';
export function ColorGuide({ links }: { links: DocsLinks }) {
  return <Flow as="article" gap="md" className="vf-docs-article">
    <GuideHeader title="Theme Studio has moved" description="Palette editing, semantic tokens and theme exports now share one workspace." />
    <Link href={links.builder}>Open Theme Studio</Link>
    <Link href={links.tokens}>Explore design tokens</Link>
  </Flow>;
}
