import { mountDom } from './optional-navigation.mjs';
const root = () => document.getElementById('root');
export async function mountElements() {
  const { defineAppShellElements, VfAppShellElement } = await import('@vyrnforge/elements/app-shell');
  defineAppShellElements();
  mountDom(true);
  if (!(root().firstElementChild instanceof VfAppShellElement)) throw new Error('AppShell was not upgraded');
}
