import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { requireSsrElement, assertSsrAttributes } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { VfSideNavLinkDirective } from '@vyrnforge/angular/side-nav';

const values = ['step', 'page', 'location', 'false', 'date', 'time', 'true', null];
const overrides = ['omitted', 'false', 'true'];

// Preserve all 8 x 3 cases for each authored binding kind, using one
// server render per binding kind instead of one bootstrap per combination.
for (const kind of ['static', 'bound']) {
  test('Angular SideNav SSR: all ' + kind + ' authored and convenience combinations', async () => {
    const cases = values.flatMap((authored) => overrides.map((override) => ({ authored, override })));
    const template = cases.map(({ authored, override }, index) => {
      const attribute = kind === 'bound'
        ? '[aria-current]="cases[' + index + '].authored"'
        : authored === null ? '' : 'aria-current="' + authored + '"';
      const convenience = override === 'omitted' ? '' : '[vfSideNavCurrent]="' + override + '"';
      return '<a id="case-' + index + '" vfSideNavLink href="/destination" ' + attribute + ' ' + convenience + '>Destination</a>';
    }).join('');
    class App { cases = cases; }
    Component({ selector: 'vf-side-nav-current-ssr', standalone: true,
      imports: [VfSideNavLinkDirective], template })(App);
    const html = await renderApplication(
      (context) => bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }, context),
      { document: '<!doctype html><html><body><vf-side-nav-current-ssr></vf-side-nav-current-ssr></body></html>' },
    );
    const elements = readSsrOpeningTags(html);
    assert.equal(elements.filter(({ tag }) => tag === 'A').length, cases.length);
    for (const [index, { authored, override }] of cases.entries()) {
      const label = kind + ' authored=' + authored + ' convenience=' + override;
      const anchor = requireSsrElement(elements, { tag: 'A', attributes: { id: 'case-' + index } }, label);
      assertSsrAttributes(anchor, {
        href: '/destination', 'data-vf-side-nav-link': true,
        'aria-current': override === 'true' ? 'page' : authored,
        'data-vf-current': override === 'true' ? 'true' : null,
      }, label);
    }
  });
}

test('native Web hook in Angular leaves explicit attribute binding consumer-owned', async () => {
  class App { authored = 'location'; }
  Component({
    selector: 'vf-side-nav-native-ssr',
    standalone: true,
    template: '<a data-vf-side-nav-link [attr.aria-current]="authored" href="/destination">Destination</a>',
  })(App);
  const html = await renderApplication(
    context => bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-side-nav-native-ssr></vf-side-nav-native-ssr></body></html>' },
  );
  assert.match(html, /<a\b[^>]*aria-current="location"/);
});
