import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import type { EditorProps } from './types.ts';
import { ChoiceGlyph } from './ChoiceGlyph.tsx';
import type { VisualChoiceKind } from './ChoiceGlyph.tsx';

interface VisualChoiceGroupProps {
  kind: VisualChoiceKind; label: string; id: string; value: string;
  options: readonly { value: string; label: string; tooltip?: string }[];
  disabled: boolean; onValueChange: (value: string) => void;
  describedBy?: string | undefined; compact?: boolean;
}
export function VisualChoiceGroup({ kind, label, id, value, options, disabled, onValueChange, describedBy, compact = false }: VisualChoiceGroupProps) {
  return <SegmentedControlRoot className={'vf-docs-visual-choice' + (compact ? ' vf-docs-visual-choice-compact' : '')}
    aria-label={label} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
    name={id} value={value} onValueChange={onValueChange}>
    {options.map(option => <TooltipRoot key={option.value} placement="top">
      {/* Anchor to the visible item, not the visually hidden native radio. */}
      <TooltipTrigger><span className="vf-docs-visual-choice-option">
        <SegmentedControlItem value={option.value} aria-label={option.label} disabled={disabled}>
          <ChoiceGlyph kind={kind} value={option.value} />
          {!compact && <Text as="span" variant="body-sm">{option.label}</Text>}
        </SegmentedControlItem>
      </span></TooltipTrigger>
      <TooltipContent>{option.tooltip ?? option.label}</TooltipContent>
    </TooltipRoot>)}
  </SegmentedControlRoot>;
}

export function VisualChoiceField({ field, value, id, disabled, describedBy, description, update }: EditorProps) {
  if (!field.visual) return null;
  const options = field.options ?? [];
  const selected = options.find(option => option.value === value);
  // Keep names visible for abstract appearance choices and semantic tones.
  const compact = ['control-size', 'placement', 'artwork'].includes(field.visual);
  return <Flow gap="xs" className="vf-docs-playground-field">
    <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs">
      <Text as="span" variant="body-sm">{field.label}</Text>
      {compact && <Text as="span" variant="body-sm" tone="secondary">{selected?.label}</Text>}
    </Flow>
    <VisualChoiceGroup kind={field.visual} label={field.label} id={id} value={String(value)} options={options}
      disabled={disabled} onValueChange={update} describedBy={describedBy} compact={compact} />
    {description}
  </Flow>;
}
