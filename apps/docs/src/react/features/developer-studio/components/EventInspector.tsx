import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { codeIcon } from '@vyrnforge/icons/code';
import { useStudioInteraction } from '../state/StudioStateProvider.tsx';

export function EventInspector({ ready, embedded = false }: { ready: boolean; embedded?: boolean }) {
  const { events, clear } = useStudioInteraction();
  const content = (
      <Flow gap="sm">
        <Text variant="body-sm" tone="secondary">Recent observed preview interactions (last 12). Input contents are not recorded. Not every public event is instrumented.</Text>
        <Button type="button" size="sm" variant="ghost" disabled={!ready || !events.length} onClick={clear}>Clear events</Button>
        {events.length ? <Flow as="ol" gap="xs" aria-label="Preview events">
          {events.map(event => <li key={event.id}><Text as="span" variant="body-sm">{event.name + (event.payload ? ' ' + JSON.stringify(event.payload) : '')}</Text></li>)}
        </Flow> : <Text variant="body-sm">Interact with the preview to see callbacks.</Text>}
      </Flow>
  );
  if (embedded) return <Flow gap="sm" className="vf-docs-workspace-reference">
    <Text as="h3" variant="heading-sm">Preview events</Text>
    {content}
  </Flow>;
  return <details className="vf-docs-studio-events">
    <summary><span className="vf-docs-studio-event-title"><Icon icon={codeIcon} /> Interaction inspector</span><span className="vf-docs-studio-event-count" aria-hidden="true">{events.length} recent</span></summary>
    {content}
  </details>;
}
