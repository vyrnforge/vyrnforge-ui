// Port-isolated public adapter fixture; only the selected framework is bundled.
const initial = { navigation: 'absent', footer: false };

export async function mountAngular() {
  await import('@angular/compiler');
  const { Component, signal, provideZonelessChangeDetection } = await import('@angular/core');
  const { bootstrapApplication } = await import('@angular/platform-browser');
  const { VfAppShellDirective, VfAppShellHeaderDirective, VfAppShellBodyDirective, VfAppShellNavigationDirective, VfAppShellMainDirective, VfAppShellFooterDirective } = await import('@vyrnforge/angular/app-shell');
  class ShellTest {
    state = signal(initial);
  }
  Component({
    selector: 'vf-optional-shell-test',
    standalone: true,
    imports: [VfAppShellDirective, VfAppShellHeaderDirective, VfAppShellBodyDirective, VfAppShellNavigationDirective, VfAppShellMainDirective, VfAppShellFooterDirective],
    template: `<div vfAppShell>
      <header vfAppShellHeader>Header</header>
      <div vfAppShellBody>
        @if (state().navigation !== 'absent') {
          <aside vfAppShellNavigation [attr.hidden]="state().navigation === 'hidden' ? '' : null">
            <nav aria-label="Primary"><a href="#workspace">Home</a></nav>
          </aside>
        }
        <main vfAppShellMain><h1>Workspace</h1><button type="button">Main action</button></main>
      </div>
      @if (state().footer) { <footer vfAppShellFooter>Footer</footer> }
    </div>`,
  })(ShellTest);
  const app = await bootstrapApplication(ShellTest, { providers: [provideZonelessChangeDetection()] });
  window.vfSetShellState = (state) => {
    app.components[0].instance.state.set(state);
    app.tick();
  };
}
