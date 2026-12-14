import { useCallback, useEffect, useRef, useState } from 'react';
import { syncSelectionPreviewTheme } from '../shared/preview/selection-theme.ts';

export type DocsTheme = 'light' | 'dark' | 'system';
export function useTheme() {
  const [theme, setTheme] = useState<DocsTheme>('light');
  useEffect(() => {
    try {
      const stored = localStorage.getItem('vf-docs-theme');
      if (stored === 'light' || stored === 'dark' || stored === 'system') setTheme(stored);
    } catch { /* Optional browser preference. */ }
  }, []);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.vfTheme = theme === 'system' ? (media?.matches ? 'dark' : 'light') : theme;
      document.querySelectorAll('[data-vf-docs-react-selection-example] iframe').forEach(syncSelectionPreviewTheme);
    };
    apply();
    media?.addEventListener('change', apply);
    return () => media?.removeEventListener('change', apply);
  }, [theme]);
  const change = useCallback((value: DocsTheme) => {
    setTheme(value);
    try { localStorage.setItem('vf-docs-theme', value); } catch { /* Optional. */ }
  }, []);
  return { theme, change };
}
export function useShellNavigation(focusAvailable: boolean) {
  const [mobile, setMobile] = useState(false);
  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  // Breakpoint changes, not page changes, reset responsive expansion.
  useEffect(() => {
    const media = matchMedia('(max-width: 48rem)');
    const sync = () => {
      if (media.matches && navRef.current?.contains(document.activeElement)) menuRef.current?.focus();
      setMobile(media.matches);
      setExpanded(!media.matches);
    };
    sync();
    setReady(true);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (!mobile && !focusAvailable && document.activeElement === menuRef.current) {
      (navRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? navRef.current?.querySelector<HTMLElement>('a[href]') ?? mainRef.current)?.focus();
    }
  }, [mobile, focusAvailable]);
  useEffect(() => {
    if (!mobile || !expanded) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (navRef.current?.contains(document.activeElement) || document.activeElement === menuRef.current)) {
        setExpanded(false); menuRef.current?.focus();
      }
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [mobile, expanded]);
  return { mobile, ready, expanded, setExpanded, navRef, menuRef, mainRef, visible: (!mobile && !focusAvailable) || expanded };
}
