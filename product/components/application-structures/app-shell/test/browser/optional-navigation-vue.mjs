// Port-isolated public adapter fixture; only the selected framework is bundled.
const initial = { navigation: 'absent', footer: false };
const root = () => document.getElementById('root');


export async function mountVue() {
  const { createApp, h, ref, nextTick } = await import('vue');
  const { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } = await import('@vyrnforge/vue/app-shell');
  const state = ref(initial);
  createApp({
    render: () => h(AppShell, null, () => [
      h(AppShellHeader, null, () => 'Header'),
      h(AppShellBody, null, () => [
        state.value.navigation === 'absent' ? null : h(AppShellNavigation, { hidden: state.value.navigation === 'hidden' },
          () => h('nav', { 'aria-label': 'Primary' }, [h('a', { href: '#workspace' }, 'Home')])),
        h(AppShellMain, null, () => [h('h1', null, 'Workspace'), h('button', { type: 'button' }, 'Main action')]),
      ]),
      state.value.footer ? h(AppShellFooter, null, () => 'Footer') : null,
    ]),
  }).mount(root());
  window.vfSetShellState = async (next) => { state.value = next; await nextTick(); };
}
