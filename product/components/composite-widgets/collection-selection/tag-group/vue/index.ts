import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';
import { attachRemovalFocus } from './removal-focus.js';
const removeSelector = 'button[data-vf-tag-group-remove]';

export const TagGroupRoot = defineComponent({
  name: 'TagGroupRoot',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const root = ref<HTMLElement | null>(null);
    let cleanup: (() => void) | undefined;
    onMounted(() => {
      if (root.value && typeof MutationObserver !== 'undefined')
        cleanup = attachRemovalFocus(root.value, removeSelector);
    });
    onBeforeUnmount(() => cleanup?.());
    return () =>
      h(
        'div',
        {
          ...attrs,
          ref: root,
          role: (attrs.role as string | undefined) ?? 'list',
          tabindex: attrs.tabindex ?? attrs.tabIndex ?? -1,
          'data-vf-tag-group-root': '',
        },
        slots.default?.(),
      );
  },
});
export const TagGroupItem = defineComponent({
  name: 'TagGroupItem',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () =>
      h(
        'div',
        { ...attrs, role: (attrs.role as string | undefined) ?? 'listitem', 'data-vf-tag-group-item': '' },
        slots.default?.(),
      );
  },
});
export const TagGroupRemove = defineComponent({
  name: 'TagGroupRemove',
  inheritAttrs: false,
  props: { label: String },
  setup(p, { attrs, slots }) {
    return () =>
      h(
        'button',
        {
          ...attrs,
          type: (attrs.type as string | undefined) ?? 'button',
          'aria-label': (attrs['aria-label'] as string | undefined) ?? p.label,
          'data-vf-tag-group-remove': '',
        },
        slots.default?.() ?? '×',
      );
  },
});
