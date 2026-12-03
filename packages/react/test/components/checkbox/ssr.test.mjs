import { registerReactNativeControlSsrTest } from '../../../../../product/_test-support/native-controls/native-control-ssr.mjs';
await registerReactNativeControlSsrTest('checkbox');

import { test } from 'vitest';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Checkbox } from '@vyrnforge/react/checkbox';
test('Checkbox visual size maps to shared native CSS without leaking numeric size', () => {
  for (const size of ['sm', 'md', 'lg']) {
    const html = renderToStaticMarkup(h(Checkbox, { size, name: 'choice', defaultChecked: true }));
    assertSsrElement(html, { tag: 'INPUT', attributes: { name: 'choice' } }, {
      'data-vf-checkbox': true,
      'data-vf-size': size,
      size: null,
      type: 'checkbox',
      checked: true,
    }, 'React Checkbox explicit ' + size);
  }
  assertSsrElement(renderToStaticMarkup(h(Checkbox)), { tag: 'INPUT' }, {
    'data-vf-checkbox': true,
    'data-vf-size': 'md',
    size: null,
    type: 'checkbox',
  }, 'React Checkbox omitted visual size');
});
