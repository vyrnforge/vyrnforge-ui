import { test } from 'vitest';
import { assertInitialDialogSsr } from '../../../../../product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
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
  const elements = readSsrOpeningTags(html);
  const root = requireSsrElement(elements, { tag: 'DIALOG', attributes: { id: 'structured' } }, 'Structured Dialog');
  assertSsrAttributes(root, { open: null }, 'Structured Dialog');
  const header = requireSsrElement(elements, { attributes: { 'data-vf-dialog-header': true } }, 'Dialog header');
  assertSsrAttributes(header, { 'data-vf-dialog-divider': true, class: 'custom-header' }, 'Dialog header');
  requireSsrElement(elements, { attributes: { 'data-vf-dialog-footer': true } }, 'Dialog footer');
});
