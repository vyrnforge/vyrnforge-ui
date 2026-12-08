import { test, expect } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import {
  VfDialogBodyDirective,
  VfDialogCloseDirective,
  VfDialogDescriptionDirective,
  VfDialogFooterDirective,
  VfDialogHeaderDirective,
  VfDialogRootDirective,
  VfDialogTitleDirective,
} from '@vyrnforge/angular/dialog';

class AppComponent {}
Component({
  selector: 'vf-dialog-ssr-test',
  standalone: true,
  imports: [
    VfDialogRootDirective,
    VfDialogTitleDirective,
    VfDialogDescriptionDirective,
    VfDialogBodyDirective,
    VfDialogHeaderDirective,
    VfDialogFooterDirective,
    VfDialogCloseDirective,
  ],
  template: `
    <dialog vfDialogRoot id="profile-dialog" defaultOpen descriptionId="profile-dialog-description">
      <div vfDialogHeader divider>
        <h2 vfDialogTitle>Edit profile</h2>
        <p vfDialogDescription id="profile-dialog-description">Update your profile.</p>
      </div>
      <div vfDialogBody>Body</div>
      <div vfDialogFooter [divider]="false"><button vfDialogClose>Close</button></div>
    </dialog>
  `,
})(AppComponent);

test('Angular Dialog SSR exposes intent and relationships without claiming native modality', async () => {
  const html = await renderApplication(
    (context) => bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-dialog-ssr-test></vf-dialog-ssr-test></body></html>' },
  );

  assertInitialDialogSsr(html);
  const header = html.match(/<div[^>]*data-vf-dialog-header[^>]*>/)?.[0];
  const footer = html.match(/<div[^>]*data-vf-dialog-footer[^>]*>/)?.[0];
  expect(header).toContain('data-vf-dialog-divider');
  expect(footer).toBeDefined();
  expect(footer).not.toContain('data-vf-dialog-divider');
});
