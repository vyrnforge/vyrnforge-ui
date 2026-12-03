import { test } from 'vitest';
import { assertLoadingButtonSsr } from '../../../../../product/components/interactive-controls/button/test/ssr/button-ssr-contract.mjs';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@vyrnforge/react/button';

test('React Button server output is native-complete and loading remains enabled', () => {
  const html = renderToStaticMarkup(createElement(Button, { loading: true, type: 'submit', name: 'save', value: 'yes' }, 'Save'));
  const button = assertLoadingButtonSsr(html);
  assert.equal(button.attributes.get('type'), 'submit');
  assert.match(html, />Save<\/button>$/);
});
