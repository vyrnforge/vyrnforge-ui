import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';

type ExampleFrameProps = Omit<ComponentPropsWithoutRef<'iframe'>, 'src' | 'srcDoc' | 'title'> & {
  src: string;
  title: string;
};
type FrameFeedback = 'quiet' | 'pending' | 'slow' | 'settled';

/** Native loading remains authoritative; the wrapper only presents pending feedback.
 * SSR keeps the real iframe and no mask. An opaque sandbox cannot be inspected:
 * a non-sensitive readiness reply covers a load completed before hydration.
 * Native load (including a browser error document) ends the visual wait; it does
 * not claim the example ran successfully. A timeout offers the full example
 * without covering a frame indefinitely. */
function FrameInstance({ src, title, onLoad, ...attributes }: ExampleFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const settled = useRef(false);
  const [feedback, setFeedback] = useState<FrameFeedback>('quiet');
  useEffect(() => {
    const node = frame.current;
    if (!node || settled.current) return;
    let started = false;
    let delayed: number | undefined;
    let timeout: number | undefined;
    function clearTimers() {
      window.clearTimeout(delayed);
      window.clearTimeout(timeout);
    }
    function ready(event: MessageEvent) {
      if (event.source !== node?.contentWindow || event.data?.type !== 'vf-docs-example-ready') return;
      settled.current = true;
      clearTimers();
      setFeedback('settled');
    }
    function start() {
      if (started || settled.current) return;
      started = true;
      // The document may already be loaded before React hydrated its parent.
      node?.contentWindow?.postMessage({ type: 'vf-docs-example-ready-query' }, '*');
      delayed = window.setTimeout(() => {
        if (!settled.current) setFeedback('pending');
      }, 400);
      timeout = window.setTimeout(() => {
        if (!settled.current) setFeedback('slow');
      }, 15000);
    }
    window.addEventListener('message', ready);
    // A native lazy frame in a closed disclosure or offscreen must not show
    // pending UI or begin its fallback timer before it is needed.
    const observer = typeof IntersectionObserver !== 'undefined' ?
      new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer?.disconnect();
          start();
        }
      }) : null;
    if (observer) observer.observe(node);
    else if (node.getClientRects().length) start();
    return () => {
      observer?.disconnect();
      clearTimers();
      window.removeEventListener('message', ready);
    };
  }, []);
  const pending = feedback === 'pending';
  return <div className="vf-docs-embedded-example" data-vf-docs-example-feedback={feedback}>
    <span data-vf-visually-hidden="" role="status" aria-live="polite">{pending ? 'Loading ' + title + '…' : ''}</span>
    <div className="vf-docs-embedded-example-content" aria-busy={pending || undefined}>
      <iframe {...attributes} ref={frame} title={title} src={src} onLoad={event => {
        settled.current = true;
        setFeedback('settled');
        onLoad?.(event);
      }} />
      {pending && <div className="vf-docs-embedded-example-placeholder" aria-hidden="true" data-vf-docs-example-placeholder="">
        <Flow gap="sm">
          <Text as="p" variant="label-md" tone="secondary">Loading example…</Text>
          <Skeleton style={{ inlineSize: '45%' }} />
          <Skeleton shape="block" style={{ blockSize: '2rem', inlineSize: 'min(16rem, 80%)' }} />
          <Skeleton style={{ inlineSize: '65%' }} />
        </Flow>
      </div>}
    </div>
    {feedback === 'slow' && <Text as="p" variant="body-sm" role="status">This example is taking longer than expected. <Link href={src} target="_blank" rel="noopener noreferrer">Open example in a new tab</Link>.</Text>}
  </div>;
}

export function ExampleFrame(props: ExampleFrameProps) {
  return <FrameInstance key={props.src} {...props} />;
}
