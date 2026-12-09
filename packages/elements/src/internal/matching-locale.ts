// Native language lookup remains a port-local browser concern.
export function matchingLocale(root: HTMLElement): string[] {
  const language = root.closest('[lang]')?.getAttribute('lang');
  if (!language) return [];
  try {
    return Intl.getCanonicalLocales(language);
  } catch {
    return [];
  }
}
