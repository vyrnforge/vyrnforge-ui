import { createElement, forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react';
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';
import { connectSwitch } from '@vyrnforge/web/switch';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'size' | 'color' | 'children' | 'aria-checked'> {
  size?: 'sm' | 'md' | 'lg';
  shape?: 'pill' | 'rounded' | 'square';
  variant?: 'filled' | 'outlined';
  color?: 'accent' | 'success' | 'warning' | 'info' | 'danger';
  label?: ReactNode;
  labelPlacement?: 'start' | 'end';
  loading?: boolean;
  thumbArtwork?: { checked?: ReactNode; unchecked?: ReactNode };
  trackArtwork?: { checked?: ReactNode; unchecked?: ReactNode };
  trackLabels?: { checked?: string; unchecked?: string };
  onCheckedChange?: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({
  size = 'md', shape, variant = 'filled', color = 'accent', label, labelPlacement = 'end',
  loading = false, readOnly = false, thumbArtwork, trackArtwork, trackLabels,
  onCheckedChange, onChange, onClickCapture, id, dir, disabled, ...props
}, ref) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);
  useEffect(() => {
    const input = inputRef.current;
    if (input) return connectSwitch(input);
  }, []);
  const locked = disabled || readOnly || loading || props['aria-disabled'] === true || props['aria-disabled'] === 'true' ||
    props['aria-readonly'] === true || props['aria-readonly'] === 'true' || props['aria-busy'] === true || props['aria-busy'] === 'true';
  const stateContent = (artwork: SwitchProps['thumbArtwork'], labels = false) => [
    createElement('span', { key: 'off', 'data-vf-switch-unchecked': '', ...(labels ? { 'data-vf-switch-track-label': '' } : {}) }, artwork?.unchecked),
    createElement('span', { key: 'on', 'data-vf-switch-checked': '', ...(labels ? { 'data-vf-switch-track-label': '' } : {}) }, artwork?.checked),
  ];
  const presentation = createElement('span', {
    'data-vf-switch-presentation': '', 'data-vf-size': size, 'data-vf-shape': shape,
    'data-vf-variant': variant, 'data-vf-color': color, 'data-vf-switch-labels': trackLabels ? '' : undefined,
  },
    createElement('input', {
      ...props, id: inputId, dir, ref: inputRef, type: 'checkbox', role: 'switch', 'data-vf-switch': '',
      disabled, 'aria-readonly': readOnly ? true : props['aria-readonly'],
      'aria-busy': loading ? true : props['aria-busy'], 'aria-disabled': loading ? true : props['aria-disabled'],
      onClickCapture(event) {
        if (locked) { event.preventDefault(); event.stopPropagation(); return; }
        onClickCapture?.(event);
      },
      onChange(event) {
        if (locked) return;
        const checked = event.currentTarget.checked;
        onChange?.(event);
        if (!event.defaultPrevented) onCheckedChange?.(checked, event);
      },
    }),
    createElement('span', { 'data-vf-switch-track': '', 'aria-hidden': true },
      createElement('span', { 'data-vf-switch-thumb': '' },
        thumbArtwork ? stateContent(thumbArtwork) : null,
        createElement('span', { 'data-vf-switch-loading': '' })),
      trackArtwork || trackLabels ? createElement('span', { 'data-vf-switch-track-artwork': '' },
        ...stateContent(trackLabels ?? trackArtwork, Boolean(trackLabels))) : null));
  const text = label == null ? null : createElement('label', { htmlFor: inputId, 'data-vf-switch-label-text': '' }, label);
  return createElement('span', { 'data-vf-switch-label': '', dir },
    labelPlacement === 'start' ? text : null, presentation, labelPlacement === 'end' ? text : null);
});
