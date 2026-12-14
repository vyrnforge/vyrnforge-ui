import type { PlaceholderLayout } from '../shared/preview/LoadingPlaceholder.tsx';

type Phase = 'idle' | 'waiting' | 'progress' | 'skeleton';
interface FeedbackSnapshot { message: string; layout: PlaceholderLayout; phase: Phase }
const idle: FeedbackSnapshot = { message: '', layout: 'guide', phase: 'idle' };

/** Loading updates notify only the status and placeholder, never the shell or mounted preview. */
export function createNavigationFeedback() {
  let snapshot = idle;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => idle,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(message: string, layout: PlaceholderLayout = 'guide', phase: Phase = 'waiting') {
      const next = message ? { message, layout, phase } : idle;
      if (snapshot.message === next.message && snapshot.layout === next.layout && snapshot.phase === next.phase) return;
      snapshot = next;
      for (const listener of [...listeners]) listener();
    },
  };
}
export type NavigationFeedback = ReturnType<typeof createNavigationFeedback>;
