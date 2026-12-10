import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType } from 'vue';

import { bounds, normalize, request, equal, type Pair } from './interval.js';

export const RangeSliderRoot = defineComponent({
  name: 'RangeSliderRoot',
  inheritAttrs: false,
  props: {
    value: Array as unknown as PropType<readonly [number, number] | undefined>,
    defaultValue: { type: Array as unknown as PropType<readonly [number, number]>, default: () => [25, 75] },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    disabled: Boolean,
    startLabel: { type: String, required: true },
    endLabel: { type: String, required: true },
    startName: String,
    endName: String,
  },
  emits: {
    'update:value': (_value: [number, number]): true => {
      void _value;
      return true;
    },
  },
  setup(p, { attrs, emit }) {
    const initial: Pair = [p.defaultValue[0], p.defaultValue[1]];
    const internal = ref<Pair>([...initial]);
    const range = () => bounds(p.min, p.max, p.step);
    const current = () => normalize(p.value ?? internal.value, range());
    const root = ref<HTMLDivElement | null>(null);
    let document: Document | undefined;
    let active = false;
    function onReset(event: Event) {
      const start = root.value?.querySelector<HTMLInputElement>('input[data-vf-range-slider-start]');
      const end = root.value?.querySelector<HTMLInputElement>('input[data-vf-range-slider-end]');
      if (!start || !end || !start.form || start.form !== event.target || end.form !== event.target) return;
      setTimeout(() => {
        if (!active || event.defaultPrevented || start.form !== event.target || end.form !== event.target) return;
        const next = normalize(p.value ?? initial, range());
        if (p.value === undefined) internal.value = [...initial];
        start.max = String(next[1]);
        end.min = String(next[0]);
        start.value = String(next[0]);
        end.value = String(next[1]);
      }, 0);
    }
    onMounted(() => {
      active = true;
      document = root.value?.ownerDocument;
      document?.addEventListener('reset', onReset, true);
    });
    onBeforeUnmount(() => {
      active = false;
      document?.removeEventListener('reset', onReset, true);
    });
    function change(index: 0 | 1, event: Event) {
      const input = event.currentTarget as HTMLInputElement;
      const committed = current();
      if (p.disabled || input.disabled) {
        input.value = String(committed[index]);
        return;
      }
      const next = request(committed, index, input.valueAsNumber, range());
      if (equal(next, committed)) return;
      if (p.value === undefined) internal.value = next;
      else input.value = String(committed[index]);
      emit('update:value', [next[0], next[1]]);
    }
    return () =>
      h('div', { ...attrs, ref: root, 'data-vf-range-slider-root': '' }, [
        h('input', {
          type: 'range',
          min: range()[0],
          max: current()[1],
          step: range()[2],
          value: current()[0],
          disabled: p.disabled,
          name: p.startName,
          'aria-label': p.startLabel,
          'data-vf-range-slider-start': '',
          onInput: (e: Event) => change(0, e),
        }),
        h('input', {
          type: 'range',
          min: current()[0],
          max: range()[1],
          step: range()[2],
          value: current()[1],
          disabled: p.disabled,
          name: p.endName,
          'aria-label': p.endLabel,
          'data-vf-range-slider-end': '',
          onInput: (e: Event) => change(1, e),
        }),
      ]);
  },
});
