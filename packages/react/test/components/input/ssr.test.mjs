import { test } from 'vitest';
import { assertInputSsr } from '../../../../../product/components/interactive-controls/input/test/ssr/input-ssr-contract.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Input } from '@vyrnforge/react/input';

test('React Input preserves native input semantics and attributes during SSR', () => {
  const html = renderToStaticMarkup(createElement(Input, { id: 'email', type: 'email', name: 'email', required: true, readOnly: true, defaultValue: 'a@example.com', 'aria-describedby': 'help' }));
  assertInputSsr(html);
});
