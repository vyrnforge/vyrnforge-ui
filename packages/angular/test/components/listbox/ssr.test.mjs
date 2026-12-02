import { test } from 'vitest';
import { assertInitialListboxSsr } from '../../../../../product/components/composite-widgets/collection-selection/listbox/test/ssr/listbox-ssr-contract.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { VfListboxOptionDirective, VfListboxRootDirective } from '@vyrnforge/angular/listbox';

class AppComponent {}
Component({
  selector: 'vf-listbox-ssr-test',
  standalone: true,
  imports: [VfListboxRootDirective, VfListboxOptionDirective],
  template: `
    <div id="items" vfListboxRoot defaultValue="one" aria-label="Choose an item">
      <div id="one" vfListboxOption="one">One</div>
      <div id="disabled" vfListboxOption="disabled" [disabled]="true">Disabled</div>
      <div id="three" vfListboxOption="three">Three</div>
    </div>
  `,
})(AppComponent);

test('Angular Listbox SSR exposes one initial sequential tab stop', async () => {
  const html = await renderApplication(
    (context) => bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-listbox-ssr-test></vf-listbox-ssr-test></body></html>' },
  );

  assertInitialListboxSsr(html);
});
