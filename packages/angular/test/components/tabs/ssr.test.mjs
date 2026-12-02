import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertInitialTabsSsr } from '../../../../../product/components/composite-widgets/disclosure-view-switching/tabs/test/ssr/tabs-ssr-contract.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { requireSsrElement, assertSsrAttributes } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import {
  VfTabsListDirective,
  VfTabsPanelDirective,
  VfTabsRootDirective,
  VfTabsTabDirective,
} from '@vyrnforge/angular/tabs';

const tabsImports = [VfTabsRootDirective, VfTabsListDirective, VfTabsTabDirective, VfTabsPanelDirective];

class AppComponent {}
Component({
  selector: 'vf-tabs-ssr-test',
  standalone: true,
  imports: tabsImports,
  template: `
    <div vfTabsRoot id="account-tabs" defaultValue="overview">
      <div vfTabsList aria-label="Account sections">
        <button vfTabsTab="overview">Overview</button>
        <button vfTabsTab="billing" disabled>Billing</button>
        <button vfTabsTab="security">Security</button>
      </div>
      <div vfTabsPanel="overview">Overview panel</div>
      <div vfTabsPanel="billing">Billing panel</div>
      <div vfTabsPanel="security">Security panel</div>
    </div>
  `,
})(AppComponent);

class GeneratedIdAppComponent {}
Component({
  selector: 'vf-tabs-generated-id-ssr-test',
  standalone: true,
  imports: tabsImports,
  template: `
    <div vfTabsRoot defaultValue="first">
      <div vfTabsList aria-label="First sections"><button vfTabsTab="first">First</button></div>
      <div vfTabsPanel="first">First panel</div>
    </div>
    <div vfTabsRoot defaultValue="second">
      <div vfTabsList aria-label="Second sections"><button vfTabsTab="second">Second</button></div>
      <div vfTabsPanel="second">Second panel</div>
    </div>
  `,
})(GeneratedIdAppComponent);

async function render(component, selector) {
  return renderApplication(
    (context) => bootstrapApplication(component, { providers: [provideZonelessChangeDetection()] }, context),
    { document: `<!doctype html><html><body><${selector}></${selector}></body></html>` },
  );
}

test('Angular Tabs server output contains complete tab relationships and state', async () => {
  const html = await render(AppComponent, 'vf-tabs-ssr-test');
  assertInitialTabsSsr(html);
});

test('Angular Tabs generates unique deterministic relationship ids per application', async () => {
  const firstHtml = await render(GeneratedIdAppComponent, 'vf-tabs-generated-id-ssr-test');
  const secondHtml = await render(GeneratedIdAppComponent, 'vf-tabs-generated-id-ssr-test');

  const idsFor = (html) => readSsrOpeningTags(html)
    .filter(({ attributes }) => attributes.has('data-vf-tabs-root'))
    .map(({ attributes }) => attributes.get('id'));
  const firstIds = idsFor(firstHtml);
  const secondIds = idsFor(secondHtml);
  assert.equal(firstIds.length, 2);
  assert.ok(firstIds.every(Boolean));
  assert.notEqual(firstIds[0], firstIds[1]);
  assert.deepEqual(firstIds, secondIds);
  for (const html of [firstHtml, secondHtml]) {
    const elements = readSsrOpeningTags(html);
    for (const [rootId, value] of [[firstIds[0], 'first'], [firstIds[1], 'second']]) {
      const tabId = rootId + '-tab-' + value;
      const panelId = rootId + '-panel-' + value;
      const tab = requireSsrElement(elements, { attributes: { id: tabId } }, tabId);
      const panel = requireSsrElement(elements, { attributes: { id: panelId } }, panelId);
      assertSsrAttributes(tab, { 'aria-controls': panelId }, tabId);
      assertSsrAttributes(panel, { 'aria-labelledby': tabId }, panelId);
    }
  }
});
