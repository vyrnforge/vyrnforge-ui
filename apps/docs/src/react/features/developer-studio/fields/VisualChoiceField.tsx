import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Radio } from '@vyrnforge/react/radio';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import type { EditorProps } from './types.ts';
import { ChoiceGlyph } from './ChoiceGlyph.tsx';
import type { VisualChoiceKind } from './ChoiceGlyph.tsx';

interface VisualChoiceGroupProps {
  kind: VisualChoiceKind; label: string; id: string; value: string;
  options: readonly { value: string; label: string; tooltip?: string }[];
  disabled: boolean; onValueChange: (value: string) => void;
  describedBy?: string | undefined; compact?: boolean; inspector?: boolean;
}
export function VisualChoiceGroup({ kind, label, id, value, options, disabled, onValueChange, describedBy, compact = false, inspector = false }: VisualChoiceGroupProps) {
  return <SegmentedControlRoot className="vf-docs-visual-choice" data-vf-docs-compact-choice={inspector ? '' : undefined}
    aria-label={label} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
    name={id} value={value} onValueChange={onValueChange}>
    {options.map(option => <TooltipRoot key={option.value} placement="top">
      {/* Anchor to the visible item, not the visually hidden native radio. */}
      <TooltipTrigger><span className="vf-docs-visual-choice-option">
        <SegmentedControlItem value={option.value} aria-label={inspector ? editorChoiceLabel(kind, option) : option.label} disabled={disabled}
          data-vf-icon-only={compact && (inspector || kind !== 'preview-direction' && !((kind === 'control-size' || kind === 'preview-theme') && option.value === 'inherit')) ? '' : undefined}>
          {compact ? (inspector && kind === 'control-size' && option.value === 'inherit'
            ? <Text as="span" variant="label-md" aria-hidden="true">Auto</Text>
            : <ChoiceGlyph kind={kind} value={option.value} />) :
            <span className="vf-docs-choice-content">
              <ChoiceGlyph kind={kind} value={option.value} />
              <Text as="span" variant="body-sm">{option.label}</Text>
            </span>}
        </SegmentedControlItem>
      </span></TooltipTrigger>
      <TooltipContent>{option.tooltip ?? (inspector ? editorChoiceLabel(kind, option) : choiceCaption(kind, option.label))}</TooltipContent>
    </TooltipRoot>)}
  </SegmentedControlRoot>;
}

function choiceCaption(kind: VisualChoiceKind, label: string) {
  if (kind === 'control-size') return ({ sm: 'Small', md: 'Medium', lg: 'Large', Default: 'Default (inherited size)' } as Record<string, string>)[label] ?? label;
  return label;
}

function editorChoiceLabel(kind: VisualChoiceKind, option: { value: string; label: string }) {
  if (kind === 'control-size') return ({ inherit: 'Default', sm: 'Small (sm)', md: 'Medium (md)', lg: 'Large (lg)' } as Record<string, string>)[option.value] ?? option.label;
  if (kind === 'artwork') return ({ none: 'Text', icon: 'With icon', 'icon only': 'Icon only' } as Record<string, string>)[option.value] ?? option.label;
  return option.label;
}

