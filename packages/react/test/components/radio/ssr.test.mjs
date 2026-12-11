import { registerReactNativeControlSsrTest } from '../../../../../product/_test-support/native-controls/native-control-ssr.mjs';
await registerReactNativeControlSsrTest('radio');

import { test } from 'vitest';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Radio } from '@vyrnforge/react/radio';

test('Radio preserves explicit size and omits the marker for scoped defaults', () => {
  for (const size of [undefined, 'sm', 'md', 'lg']) {
    assertSsrElement(renderToStaticMarkup(h(Radio, { size })), { tag: 'INPUT' }, {
      'data-vf-radio': true, 'data-vf-size': size ?? null, size: null, type: 'radio',
    }, 'React Radio size ' + size);
  }
});
