import { useSyncExternalStore } from 'react';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { Text } from '@vyrnforge/react/text';
import type { NavigationFeedback } from './navigation-feedback.ts';

/** Always mount the live region, including SSR. Only its contents subscribe. */
export function NavigationStatus({ feedback }: { feedback: NavigationFeedback }) {
  const message = useSyncExternalStore(feedback.subscribe, feedback.getSnapshot, feedback.getServerSnapshot);
  return <div className="vf-docs-route-status" role="status" aria-live="polite" aria-atomic="true" data-vf-docs-route-status="">
    {message && <Loading size="sm" className="vf-docs-route-status-card">
      <LoadingIndicator variant="spinner" />
      <Text as="span" variant="label-md">{message}</Text>
    </Loading>}
  </div>;
}
