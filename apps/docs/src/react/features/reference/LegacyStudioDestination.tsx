import { useEffect } from 'react';

/** Retain known hash destinations without restoring retired duplicate panels. */
export function LegacyStudioDestination({ targets }: { targets: Readonly<Record<string, string>> }) {
  useEffect(() => {
    const navigate = () => {
      let id: string;
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      const destination = targets[id];
      if (destination && destination !== window.location.hash) window.location.replace(destination);
    };
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [targets]);
  return null;
}
