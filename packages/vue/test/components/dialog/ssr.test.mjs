import { test } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { DialogBody, DialogClose, DialogDescription, DialogRoot, DialogTitle } from '@vyrnforge/vue/dialog';

test('Vue Dialog SSR exposes intent and relationships without claiming native modality', async () => {
  const app = createSSRApp({
    render: () => h(DialogRoot, {
      id: 'profile-dialog',
      defaultOpen: true,
      descriptionId: 'profile-dialog-description',
    }, () => [
      h(DialogTitle, {}, () => 'Edit profile'),
      h(DialogDescription, { id: 'profile-dialog-description' }, () => 'Update your profile.'),
      h(DialogBody, {}, () => 'Body'),
      h(DialogClose, {}, () => 'Close'),
    ]),
  });
  const html = await renderToString(app);
  assertInitialDialogSsr(html);
});
