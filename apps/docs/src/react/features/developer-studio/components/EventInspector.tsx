import { useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Icon } from '@vyrnforge/react/icon';
import { codeIcon } from '@vyrnforge/icons/code';
import { useStudioInteraction } from '../state/StudioStateProvider.tsx';

export function EventInspector({ ready, embedded = false }: { ready: boolean; embedded?: boolean }) {
  const id = useId();
  const { events, clear } = useStudioInteraction();
  const [filter, setFilter] = useState('');
  const names = [...new Set(events.map(event => event.name))].sort();
  const selected = names.includes(filter) ? filter : '';
  const visible = events.filter(event => !selected || event.name === selected);
  const content = <Flow gap="sm" className="vf-docs-event-log">
    <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs">
      <Text variant="body-sm" tone="secondary" role="status">{visible.length} of {events.length} recent events</Text>
      <Button type="button" size="sm" variant="ghost" disabled={!ready || !events.length} onClick={() => { setFilter(''); clear(); }}>Clear events</Button>
    </Flow>
    <Flow gap="xs">
      <label htmlFor={id}><Text as="span" variant="label-md">Filter callbacks</Text></label>
      <NativeSelect id={id} value={selected} disabled={!ready || !events.length} onChange={event => setFilter(event.currentTarget.value)}>
        <option value="">All events</option>
        {names.map(name => <option key={name} value={name}>{name}</option>)}
      </NativeSelect>
    </Flow>
    {visible.length ? <div className="vf-docs-event-table-scroll" tabIndex={0} role="region" aria-label="Scrollable event log">
      <table className="vf-docs-event-table" aria-label="Preview events">
        <thead><tr><th scope="col">#</th><th scope="col">Event / callback</th><th scope="col">Observed payload</th></tr></thead>
        <tbody>{visible.map(event => <tr key={event.id}>
          <td><bdi>{event.id}</bdi></td><td><code dir="ltr">{event.name}</code></td>
          <td>{event.payload ? <code dir="ltr">{JSON.stringify(event.payload)}</code> : <Text variant="body-sm" tone="secondary">None</Text>}</td>
        </tr>)}</tbody>
      </table>
    </div> : <Flow className="vf-docs-event-empty" gap="xs">
      <Text variant="label-md">No events yet</Text>
      <Text variant="body-sm" tone="secondary">Interact with the preview to see callbacks.</Text>
    </Flow>}
    <Text variant="body-sm" tone="secondary">Last 12 observed preview interactions. Input contents are not recorded. Not every public event is instrumented.</Text>
  </Flow>;
  if (embedded) return <Flow gap="sm" className="vf-docs-workspace-reference">
    <Text as="h3" variant="heading-sm">Preview events</Text>
    {content}
  </Flow>;
  return <details className="vf-docs-studio-events">
    <summary><span className="vf-docs-studio-event-title"><Icon icon={codeIcon} /> Interaction inspector</span><span className="vf-docs-studio-event-count" aria-hidden="true">{events.length} recent</span></summary>
    {content}
  </details>;
}
