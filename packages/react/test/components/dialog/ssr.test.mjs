import { test } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import { assertStructuredDialogSsr } from '../../../../../product/_test-support/ssr/structured-dialog.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from '@vyrnforge/react/dialog';

test('React Dialog SSR exposes intent and relationships without claiming native modality', () => {
  const html = renderToStaticMarkup(createElement(
    DialogRoot,
    { id: 'profile-dialog', defaultOpen: true, descriptionId: 'profile-dialog-description' },
    createElement(DialogTitle, null, 'Edit profile'),
    createElement(DialogDescription, { id: 'profile-dialog-description' }, 'Update your profile.'),
    createElement(DialogBody, null, 'Body'),
    createElement(DialogClose, null, 'Close'),
  ));

  assertInitialDialogSsr(html);
});

test('structured Dialog regions preserve authored attributes and native SSR visibility', () => {
  const html = renderToStaticMarkup(createElement(
    DialogRoot,
    { id: 'structured', descriptionId: 'details' },
    createElement(DialogHeader, { divider: true, className: 'custom-header' },
      createElement(DialogTitle, null, 'Details'),
      createElement(DialogDescription, { id: 'details' }, 'Description')),
    createElement(DialogBody, null, 'Content'),
    createElement(DialogFooter, null, createElement(DialogClose, null, 'Close')),
  ));
  assertStructuredDialogSsr(html, { 'data-vf-open': null }, { class: 'custom-header' });
});
