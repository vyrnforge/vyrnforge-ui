import { useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Icon } from '@vyrnforge/react/icon';
import { codeIcon } from '@vyrnforge/icons/code';
import { EVENT_HISTORY_LIMIT, useStudioInteraction } from '../state/StudioStateProvider.tsx';

export function EventInspector({ ready, embedded = false, focusPreview }: { ready: boolean; embedded?: boolean; focusPreview?: () => void }) {
  const id = useId();
  const { events, clear } = useStudioInteraction();
  const [filter, setFilter] = useState('');
  const names = [...new Set(events.map(event => event.name))].sort();
  const selected = names.includes(filter) ? filter : '';
  const visible = events.filter(event => !selected || event.name === selected).slice().reverse();
  const content = <Flow gap="sm" className="vf-docs-event-log">
    <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="xs">
      <Flow gap="xs">
        <Text as="h3" variant="heading-sm">Event history</Text>
        <Text variant="body-sm" tone="secondary">Up to {EVENT_HISTORY_LIMIT} entries · newest first</Text>
      </Flow>
      <Button type="button" size="sm" variant="ghost" disabled={!ready || !events.length} onClick={() => { setFilter(''); clear(); }}>Clear events</Button>
    </Flow>
    <Flow direction="inline" align="center" wrap="wrap" gap="sm" className="vf-docs-event-filter">
      <label htmlFor={id}><Text as="span" variant="label-md">Filter callbacks</Text></label>
      <NativeSelect id={id} value={selected} disabled={!ready || !events.length} onChange={event => setFilter(event.currentTarget.value)}>
        <option value="">All events</option>
        {names.map(name => <option key={name} value={name}>{name}</option>)}
      </NativeSelect>
      <Text variant="body-sm" tone="secondary" role="status" className="vf-docs-event-status">{visible.length} of {events.length} recent events</Text>
    </Flow>
    {visible.length ? <div className="vf-docs-event-table-scroll" tabIndex={0} role="region" aria-label="Scrollable event log">
      <table className="vf-docs-event-table" aria-label="Preview events">
        <thead><tr><th scope="col">Time</th><th scope="col">Event / callback</th><th scope="col">Observed payload</th></tr></thead>
        <tbody>{visible.map(event => <tr key={event.id}>
          <td><time dateTime={new Date(event.time).toISOString()} dir="ltr">{new Date(event.time).toISOString().slice(11, 23)}Z</time></td><td><Code dir="ltr">{event.name}</Code></td>
          <td>{event.payload ? <Code dir="ltr">{JSON.stringify(event.payload)}</Code> : <Text variant="body-sm" tone="secondary">None</Text>}</td>
        </tr>)}</tbody>
      </table>
    </div> : <Flow className="vf-docs-event-empty" gap="sm" align="center">
      <Icon icon={codeIcon} size="lg" />
      <Text variant="label-md">Ready to capture events</Text>
      <Text variant="body-sm" tone="secondary">Interact with the preview to see callbacks.</Text>
      {focusPreview && <Button size="sm" variant="ghost" disabled={!ready} onClick={focusPreview}>Focus the preview</Button>}
    </Flow>}
    <Text variant="body-sm" tone="secondary">Times are UTC. Observed preview interactions only; input contents are not recorded. Not every public event is instrumented.</Text>
  </Flow>;
  if (embedded) return <Flow gap="sm" className="vf-docs-workspace-reference">
    {content}
  </Flow>;
  return <details className="vf-docs-studio-events">
    <summary><span className="vf-docs-studio-event-title"><Icon icon={codeIcon} /> Interaction inspector</span><span className="vf-docs-studio-event-count" aria-hidden="true">{events.length} recent</span></summary>
    {content}
  </details>;
}
