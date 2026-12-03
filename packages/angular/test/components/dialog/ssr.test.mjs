import { test } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import {
  VfDialogBodyDirective,
  VfDialogCloseDirective,
  VfDialogDescriptionDirective,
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
    VfDialogCloseDirective,
  ],
  template: `
    <dialog vfDialogRoot id="profile-dialog" defaultOpen descriptionId="profile-dialog-description">
      <h2 vfDialogTitle>Edit profile</h2>
      <p vfDialogDescription id="profile-dialog-description">Update your profile.</p>
      <div vfDialogBody>Body</div>
      <button vfDialogClose>Close</button>
    </dialog>
  `,
})(AppComponent);

test('Angular Dialog SSR exposes intent and relationships without claiming native modality', async () => {
  const html = await renderApplication(
    (context) => bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><vf-dialog-ssr-test></vf-dialog-ssr-test></body></html>' },
  );

  assertInitialDialogSsr(html);
});
