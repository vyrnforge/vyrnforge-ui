import { test } from 'vitest';
import { assertInitialListboxSsr } from '../../../../../product/components/composite-widgets/collection-selection/listbox/test/ssr/listbox-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { ListboxOption, ListboxRoot } from '@vyrnforge/vue/listbox';

test('Vue Listbox SSR exposes one initial sequential tab stop', async () => {
  const app = createSSRApp({
    render: () => h(ListboxRoot, { id: 'items', defaultValue: 'one', 'aria-label': 'Choose an item' }, () => [
      h(ListboxOption, { id: 'one', value: 'one' }, () => 'One'),
      h(ListboxOption, { id: 'disabled', value: 'disabled', disabled: true }, () => 'Disabled'),
      h(ListboxOption, { id: 'three', value: 'three' }, () => 'Three'),
    ]),
  });
  const html = await renderToString(app);

  assertInitialListboxSsr(html);
});
