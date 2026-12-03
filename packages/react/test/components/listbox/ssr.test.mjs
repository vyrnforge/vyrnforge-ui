import { test } from 'vitest';
import { assertInitialListboxSsr } from '../../../../../product/components/composite-widgets/collection-selection/listbox/test/ssr/listbox-ssr-contract.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ListboxOption, ListboxRoot } from '@vyrnforge/react/listbox';

test('React Listbox SSR exposes one initial sequential tab stop', () => {
  const html = renderToStaticMarkup(createElement(
    ListboxRoot,
    { id: 'items', defaultValue: 'one', 'aria-label': 'Choose an item' },
    createElement(ListboxOption, { id: 'one', value: 'one' }, 'One'),
    createElement(ListboxOption, { id: 'disabled', value: 'disabled', disabled: true }, 'Disabled'),
    createElement(ListboxOption, { id: 'three', value: 'three' }, 'Three'),
  ));

  assertInitialListboxSsr(html);
});
