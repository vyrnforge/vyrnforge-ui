import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Progress } from '@vyrnforge/react/progress';

test('Progress is independently importable and preserves native semantics on the server', () => {
  const html = renderToStaticMarkup(createElement(Progress, { 'aria-label': 'Upload', value: 48, max: 100 }));
  const determinate = readSsrOpeningTags(html);
  assert.equal(determinate.length, 1);
  assert.equal(determinate[0].tag, 'PROGRESS');
  assert.equal(determinate[0].attributes.get('value'), '48');
  assert.equal(determinate[0].attributes.get('max'), '100');
  assert.equal(determinate[0].attributes.get('aria-label'), 'Upload');
  const indeterminate = readSsrOpeningTags(renderToStaticMarkup(createElement(Progress, { 'aria-label': 'Preparing' })));
  assert.equal(indeterminate.length, 1);
  assert.equal(indeterminate[0].tag, 'PROGRESS');
  assert.equal(indeterminate[0].attributes.get('aria-label'), 'Preparing');
  assert.ok(!indeterminate[0].attributes.has('value'));
});
