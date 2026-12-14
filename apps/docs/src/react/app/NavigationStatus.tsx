import { useSyncExternalStore } from 'react';
import { Progress } from '@vyrnforge/react/progress';
import { Text } from '@vyrnforge/react/text';
import { PlaceholderGeometry } from '../shared/preview/LoadingPlaceholder.tsx';
import type { NavigationFeedback } from './navigation-feedback.ts';

/** Keep the live region outside the busy region, including during SSR. */
export function NavigationStatus({ feedback }: { feedback: NavigationFeedback }) {
  const { message, phase } = useSyncExternalStore(feedback.subscribe, feedback.getSnapshot, feedback.getServerSnapshot);
  return <>
    <div role="status" aria-live="polite" aria-atomic="true" data-vf-visually-hidden="" data-vf-docs-route-status="">{message}</div>
    {(phase === 'progress' || phase === 'skeleton') && <div className="vf-docs-route-progress" data-vf-docs-route-progress="">
      <Progress aria-label="Loading documentation" />
    </div>}
  </>;
}

/** Previous route content remains mounted; CSS preserves it when focus is within main. */
export function NavigationSkeleton({ feedback }: { feedback: NavigationFeedback }) {
  const { message, layout, phase } = useSyncExternalStore(feedback.subscribe, feedback.getSnapshot, feedback.getServerSnapshot);
  return phase === 'skeleton' ? <div className="vf-docs-route-skeleton" data-vf-docs-route-skeleton={layout} aria-hidden="true">
    <Text as="p" variant="label-md" tone="secondary">{message}</Text>
    <PlaceholderGeometry layout={layout} />
  </div> : null;
}
