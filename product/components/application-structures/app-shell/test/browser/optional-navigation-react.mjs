// Port-isolated public adapter fixture; only the selected framework is bundled.
const initial = { navigation: 'absent', footer: false };
const root = () => document.getElementById('root');


export async function mountReact() {
  const { createElement: h } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { flushSync } = await import('react-dom');
  const { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } = await import('@vyrnforge/react/app-shell');
  const app = createRoot(root());
  const render = (state) => flushSync(() => app.render(
    h(AppShell, null,
      h(AppShellHeader, null, 'Header'),
      h(AppShellBody, null,
        state.navigation === 'absent' ? null : h(AppShellNavigation, { hidden: state.navigation === 'hidden' },
          h('nav', { 'aria-label': 'Primary' }, h('a', { href: '#workspace' }, 'Home'))),
        h(AppShellMain, null, h('h1', null, 'Workspace'), h('button', { type: 'button' }, 'Main action'))),
      state.footer ? h(AppShellFooter, null, 'Footer') : null)
  ));
  render(initial);
  window.vfSetShellState = render;
}
