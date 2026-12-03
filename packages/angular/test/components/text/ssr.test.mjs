import { test } from 'vitest';
import { assertTextSsr } from '../../../../../product/components/elemental-primitives/typography/text/test/ssr/text-ssr-contract.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { VfTextDirective } from '@vyrnforge/angular/text';

class AppComponent {}
Component({
  selector: 'vf-text-ssr-test',
  standalone: true,
  imports: [VfTextDirective],
  template: `
    <h2 vfText variant="heading-md" id="title">Typography</h2>
    <blockquote vfText variant="body-lg" cite="https://example.com/source">Quotation</blockquote>
    <time vfText variant="caption" datetime="2026-11-10">November 10</time>
    <mark vfText variant="body-md">Highlighted</mark>
  `
})(AppComponent);

test('Angular Text decorates approved authored native elements during SSR', async () => {
  const html = await renderApplication(
    (context) => bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-text-ssr-test></vf-text-ssr-test></body></html>' }
  );

  assertTextSsr(html, { headingTag: 'H2', headingId: 'title', headingVariant: 'heading-md' });
});
