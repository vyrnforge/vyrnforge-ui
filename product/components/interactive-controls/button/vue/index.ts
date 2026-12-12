import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';

import type { ButtonVariant, ButtonSize } from './property-types.js';
export type { ButtonVariant, ButtonSize } from './property-types.js';

export const Button = defineComponent({
  name: 'VfButton',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<ButtonVariant>, default: 'primary' },
    size: String as PropType<ButtonSize>,
    loading: { type: Boolean, default: false },
    iconOnly: { type: Boolean, default: false }
  },
  setup(props, { attrs, slots }) {
    return () => h('button', {
      ...attrs,
      'data-vf-button': '',
      'data-vf-variant': props.variant,
      'data-vf-size': props.size,
      'data-vf-icon-only': props.iconOnly ? '' : undefined,
      'data-vf-loading': props.loading ? '' : undefined,
      'aria-busy': props.loading ? 'true' : attrs['aria-busy']
    }, slots.default?.());
  }
});

export type FabShape = 'rounded' | 'round' | 'square';
export type FabTone = 'accent' | 'neutral' | 'success' | 'danger' | 'warning' | 'info';

/** Named presentation over the native Button renderer. */
export const Fab = defineComponent({
  name: 'VfFab',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<'primary' | 'secondary'>, default: 'primary' },
    size: { type: String as PropType<ButtonSize>, default: 'md' },
    loading: { type: Boolean, default: false },
    extended: { type: Boolean, default: false },
    shape: { type: String as PropType<FabShape>, default: 'rounded' },
    tone: { type: String as PropType<FabTone>, default: 'accent' }
  },
  setup(props, { attrs, slots }) {
    return () => h(Button, {
      type: 'button',
      ...attrs,
      variant: props.variant,
      size: props.size,
      loading: props.loading,
      iconOnly: !props.extended,
      'data-vf-fab': '',
      'data-vf-fab-shape': props.shape,
      'data-vf-fab-tone': props.tone
    }, slots);
  }
});
