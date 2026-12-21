import { defineComponent, h } from 'vue';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '@vyrnforge/vue/menu';
export const SplitButtonRoot = defineComponent({
  name: 'SplitButtonRoot',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () =>
      h(MenuRoot, null, { default: () => h('div', { ...attrs, 'data-vf-split-button-root': '' }, slots.default?.()) });
  },
});
export const SplitButtonAction = defineComponent({
  name: 'SplitButtonAction',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () =>
      h(
        'button',
        { ...attrs, type: (attrs.type as string | undefined) ?? 'button', 'data-vf-split-button-action': '' },
        slots.default?.(),
      );
  },
});
export const SplitButtonTrigger = defineComponent({
  name: 'SplitButtonTrigger',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h(MenuTrigger, { ...attrs, 'data-vf-split-button-trigger': '' }, slots);
  },
});
export const SplitButtonContent = MenuContent;
export const SplitButtonItem = MenuItem;
