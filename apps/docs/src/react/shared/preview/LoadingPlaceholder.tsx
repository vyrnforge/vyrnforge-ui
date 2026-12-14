import { Skeleton } from '@vyrnforge/react/skeleton';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';

export type PlaceholderLayout = 'guide' | 'studio' | 'theme' | 'icons' | 'workspace' | 'pagination';

function Lines({ count = 3 }: { count?: number }) {
  return <Flow gap="sm">{Array.from({ length: count }, (_, index) =>
    <Skeleton key={index} style={{ inlineSize: index % 3 === 2 ? '66%' : '100%' }} />)}
  </Flow>;
}
function Panel({ children }: { children: React.ReactNode }) {
  return <Flow gap="md" className="vf-docs-pending-panel">{children}</Flow>;
}
function Controls() {
  return <Flow gap="sm">{Array.from({ length: 4 }, (_, index) =>
    <Flow key={index} gap="xs"><Skeleton style={{ inlineSize: '45%' }} /><Skeleton shape="block" style={{ blockSize: '2rem' }} /></Flow>)}</Flow>;
}

/** Geometry only: no fetching, fake progress, focusable placeholders or second theme system. */
export function PlaceholderGeometry({ layout }: { layout: PlaceholderLayout }) {
  if (layout === 'pagination') return <Flow gap="md">
    <Skeleton style={{ inlineSize: '40%' }} />
    <Panel><Lines count={5} /></Panel>
    <Flow direction="inline" align="center" gap="sm" wrap="wrap">
      {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} shape="block" style={{ inlineSize: '2rem', blockSize: '2rem' }} />)}
      <Skeleton shape="block" style={{ inlineSize: '5rem', blockSize: '2rem' }} />
    </Flow>
  </Flow>;
  if (layout === 'workspace') return <Flow gap="md">
    <Skeleton shape="block" style={{ blockSize: '2.5rem' }} />
    <div className="vf-docs-pending-workspace">
      <Panel><Lines count={6} /></Panel>
      <Panel><Skeleton style={{ inlineSize: '45%' }} /><AutoGrid gap="sm" minItemSize="7rem">
        <Skeleton shape="block" /><Skeleton shape="block" />
      </AutoGrid><Lines count={4} /></Panel>
    </div>
  </Flow>;
  return <Flow gap="lg">
    <Skeleton style={{ inlineSize: '35%' }} />
    <Skeleton shape="block" style={{ inlineSize: 'min(20rem, 80%)', blockSize: '2rem' }} />
    <Lines count={2} />
    {layout === 'studio' || layout === 'theme' ? <div className="vf-docs-pending-studio">
      <Panel><Skeleton shape="block" style={{ blockSize: '2rem' }} /><Skeleton shape="block" style={{ blockSize: '12rem' }} /><Lines /></Panel>
      <Panel><Controls /></Panel>
    </div> : layout === 'icons' ? <AutoGrid gap="md" minItemSize="5rem">
      {Array.from({ length: 12 }, (_, index) => <Panel key={index}><Skeleton shape="block" style={{ inlineSize: '2rem', blockSize: '2rem', alignSelf: 'center' }} /><Skeleton /></Panel>)}
    </AutoGrid> : <Panel><Lines count={5} /><Skeleton shape="block" style={{ blockSize: '6rem' }} /></Panel>}
  </Flow>;
}

/** Local async preview: the owner controls when the placeholder is replaced. */
export function PendingPreview({ layout, message }: { layout: 'workspace' | 'pagination'; message: string }) {
  return <Flow gap="md" data-vf-docs-pending-preview={layout}>
    <Text as="p" role="status" variant="body-sm" tone="secondary">{message}</Text>
    <div aria-busy="true" aria-hidden="true"><PlaceholderGeometry layout={layout} /></div>
  </Flow>;
}
