import { useEffect, useRef, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
import { infoIcon } from '@vyrnforge/icons/info';
import { Button } from '@vyrnforge/react/button';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import type { Field } from '../../../../../playground-config.mjs';
import type { EditorProps } from './types.ts';
import { BooleanField } from './BooleanField.tsx';
import { ChoiceField } from './ChoiceField.tsx';
import { NumberField } from './NumberField.tsx';
import { TextField } from './TextField.tsx';
import { VisualChoiceField } from './VisualChoiceField.tsx';

export interface FieldPresentation {
  pinned?: boolean; compactHelp?: boolean; visualCards?: boolean; immediate?: boolean; quietHelp?: boolean; compactSize?: boolean; compactChoices?: boolean;
}

function FieldHelpTooltip({ id, label, description }: { id: string; label: string; description: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // A hovered option tooltip may still be active while this help button gains
  // focus. Close this controlled, noninteractive help on Escape even when
  // another TooltipRoot consumes the same event. Do not cancel or steal it.
  useEffect(() => {
    const doc = trigger.current?.ownerDocument;
    if (!open || !doc) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) setOpen(false);
    };
    doc.addEventListener('keydown', dismiss, true);
    return () => doc.removeEventListener('keydown', dismiss, true);
  }, [open]);
  return <div className="vf-docs-contextual-help">
    <TooltipRoot contentId={id} placement="top" openDelay={200} open={open} onOpenChange={setOpen}>
      <TooltipTrigger><Button ref={trigger} type="button" size="xs" variant="ghost" tone="neutral" iconOnly className="vf-docs-field-help-trigger"
        aria-label={'Help for ' + label} onClick={event => { event.currentTarget.focus(); setOpen(true); }}><Icon icon={infoIcon} size="sm" /></Button></TooltipTrigger>
      <TooltipContent>{description}</TooltipContent>
    </TooltipRoot>
  </div>;
}

/** One authored description and one scalar editor selection for both root and item properties. */
export function fieldDescription(field: Field, id: string, { quietHelp = false, compactHelp = false }: FieldPresentation) {
  const describedBy = field.description ? id + '-description' : undefined;
  return { describedBy, description: field.description ? quietHelp ? <FieldHelpTooltip id={id + '-description'} label={field.label} description={field.description} /> : compactHelp ? <details className="vf-docs-field-help">
      <summary aria-label={'Help for ' + field.label}><Icon icon={infoIcon} size="sm" /><Text as="span" variant="body-sm">Help</Text></summary>
      <Text id={describedBy} variant="body-sm">{field.description}</Text>
    </details> : <Text id={describedBy} variant="body-sm">{field.description}</Text> : null };
}

export function ScalarFieldEditor({ presentation = {}, ...props }: EditorProps & { presentation?: FieldPresentation }) {
  switch (props.field.kind) {
    case 'boolean': return <BooleanField alignEnd={presentation.pinned === true} {...props} immediate={presentation.immediate ?? false} />;
    case 'choice':
      if (presentation.pinned && props.field.key === 'width' && props.field.options?.length === 2 &&
          ['auto', 'full'].every(value => props.field.options?.some(option => option.value === value))) {
        return <BooleanField {...props} field={{ ...props.field, label: 'Full width' }} immediate alignEnd
          value={props.value === 'full'} update={checked => props.update(checked ? 'full' : 'auto')} />;
      }
      if (!props.field.visual || props.field.visual === 'typography-role' ||
          (presentation.pinned && ['action-variant', 'tone'].includes(props.field.visual))) {
        return <ChoiceField {...props} inline={presentation.pinned === true} />;
      }
      return <VisualChoiceField {...props} cards={presentation.visualCards ?? false}
        compactSize={presentation.compactSize ?? false} compactChoices={presentation.compactChoices ?? false} />;
    case 'number': return <NumberField {...props} compact={presentation.pinned === true} />;
    case 'text': return <TextField {...props} compact={presentation.pinned === true} />;
    default: return null;
  }
}
