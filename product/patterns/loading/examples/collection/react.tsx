import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { List, ListItem } from '@vyrnforge/react/list';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Text } from '@vyrnforge/react/text';

const sample = ['Design tokens', 'Components', 'Documentation'];

// A manually settled simulated request. Replace these demo transitions with
// application-owned real request state; the presentation stays the same.
function Example() {
  const [items, setItems] = useState<readonly string[] | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('No data loaded.');
  const start = () => {
    if (pending) return;
    setPending(true);
    setStatus(items ? 'Refreshing projects…' : 'Loading projects…');
  };
  const settle = (outcome: 'complete' | 'fail' | 'cancel') => {
    if (!pending) return;
    setPending(false);
    if (outcome === 'complete') {
      setItems(items ? [...sample.slice(0, 2), 'Updated documentation'] : sample);
      setStatus('Projects loaded.');
    } else {
      setStatus(outcome === 'fail'
        ? items ? 'Refresh failed. Previous projects retained.' : 'Load failed. Start again to retry.'
        : items ? 'Refresh cancelled. Previous projects retained.' : 'Load cancelled.');
    }
  };
  return <Flow gap="md" style={{ inlineSize: '100%', maxInlineSize: '32rem' }}>
    <Text as="h2" variant="heading-md">Project collection</Text>
    <Text as="p" variant="body-sm">Simulated request: choose when it completes, fails or is cancelled.</Text>
    <Flow direction="inline" wrap="wrap" gap="sm">
      <Button type="button" loading={pending} aria-disabled={pending || undefined} onClick={start}>{items ? 'Refresh projects' : 'Start load'}</Button>
      <Button type="button" variant="secondary" aria-disabled={!pending} onClick={() => settle('complete')}>Complete request</Button>
      <Button type="button" variant="secondary" aria-disabled={!pending} onClick={() => settle('fail')}>Fail request</Button>
      <Button type="button" variant="secondary" aria-disabled={!pending} onClick={() => settle('cancel')}>Cancel request</Button>
    </Flow>
    <Flow direction="inline" align="center" gap="sm">
      {pending && items ? <Loading size="sm" aria-hidden="true"><LoadingIndicator /></Loading> : null}
      <Text as="p" role="status">{status}</Text>
    </Flow>
    <Flow as="section" gap="sm" aria-label="Project results" aria-busy={pending}>
      {items ? <List aria-label="Projects" variant="divided">
        {items.map(item => <ListItem key={item}>{item}</ListItem>)}
      </List> : pending ? <Flow gap="sm" aria-hidden="true">
        {[0, 1, 2].map(row => <Skeleton key={row} shape="block" style={{ blockSize: '2.5rem' }} />)}
      </Flow> : <Text as="p" tone="secondary">No project data available.</Text>}
    </Flow>
  </Flow>;
}

createRoot(document.querySelector('#root')!).render(<Example />);
