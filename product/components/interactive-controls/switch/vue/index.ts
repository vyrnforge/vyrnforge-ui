import { defineComponent, h, nextTick, onMounted, onBeforeUnmount, ref, useId, mergeProps } from 'vue';
import type { PropType } from 'vue';
import { connectSwitch } from '@vyrnforge/web/switch';

export const Switch = defineComponent({
  name: 'VfSwitch',
  inheritAttrs: false,
  props: {
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    shape: String as PropType<'pill' | 'rounded' | 'square'>,
    variant: { type: String as PropType<'filled' | 'outlined'>, default: 'filled' },
    color: { type: String as PropType<'accent' | 'success' | 'warning' | 'info' | 'danger'>, default: 'accent' },
    label: String,
    labelPlacement: { type: String as PropType<'start' | 'end'>, default: 'end' },
    loading: Boolean,
    readOnly: Boolean,
    modelValue: { type: Boolean, default: undefined },
    trackLabels: Object as PropType<{ checked?: string; unchecked?: string }>,
  },
  emits: { 'update:modelValue': (_value: boolean) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const native = ref<HTMLInputElement | null>(null);
    const generatedId = useId();
    let disconnect: (() => void) | undefined;
    expose({ input: native, focus: () => native.value?.focus() });
    onMounted(() => { if (native.value) disconnect = connectSwitch(native.value); });
    onBeforeUnmount(() => disconnect?.());
    return () => {
      const id = String(attrs.id ?? generatedId);
      const locked = props.loading || props.readOnly || attrs['aria-disabled'] === 'true' || attrs['aria-disabled'] === true ||
        attrs['aria-readonly'] === 'true' || attrs['aria-readonly'] === true || attrs['aria-busy'] === 'true' || attrs['aria-busy'] === true;
      const content = (checked: boolean, area: 'thumb' | 'track') => {
        const state = checked ? 'checked' : 'unchecked';
        const name = area === 'thumb' ? (checked ? 'checkedThumb' : 'uncheckedThumb') : (checked ? 'checkedTrack' : 'uncheckedTrack');
        const text = area === 'track' ? props.trackLabels?.[state] : undefined;
        return h('span', { ['data-vf-switch-' + state]: '', ...(area === 'track' && props.trackLabels ? { 'data-vf-switch-track-label': '' } : {}) },
          text !== undefined ? text : slots[name]?.());
      };
      const text = props.label != null || slots.label ? h('label', { for: id, 'data-vf-switch-label-text': '' }, slots.label?.() ?? props.label) : null;
      return h('span', { 'data-vf-switch-label': '', dir: attrs.dir }, [
        props.labelPlacement === 'start' ? text : null,
        h('span', { 'data-vf-switch-presentation': '', 'data-vf-size': props.size, 'data-vf-shape': props.shape,
          'data-vf-variant': props.variant, 'data-vf-color': props.color, 'data-vf-switch-labels': props.trackLabels ? '' : undefined }, [
          h('input', mergeProps(attrs, {
            ref: native, id, type: 'checkbox', role: 'switch', 'data-vf-switch': '',
            ...(props.modelValue !== undefined ? { checked: props.modelValue } : {}),
            'aria-readonly': props.readOnly ? true : attrs['aria-readonly'],
            'aria-busy': props.loading ? true : attrs['aria-busy'],
            'aria-disabled': props.loading ? true : attrs['aria-disabled'],
            onClickCapture: (event: MouseEvent) => { if (locked) { event.preventDefault(); event.stopImmediatePropagation(); } },
            onChange: (event: Event) => {
              if (locked) return;
              const input = event.currentTarget as HTMLInputElement;
              emit('update:modelValue', input.checked);
              if (props.modelValue !== undefined) void nextTick(() => { if (props.modelValue !== undefined) input.checked = props.modelValue; });
            },
          })),
          h('span', { 'data-vf-switch-track': '', 'aria-hidden': 'true' }, [
            h('span', { 'data-vf-switch-thumb': '' }, [
              slots.checkedThumb || slots.uncheckedThumb ? content(false, 'thumb') : null,
              slots.checkedThumb || slots.uncheckedThumb ? content(true, 'thumb') : null,
              h('span', { 'data-vf-switch-loading': '' }),
            ]),
            props.trackLabels || slots.checkedTrack || slots.uncheckedTrack
              ? h('span', { 'data-vf-switch-track-artwork': '' }, [content(false, 'track'), content(true, 'track')]) : null,
          ]),
        ]),
        props.labelPlacement === 'end' ? text : null,
      ]);
    };
  },
});
