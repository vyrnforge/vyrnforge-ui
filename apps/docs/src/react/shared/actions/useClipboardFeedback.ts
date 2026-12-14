import { useEffect, useRef, useState } from 'react';

interface CopyAction {
  key: string;
  text: string;
  success: string;
  fallback?: () => string;
}
const failureMessage = 'Clipboard unavailable. Select and copy the code manually.';

/** Documentation-owned clipboard presentation. Keep the real write in the user
 * gesture, serialize writes within the owner, and suppress stale feedback.
 * No synthetic delay, no global task controller, and no public component API. */
export function useClipboardFeedback(identity: string) {
  const active = useRef(false);
  const mounted = useRef(false);
  const scope = useRef(0);
  const [pending, setPending] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    setFeedback('');
    return () => { scope.current++; };
  }, [identity]);

  async function copy(action: CopyAction) {
    if (active.current) return;
    active.current = true;
    const current = scope.current;
    setPending(action.key);
    setFeedback('');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(action.text);
      if (mounted.current && current === scope.current) setFeedback(action.success);
    } catch {
      if (mounted.current && current === scope.current) setFeedback(action.fallback?.() ?? failureMessage);
    } finally {
      active.current = false;
      if (mounted.current) setPending(null);
    }
  }
  return { copy, pending, feedback: pending ? 'Copying…' : feedback };
}
