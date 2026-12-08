import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import type { ComponentRelation } from '../model.ts';

export function ComponentRelationships({ relations, links, id }: { relations: readonly ComponentRelation[]; links: Record<string, string>; id: string }) {
  return <Flow as="section" className="vf-docs-component-relationships" gap="sm" id={id} aria-label="Component relationships">
    <Text as="h3" variant="heading-sm">Component relationships</Text>
    {relations.length ? <Flow gap="sm">
      <Text variant="body-sm" tone="secondary">Reused library components and patterns in this implementation.</Text>
      <AutoGrid as="ul" minItemSize="12rem" gap="sm" className="vf-docs-component-relationship-list">
        {relations.map(relation => <li key={relation.target}><Flow gap="xs">
          {links[relation.target] ? <Link href={links[relation.target]}>{relation.label}</Link> : <Text as="span">{relation.label}</Text>}
          <Text variant="body-sm" tone="secondary">{relation.target.startsWith('pattern:') ? 'Reusable pattern' : 'Reused component'}</Text>
        </Flow></li>)}
      </AutoGrid>
    </Flow> : <Text variant="body-sm" tone="secondary">No direct references to other VyrnForge components were resolved.</Text>}
  </Flow>;
}
