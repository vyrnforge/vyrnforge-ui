import { test } from 'vitest';
import { assertOpenToastSsr } from '../../../../../product/components/composite-widgets/feedback/toast/test/ssr/toast-ssr-contract.mjs';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ToastClose, ToastDescription, ToastRoot, ToastTitle, ToastViewport } from '@vyrnforge/react/toast';

test('React Toast server render emits stable semantics without client effects', () => {
  let requested = 0;
  const html = renderToString(
    React.createElement(ToastViewport, { id: 'viewport' },
      React.createElement(ToastRoot, { id: 'toast', open: true, duration: 1, onOpenChange: () => { requested += 1; } },
        React.createElement(ToastTitle, null, 'Saved'),
        React.createElement(ToastDescription, null, 'Your changes are available.'),
        React.createElement(ToastClose, { 'aria-label': 'Tutup notifikasi' }, '×'),
      ),
    ),
  );
  assertOpenToastSsr(html);
  assert.equal(requested, 0);
});