export function VisualChoiceField({ field, value, id, disabled, describedBy, description, update, config, cards = false, compactSize = false, compactChoices = false }: EditorProps & { cards?: boolean; compactSize?: boolean; compactChoices?: boolean }) {
  if (!field.visual) return null;
  if (field.visual === 'text-tone') return <Flow gap="xs" className="vf-docs-playground-field">
    <Text as="span" variant="label-md" id={id + '-label'}>{field.label}</Text>
    <SegmentedControlRoot className="vf-docs-text-tone-editor" aria-labelledby={id + '-label'} name={id} value={String(value)} onValueChange={update} {...(describedBy ? {'aria-describedby':describedBy} : {})}>
      {(field.options ?? []).map(option => <SegmentedControlItem key={option.value} value={option.value} disabled={disabled}>
        <Text as="span" variant="label-sm" tone={option.value as 'primary'|'secondary'|'accent'|'danger'}>{option.label}</Text>
      </SegmentedControlItem>)}
    </SegmentedControlRoot>{description}
  </Flow>;
  const options = field.options ?? [];
  const selected = options.find(option => option.value === value);
  // Semantic color must never be communicated by color alone.
  // Other compact choices retain visible selected text and stable named radios.
  const compact = field.visual !== 'tone' && field.visual !== 'text-tone';
  // Card choices use the existing native Radio contract rather than making a
  // joined SegmentedControl pretend to be a grid. Labels remain visible.
  const kind = field.visual;
  const sampleLabel = typeof config.label === 'string' ? config.label.trim().split(/\s+/)[0] || 'Label' : 'Label';
  if (cards && !compactChoices && ['action-variant', 'artwork', 'action-presentation', 'shape', 'control-size'].includes(kind)) {
    const displayLabel = (option: {value: string; label: string}) =>
      kind === 'control-size' ? ({inherit:'Default', sm:'Small (sm)', md:'Medium (md)', lg:'Large (lg)'} as Record<string, string>)[option.value] ?? option.label :
      kind === 'artwork' ? ({none:'Text', icon:'With icon', 'icon only':'Icon only'} as Record<string, string>)[option.value] ?? option.label :
      option.value === 'fab' ? 'FAB' : option.label.charAt(0).toUpperCase() + option.label.slice(1);
    return <Flow gap="xs" className="vf-docs-playground-field">
      <Text as="span" id={id + '-label'} variant="label-md">{field.label}</Text>
      <div role="radiogroup" aria-labelledby={id + '-label'} aria-describedby={describedBy} className="vf-docs-choice-cards" data-vf-docs-choice-kind={kind} data-vf-docs-choice-count={options.length}>
        {options.map(option => <TooltipRoot key={option.value} placement="top">
          <TooltipTrigger><label className="vf-docs-choice-card">
            <Radio name={id} value={option.value} checked={value === option.value} disabled={disabled}
              aria-label={kind === 'artwork' || kind === 'control-size' ? displayLabel(option) : option.label} onChange={() => update(option.value)} />
            <span className="vf-docs-choice-card-art" aria-hidden="true">{kind === 'control-size'
              ? <span className="vf-docs-size-sample" data-vf-docs-size-sample={option.value}>{((compactSize ? {inherit:"Auto", sm:"S", md:"M", lg:"L"} : {inherit:"Auto", sm:"Small", md:"Medium", lg:"Large"}) as Record<string, string>)[option.value] ?? option.label}</span>
              : kind === 'action-variant' || kind === 'artwork' ? <span className="vf-docs-mini-action" data-variant={kind === 'action-variant' ? option.value : 'primary'} data-artwork={kind === 'artwork' ? option.value : undefined}>
                {kind === 'artwork' && option.value !== 'none' && <Icon icon={bookmarkIcon} />}
                {!(kind === 'artwork' && option.value === 'icon only') && <span className="vf-docs-mini-action-label">{kind === 'artwork' ? sampleLabel : 'Save'}</span>}
              </span> : <ChoiceGlyph kind={kind} value={option.value} />}</span>
            <Text as="span" variant="body-sm">{displayLabel(option)}</Text>
          </label></TooltipTrigger>
          <TooltipContent>{option.label}</TooltipContent>
        </TooltipRoot>)}
      </div>
      {description}
    </Flow>;
  }
  return <Flow gap="xs" className="vf-docs-playground-field">
    <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs" className={compactChoices ? 'vf-docs-compact-choice-heading' : undefined}>
      <Text as="span" variant="label-md">{field.label}</Text>
      {compact && <Text as="span" variant="body-sm" tone="secondary">{selected ? (compactChoices ? editorChoiceLabel(kind, selected) : choiceCaption(field.visual, selected.label)) : ''}</Text>}
    </Flow>
    <VisualChoiceGroup kind={field.visual} label={field.label} id={id} value={String(value)} options={options}
      disabled={disabled} onValueChange={update} describedBy={describedBy} compact={compact} inspector={compactChoices} />
    {description}
  </Flow>;
}
