import { registerAngularNativeControlSsrTest } from '../../../../../product/_test-support/native-controls/native-control-ssr.mjs';
await registerAngularNativeControlSsrTest('toggle-button');

import { test } from 'vitest';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';

test('Angular icon-only ToggleButton SSR maps boolean input to square mode without changing semantics', async () => {
  await import('@angular/compiler');
  const { Component, provideZonelessChangeDetection } = await import('@angular/core');
  const { bootstrapApplication } = await import('@angular/platform-browser');
  const { renderApplication } = await import('@angular/platform-server');
  const { VfToggleButtonDirective } = await import('@vyrnforge/angular/toggle-button');
  class App {}
  Component({ selector: 'vf-icon-toggle-ssr', standalone: true,
    imports: [VfToggleButtonDirective],
    template: '<button vfToggleButton iconOnly type="button" aria-label="Pin document"><svg aria-hidden="true"></svg></button>' })(App);
  const html = await renderApplication((ctx) => bootstrapApplication(App,
    { providers: [provideZonelessChangeDetection()] }, ctx),
    { document: '<!doctype html><html><body><vf-icon-toggle-ssr></vf-icon-toggle-ssr></body></html>' });
  assertSsrElement(html, { tag: 'BUTTON', attributes: { 'aria-label': 'Pin document' } }, {
    'data-vf-toggle-button': true,
    'data-vf-button': true,
    'data-vf-icon-only': true,
    'aria-pressed': 'false',
    type: 'button',
  }, 'angular icon-only ToggleButton');
});
