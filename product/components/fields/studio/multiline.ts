import type { TextareaProps } from '@vyrnforge/react/textarea';
import { attribute, flag } from '../../../../tooling/studio/authoring.tsx';

export type MultilineValues = {
  rows: string;
  minRows: string;
  maxRows: string;
  resize: NonNullable<TextareaProps['resize']> | 'native';
};

export function multilineSizing(values: MultilineValues, autosize: boolean) {
  const resize = values.resize === 'native' ? {} : { resize: values.resize };
  return autosize
    ? { ...resize, autosize: true as const, minRows: Number(values.minRows), maxRows: Number(values.maxRows) }
    : { ...resize, rows: Number(values.rows) };
}

export function multilineAttributes(props: Pick<TextareaProps, 'autosize' | 'rows' | 'minRows' | 'maxRows' | 'resize'>) {
  return [
    flag('autosize', props.autosize),
    attribute('rows', props.rows),
    attribute('minRows', props.minRows),
    attribute('maxRows', props.maxRows),
    attribute('resize', props.resize),
  ];
}
