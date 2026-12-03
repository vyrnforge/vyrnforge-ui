import { test } from 'vitest';
import { assertStructuredDialogSsr } from '../../../../../product/_test-support/ssr/structured-dialog.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AlertDialogRoot, AlertDialogHeader, AlertDialogTitle, AlertDialogBody, AlertDialogFooter } from '@vyrnforge/react/alert-dialog';

test('React AlertDialog structured regions are SSR-safe', () => {
  const html = renderToStaticMarkup(createElement(
    AlertDialogRoot,
    { id: 'structured', defaultOpen: true },
    createElement(AlertDialogHeader, { divider: true }, createElement(AlertDialogTitle, null, 'Details')),
    createElement(AlertDialogBody, null, 'Content'),
    createElement(AlertDialogFooter, null, 'Actions'),
  ));
  assertStructuredDialogSsr(html, {
    'data-vf-open': true,
    'data-vf-alert-dialog-root': true,
    'data-vf-backdrop-dismiss': null,
    role: 'alertdialog',
  });
});
