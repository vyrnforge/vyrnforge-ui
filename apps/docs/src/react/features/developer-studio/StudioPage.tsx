import { Flow } from '@vyrnforge/react/layout';
import { Link } from '@vyrnforge/react/link';
import { Text } from '@vyrnforge/react/text';
import { DocumentationStudio } from './DocumentationStudio.tsx';
import type { StudioPageModel } from './model.ts';

export interface ReviewDestination {
  unit: string;
  title: string;
  href: string;
  guideHref: string;
  apiHref: string | null;
}
interface StudioPageLinks {
  studioPage?: StudioPageModel | null;
  componentRelationLinks?: Record<string, string>;
  studioReview?: readonly ReviewDestination[];
}

export function StudioPage({ links }: { links: StudioPageLinks }) {
  const current = links.studioPage?.current;
  const destinations = links.studioReview ?? [];
  const destination = destinations.find(item => item.unit === current?.unit);
  if (!current || !destination) return <Text as="h1" variant="heading-lg">Developer Studio unavailable</Text>;
  return <Flow as="article" gap="md" className="vf-docs-studio-page" data-vf-docs-studio-page="">
    <Flow as="header" gap="sm">
      <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="sm">
        <Text as="h1" variant="heading-lg">Developer Studio</Text>
        <Flow direction="inline" wrap="wrap" gap="sm">
          <Link href={destination.guideHref}>Component guide</Link>
          {destination.apiHref ? <Link href={destination.apiHref}>API reference</Link> : null}
        </Flow>
      </Flow>
      <Text as="p" variant="body-sm" tone="secondary">{current.purpose}</Text>
    </Flow>
    <Flow as="nav" direction="inline" wrap="wrap" gap="xs" aria-label="Studio components" className="vf-docs-studio-destinations">
      {destinations.map(item => <Link key={item.unit} href={item.href}
        aria-current={item.unit === current.unit ? 'page' : undefined}>{item.title}</Link>)}
    </Flow>
    <DocumentationStudio links={links} standalone />
  </Flow>;
}
