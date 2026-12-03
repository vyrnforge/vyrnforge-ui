import { test } from 'vitest';
import { assertStructuredDialogSsr } from '../../../../../product/_test-support/ssr/structured-dialog.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DrawerRoot, DrawerHeader, DrawerTitle, DrawerBody, DrawerFooter } from '@vyrnforge/react/drawer';

test('React Drawer structured regions are SSR-safe', () => {
  const html = renderToStaticMarkup(createElement(
    DrawerRoot,
    { id: 'structured', defaultOpen: true },
    createElement(DrawerHeader, { divider: true }, createElement(DrawerTitle, null, 'Details')),
    createElement(DrawerBody, null, 'Content'),
    createElement(DrawerFooter, null, 'Actions'),
  ));
  assertStructuredDialogSsr(html, {
    'data-vf-open': true,
    'data-vf-drawer-root': true,
    'data-vf-placement': 'end',
  });
});
