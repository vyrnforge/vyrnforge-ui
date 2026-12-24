import { useEffect, useRef, useState } from 'react';
import { Image, type ImageProps } from '@vyrnforge/react/image';
import { Flow } from '@vyrnforge/react/layout';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { Text } from '@vyrnforge/react/text';

type Feedback = 'quiet' | 'pending' | 'loaded' | 'failed';
/** Only the documentation's externally supplied image needs async feedback.
 * Keep the native image, responsive candidates, lazy loading and alternative text.
 * A cached image must settle immediately, and an old source cannot update a new one. */
function ImageInstance(props: ImageProps) {
  const image = useRef<HTMLImageElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const [feedback, setFeedback] = useState<Feedback>('quiet');
  const knownRatio = Boolean(props.style?.aspectRatio);
  const finish = (result: 'loaded' | 'failed') => {
    settled.current = true;
    setFeedback(result);
  };
  useEffect(() => {
    const node = image.current,
      region = host.current;
    if (!node || !region || settled.current) return;
    if (node.complete) {
      finish(node.naturalWidth > 0 ? 'loaded' : 'failed');
      return;
    }
    let timer: number | undefined;
    const start = () => {
      if (timer !== undefined || settled.current) return;
      timer = window.setTimeout(
        () => {
          if (!settled.current) setFeedback('pending');
        },
        knownRatio ? 400 : 150,
      );
    };
    const observer =
      props.loading === 'lazy' && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              observer?.disconnect();
              start();
            }
          })
        : null;
    if (observer) observer.observe(region);
    else start();
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, [knownRatio, props.loading]);
  const pending = feedback === 'pending';
  return (
    <Flow
      gap="xs"
      style={{
        inlineSize: props.width ?? '100%',
        maxInlineSize: '100%',
        minInlineSize: 0,
      }}
      data-vf-docs-image-feedback={feedback}
    >
      <div ref={host} aria-busy={pending || undefined} style={{ position: 'relative', minBlockSize: 1 }}>
        <Image
          {...props}
          ref={image}
          onLoad={(event) => {
            finish('loaded');
            props.onLoad?.(event);
          }}
          onError={(event) => {
            finish('failed');
            props.onError?.(event);
          }}
        />
        {pending && knownRatio ? (
          <Skeleton
            shape="block"
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', inlineSize: '100%', blockSize: '100%' }}
          />
        ) : null}
      </div>
      {pending && !knownRatio ? (
        <Loading size="sm" aria-hidden="true">
          <LoadingIndicator />
        </Loading>
      ) : null}
      <Text as="span" variant="body-sm" tone="secondary" role="status">
        {pending ? 'Loading image…' : feedback === 'failed' ? 'Image could not be loaded.' : ''}
      </Text>
    </Flow>
  );
}
export function StudioImagePreview(props: ImageProps) {
  return <ImageInstance key={JSON.stringify([props.src, props.srcSet, props.sizes])} {...props} />;
}
