import { test } from 'vitest';
import { assertTextareaSsr } from '../../../../../product/components/interactive-controls/textarea/test/ssr/textarea-ssr-contract.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Textarea } from '@vyrnforge/react/textarea';

test('React Textarea preserves native textarea semantics and attributes during SSR', () => {
  const html = renderToStaticMarkup(createElement(Textarea, { id: 'notes', name: 'notes', rows: 4, cols: 30, wrap: 'soft', required: true, readOnly: true, defaultValue: 'alpha\nbeta', 'aria-describedby': 'help' }));
  assertTextareaSsr(html);
});
