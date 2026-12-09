import { test, expect } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from '@vyrnforge/vue/dialog';

test('Vue Dialog SSR exposes intent and relationships without claiming native modality', async () => {
  const app = createSSRApp({
    render: () => h(DialogRoot, {
      id: 'profile-dialog',
      defaultOpen: true,
      descriptionId: 'profile-dialog-description',
    }, () => [
      h(DialogHeader, { divider: true }, () => [
        h(DialogTitle, {}, () => 'Edit profile'),
        h(DialogDescription, { id: 'profile-dialog-description' }, () => 'Update your profile.'),
      ]),
      h(DialogBody, {}, () => 'Body'),
      h(DialogFooter, { divider: false }, () => h(DialogClose, {}, () => 'Close')),
    ]),
  });
  const html = await renderToString(app);
  assertInitialDialogSsr(html);
  const header = html.match(/<div[^>]*data-vf-dialog-header[^>]*>/)?.[0];
  const footer = html.match(/<div[^>]*data-vf-dialog-footer[^>]*>/)?.[0];
  expect(header).toContain('data-vf-dialog-divider');
  expect(footer).toBeDefined();
  expect(footer).not.toContain('data-vf-dialog-divider');
});
