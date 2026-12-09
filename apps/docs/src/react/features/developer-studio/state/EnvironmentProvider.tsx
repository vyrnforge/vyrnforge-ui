import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { savedTheme, themeDefinitions } from '../../../../../react-theme-authoring.mjs';
import type { ThemeDefinition } from '@vyrnforge/react';

export type PreviewWidth = 'fluid' | '320' | '480' | '768' | '1024';
export type PreviewAppearance = 'inherit' | 'light' | 'dark';
export type PreviewDirection = 'inherit' | 'ltr' | 'rtl';
export type PreviewDensity = 'inherit' | 'comfortable' | 'compact';
export type SavedThemeMode = 'default' | 'light' | 'dark';
type ThemeDraft = ReturnType<typeof savedTheme>;

export function useEnvironmentState(studio: boolean) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<ThemeDraft>(null);
  const [themeMode, setThemeMode] = useState<SavedThemeMode>('default');
  const [themeNotice, setThemeNotice] = useState('');
  const [previewWidth, setPreviewWidth] = useState<PreviewWidth>('fluid');
  const [previewTheme, setPreviewTheme] = useState<PreviewAppearance>('inherit');
  const [previewDirection, setPreviewDirection] = useState<PreviewDirection>('inherit');
  const [previewDensity, setPreviewDensity] = useState<PreviewDensity>('inherit');
  const [documentDirection, setDocumentDirection] = useState<'ltr' | 'rtl'>('ltr');
  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    if (!studio) return;
    const sync = () => setDocumentDirection(document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    return () => observer.disconnect();
  }, [studio]);
  const theme = useMemo<ThemeDefinition | null>(() => draft && themeMode !== 'default' ? themeDefinitions(draft)[themeMode]?.theme ?? null : null, [draft, themeMode]);
  function reloadTheme() {
    try {
      const next = savedTheme(window.localStorage);
      setDraft(next);
      setThemeMode(next ? 'light' : 'default');
      setThemeNotice(next ? 'Loaded ' + next.name : 'Save a local draft in Theme Studio first.');
    } catch (error) {
      setThemeNotice('Unable to load theme: ' + (error instanceof Error ? error.message : String(error)));
    }
  }
  function resetPreview() {
    setPreviewWidth('fluid'); setPreviewTheme('inherit'); setPreviewDirection('inherit'); setPreviewDensity('inherit');
    setThemeMode('default'); setThemeNotice('');
  }
  return { ready, draft, themeMode, setThemeMode, themeNotice, theme, reloadTheme, resetPreview,
    previewWidth, setPreviewWidth, previewTheme, setPreviewTheme, previewDirection, setPreviewDirection,
    previewDensity, setPreviewDensity, documentDirection };
}
const EnvironmentContext = createContext<ReturnType<typeof useEnvironmentState> | null>(null);
export function EnvironmentProvider({ studio, children }: { studio: boolean; children: ReactNode }) {
  return <EnvironmentContext.Provider value={useEnvironmentState(studio)}>{children}</EnvironmentContext.Provider>;
}
export function useStudioEnvironment() {
  const value = useContext(EnvironmentContext);
  if (!value) throw new Error('Studio environment requires EnvironmentProvider');
  return value;
}
