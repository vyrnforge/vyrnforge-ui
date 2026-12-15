import { useMemo } from 'react';
import { numericFieldBounds, numericFieldStep } from '../../../../../playground-config.mjs';
import type { Configuration, Field } from '../../../../../playground-config.mjs';
import { useStudioSelector } from './StudioStateProvider.tsx';

/** Use actual authored rules, not assumed dependency keys. */
export function fieldAvailable(field: Field, config: Configuration) {
  return field.available?.(config) !== false;
}
export function editorMinimum(field: Field, config: Configuration) {
  return numericFieldBounds(field, config).min;
}
export function editorMaximum(field: Field, config: Configuration) {
  return numericFieldBounds(field, config).max;
}
export function editorStep(field: Field, config: Configuration) {
  return numericFieldStep(field, config);
}
export function editorSampleLabel(field: Field, config: Configuration) {
  return field.visual === 'artwork' && typeof config.label === 'string' ? config.label.trim().split(/\s+/)[0] || 'Label' : 'Label';
}
/** A primitive mask keeps inspector/group layout stable unless applicability changes. */
export function useVisibleFields(fields: readonly Field[]) {
  const mask = useStudioSelector(({ config }) => fields.map(field => !field.hideWhenUnavailable || fieldAvailable(field, config) ? '1' : '0').join(''));
  return useMemo(() => fields.filter((_, index) => mask[index] === '1'), [fields, mask]);
}
