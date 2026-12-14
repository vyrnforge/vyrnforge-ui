/** A route-local feedback channel. Loading updates must not render the shell,
 * navigation tree or mounted destination content. */
export function createNavigationFeedback() {
  let message = '';
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => message,
    getServerSnapshot: () => '',
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(next: string) {
      if (next === message) return;
      message = next;
      for (const listener of [...listeners]) listener();
    },
  };
}
export type NavigationFeedback = ReturnType<typeof createNavigationFeedback>;
