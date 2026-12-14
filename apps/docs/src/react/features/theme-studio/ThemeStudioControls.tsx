import { ColorPickerRoot, ColorPickerInput, ColorPickerTextInput, ColorPickerSwatch } from '@vyrnforge/react/color-picker';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';

export function Segment<T extends string>({ label, value, onChange, items, testId }: {
  label: string;
  value: T;
  onChange: (next: T) => void;
  items: readonly (readonly [T, string])[];
  testId?: string;
}) {
  return <SegmentedControlRoot aria-label={label} value={value} onValueChange={next => { const item = items.find(([id]) => id === next); if (item) onChange(item[0]); }}
    data-vf-docs-studio-segment={testId}>
    {items.map(([id, title]) => <SegmentedControlItem key={id} value={id}>{title}</SegmentedControlItem>)}
  </SegmentedControlRoot>;
}
export function Picker({ value, onValueChange, label, testId }: {
  value: string;
  onValueChange: (next: string) => void;
  label: string;
  testId?: string;
}) {
  return <ColorPickerRoot value={value} onValueChange={onValueChange} className="vf-docs-studio-picker"
    data-vf-docs-studio-picker={testId}>
    <ColorPickerInput aria-label={'Choose ' + label} />
    <ColorPickerTextInput aria-label={label} spellCheck={false} />
    <ColorPickerSwatch />
  </ColorPickerRoot>;
}
