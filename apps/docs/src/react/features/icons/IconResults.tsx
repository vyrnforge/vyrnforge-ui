import { memo } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { Button } from '@vyrnforge/react/button';
import { Text } from '@vyrnforge/react/text';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import type { Artwork } from './artwork.ts';
import type { IconEntry } from './icon-model.ts';

const IconCard = memo(function IconCard({ entry, selected, artwork, onSelect }: { entry: IconEntry; selected: boolean | undefined; artwork: Artwork; onSelect: (name: string) => void }) {
  return <li><Button type="button" variant="ghost" size="md" aria-pressed={selected} aria-haspopup={selected === undefined ? 'dialog' : undefined} data-vf-docs-icon-card={entry.name} onClick={() => onSelect(entry.name)}>
    <Icon icon={entry.definition} {...artwork} /><Text as="span" variant="body-sm">{entry.name}</Text>
  </Button></li>;
});
export const IconResults = memo(function IconResults({ matches, selectedName, artwork, onSelect }: { matches: readonly IconEntry[]; selectedName: string | undefined; artwork: Artwork; onSelect: (name: string) => void }) {
  return <Flow gap="sm" className="vf-docs-icon-results">
    {matches.length ? <AutoGrid as="ul" gap="sm" minItemSize="7rem" className="vf-docs-icon-grid">
      {matches.map(entry => (
        <IconCard key={entry.name} entry={entry}
          selected={selectedName === undefined ? undefined : selectedName === entry.name}
          artwork={artwork} onSelect={onSelect} />
      ))}
    </AutoGrid> : <Text as="p" className="vf-docs-icon-empty">No implemented icons match those filters. Try another name or category.</Text>}
  </Flow>;
});
