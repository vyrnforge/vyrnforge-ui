import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@vyrnforge/react/button';

test('React Button server output is native-complete and loading remains enabled', () => {
  const html = renderToStaticMarkup(createElement(Button, { loading: true, type: 'submit', name: 'save', value: 'yes' }, 'Save'));
  const nativeButton = /^<button\b[^>]*>/.exec(html)?.[0];
  assert.ok(nativeButton, 'SSR must render a native button');
  assert.match(nativeButton, /\stype="submit"/);
  assert.match(nativeButton, /\sname="save"/);
  assert.match(nativeButton, /\svalue="yes"/);
  assert.match(nativeButton, /data-vf-button=""/);
  assert.match(nativeButton, /data-vf-variant="primary"/);
  assert.match(nativeButton, /data-vf-size="md"/);
  assert.match(nativeButton, /data-vf-loading=""/);
  assert.match(nativeButton, /aria-busy="true"/);
  assert.doesNotMatch(nativeButton, /\s(?:disabled|aria-disabled)(?:[\s=>])/);
  assert.match(html, />Save<\/button>$/);
});
