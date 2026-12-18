import {
  computed,
  defineComponent,
  h,
  type PropType,
  type SlotsType,
} from 'vue';

import type {
  ButtonVariant,
  ButtonTone,
  ButtonSize,
  ButtonShape,
  ButtonWidth,
  ButtonElevation,
  ButtonType,
} from '../shared/property-types.js';

import {
  resolveButtonProperties,
} from '../shared/defaults.js';

import {
  useActionGroup,
  useActionActivation,
  renderActionContent,
  type VueActionSlots,
  type ActionClickListener,
} from '../../shared/vue/index.js';

export type {
  ButtonVariant,
  ButtonTone,
  ButtonSize,
  ButtonShape,
  ButtonWidth,
  ButtonElevation,
  ButtonType,
} from '../shared/property-types.js';

export const Button = defineComponent({
  name: 'VfButton',

  inheritAttrs: false,

  props: {
    variant: String as PropType<ButtonVariant>,

    tone: String as PropType<ButtonTone>,

    size: String as PropType<ButtonSize>,

    shape: String as PropType<ButtonShape>,

    width: String as PropType<ButtonWidth>,

    elevation: String as PropType<ButtonElevation>,

    type: String as PropType<ButtonType>,

    disabled: {
      type: Boolean,
      default: false,
    },

    loading: {
      type: Boolean,
      default: false,
    },

    iconOnly: {
      type: Boolean,
      default: false,
    },
  },

  slots: Object as SlotsType<VueActionSlots>,

  setup(props, { attrs, slots }) {
    const group = useActionGroup();

    const resolved = computed(() =>
      resolveButtonProperties(
        {
          ...(props.variant !== undefined && {
            variant: props.variant,
          }),

          ...(props.tone !== undefined && {
            tone: props.tone,
          }),

          ...(props.size !== undefined && {
            size: props.size,
          }),

          ...(props.shape !== undefined && {
            shape: props.shape,
          }),

          ...(props.width !== undefined && {
            width: props.width,
          }),

          ...(props.elevation !== undefined && {
            elevation: props.elevation,
          }),

          ...(props.type !== undefined && {
            type: props.type,
          }),

          disabled: props.disabled,
          loading: props.loading,
          iconOnly: props.iconOnly,
        },

        group?.value,
      ),
    );

    const handleClick = useActionActivation({
      disabled: () =>
        resolved.value.disabled,

      ariaDisabled: () =>
        attrs['aria-disabled'] === true ||
        attrs['aria-disabled'] === 'true',

      onClick: () =>
        attrs.onClick as
        | ActionClickListener
        | undefined,
    });

    return () => {
      const state = resolved.value;

      const {
        onClick: _consumerClick,
        ...nativeAttrs
      } = attrs;

      return h(
        'button',
        {
          ...nativeAttrs,

          type: state.type,

          disabled: state.disabled,

          onClick: handleClick,

          'aria-busy':
            state.loading
              ? 'true'
              : nativeAttrs['aria-busy'],

          'data-vf-action': '',

          'data-vf-button': '',

          'data-vf-variant':
            state.variant,

          'data-vf-tone':
            state.tone,

          'data-vf-size':
            state.size,

          'data-vf-shape':
            state.shape,

          'data-vf-width':
            state.width,

          'data-vf-elevation':
            state.elevation,

          'data-vf-legacy-variant':
            state.legacyVariant,

          'data-vf-legacy-paint':
            state.legacyPaint
              ? ''
              : undefined,

          'data-vf-loading':
            state.loading
              ? ''
              : undefined,

          'data-vf-icon-only':
            state.iconOnly
              ? ''
              : undefined,
        },

        renderActionContent(
          slots,
          {
            loading: state.loading,
            iconOnly: state.iconOnly,
          },
        ),
      );
    };
  },
});
// Compatibility until FAB has its own owner.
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
