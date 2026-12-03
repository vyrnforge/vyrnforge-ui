import { test } from 'vitest';
import { assertLoadingButtonSsr } from '../../../../../product/components/interactive-controls/button/test/ssr/button-ssr-contract.mjs';
import assert from 'node:assert/strict';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { VfButtonDirective } from '@vyrnforge/angular/button';

class AppComponent {}
Component({
  selector: 'vf-button-ssr-test',
  standalone: true,
  imports: [VfButtonDirective],
  template: '<button vfButton loading aria-busy="false" name="save" value="yes">Save</button><button vfButton aria-busy="false" id="consumer-busy">Status</button>'
})(AppComponent);

test('Angular Button server output keeps native form participation and busy-state ownership', async () => {
  const html = await renderApplication(
    (context) => bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-button-ssr-test></vf-button-ssr-test></body></html>' }
  );
  assertLoadingButtonSsr(html);

  const consumerBusyButton = html.match(/<button\b[^>]*\bid="consumer-busy"[^>]*>/)?.[0];
  assert.ok(consumerBusyButton);
  assert.match(consumerBusyButton, /aria-busy="false"/);
  assert.doesNotMatch(consumerBusyButton, /data-vf-loading|\sdisabled(?:[\s=>])/);
});
