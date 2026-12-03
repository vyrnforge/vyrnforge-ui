import { test } from 'vitest';
import { assertDecorativeIconSsr, assertMeaningfulIconSsr } from '../../../../../product/components/elemental-primitives/media/icon/test/ssr/icon-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Icon } from '@vyrnforge/vue/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';

test('Vue Icon SSR preserves decorative and meaningful accessibility contracts', async () => {
  const decorative = await renderToString(createSSRApp({ render: () => h(Icon, { icon: bookmarkIcon }) }));
  assertDecorativeIconSsr(decorative);
  const meaningful = await renderToString(createSSRApp({ render: () => h(Icon, { icon: bookmarkIcon, variant: 'filled', shape: 'sharp', label: 'Saved' }) }));
  assertMeaningfulIconSsr(meaningful);
});
