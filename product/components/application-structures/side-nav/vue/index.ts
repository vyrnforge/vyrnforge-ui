import { defineComponent, h, type PropType } from 'vue';

function region(name: string, tag: string, hook: string) {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(tag, { ...attrs, [hook]: '' }, slots.default?.());
    },
  });
}

export const SideNav = defineComponent({
  name: 'VfSideNav',
  inheritAttrs: false,
  props: {
    variant: String as PropType<'subtle' | 'filled' | 'outlined' | 'minimal'>,
    size: String as PropType<'sm' | 'md' | 'lg'>,
    orientation: String as PropType<'vertical' | 'horizontal'>,
    collapsed: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => h('nav', {
      ...attrs,
      'data-vf-side-nav': '',
      ...(props.variant === undefined ? {} : { 'data-vf-variant': props.variant }),
      ...(props.size === undefined ? {} : { 'data-vf-size': props.size }),
      ...(props.orientation === undefined ? {} : { 'data-vf-orientation': props.orientation }),
      ...(props.collapsed === undefined ? {} : { 'data-vf-collapsed': props.collapsed ? 'true' : undefined }),
    }, slots.default?.());
  },
});

export const SideNavGroup = region('VfSideNavGroup', 'section', 'data-vf-side-nav-group');
export const SideNavGroupLabel = region('VfSideNavGroupLabel', 'h2', 'data-vf-side-nav-group-label');
export const SideNavList = region('VfSideNavList', 'ul', 'data-vf-side-nav-list');
export const SideNavItem = region('VfSideNavItem', 'li', 'data-vf-side-nav-item');

export const SideNavLink = defineComponent({
  name: 'VfSideNavLink',
  inheritAttrs: false,
  props: { current: { type: Boolean, default: false } },
  setup(props, { attrs, slots }) {
    return () => {
      const decorated = !!(slots.leading || slots.trailing);
      return h('a', {
        ...attrs,
        'data-vf-side-nav-link': '',
        'data-vf-current': props.current ? 'true' : undefined,
        'aria-current': props.current ? 'page' : (attrs['aria-current'] as string | undefined),
      }, decorated ? [
        slots.leading ? h('span', { 'data-vf-side-nav-leading': '', 'aria-hidden': 'true' }, slots.leading()) : null,
        h('span', { 'data-vf-side-nav-label': '' }, slots.default?.()),
        slots.trailing ? h('span', { 'data-vf-side-nav-trailing': '' }, slots.trailing()) : null,
      ] : slots.default?.());
    };
  },
});
