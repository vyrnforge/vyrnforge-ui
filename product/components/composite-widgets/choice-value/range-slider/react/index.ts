import {
  createElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';

import { bounds, normalize, request, equal, type Pair } from './interval.js';

export interface RangeSliderRootProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  startLabel: string;
  endLabel: string;
  startName?: string;
  endName?: string;
  onValueChange?(v: [number, number]): void;
}

export const RangeSliderRoot = forwardRef<HTMLDivElement, RangeSliderRootProps>(function RangeSliderRoot(
  {
    value,
    defaultValue = [25, 75],
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    startLabel,
    endLabel,
    startName,
    endName,
    onValueChange,
    ...props
  },
  ref,
) {
  const initial = useRef<Pair>([defaultValue[0], defaultValue[1]]);
  const [internal, setInternal] = useState<Pair>(() => initial.current);
  const range = bounds(min, max, step);
  const current = normalize(value ?? internal, range);
  const rootRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ value, range });
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  useEffect(() => {
    latest.current = { value, range };
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const document = root.ownerDocument;
    let active = true;
    const onReset = (event: Event) => {
      const start = root.querySelector<HTMLInputElement>('input[data-vf-range-slider-start]');
      const end = root.querySelector<HTMLInputElement>('input[data-vf-range-slider-end]');
      if (!start || !end || !start.form || start.form !== event.target || end.form !== event.target) return;
      // Native reset may be canceled by another listener; reconcile after its default action.
      setTimeout(() => {
        if (!active || event.defaultPrevented || start.form !== event.target || end.form !== event.target) return;
        const { value, range } = latest.current;
        const next = normalize(value ?? initial.current, range);
        if (value === undefined) setInternal([...initial.current]);
        start.max = String(next[1]);
        end.min = String(next[0]);
        start.value = String(next[0]);
        end.value = String(next[1]);
      }, 0);
    };
    document.addEventListener('reset', onReset, true);
    return () => {
      active = false;
      document.removeEventListener('reset', onReset, true);
    };
  }, []);
  function change(index: 0 | 1, input: HTMLInputElement) {
    if (disabled || input.disabled) {
      input.value = String(current[index]);
      return;
    }
    const next = request(current, index, input.valueAsNumber, range);
    if (equal(next, current)) return;
    if (value === undefined) setInternal(next);
    else input.value = String(current[index]);
    onValueChange?.([next[0], next[1]]);
  }
  return createElement(
    'div',
    { ...props, ref: rootRef, 'data-vf-range-slider-root': '' },
    createElement('input', {
      type: 'range',
      min: range[0],
      max: current[1],
      step: range[2],
      value: current[0],
      disabled,
      name: startName,
      'aria-label': startLabel,
      'data-vf-range-slider-start': '',
      onChange: (e) => change(0, e.currentTarget),
    }),
    createElement('input', {
      type: 'range',
      min: current[0],
      max: range[1],
      step: range[2],
      value: current[1],
      disabled,
      name: endName,
      'aria-label': endLabel,
      'data-vf-range-slider-end': '',
      onChange: (e) => change(1, e.currentTarget),
    }),
  );
});
