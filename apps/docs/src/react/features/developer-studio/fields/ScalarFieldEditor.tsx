import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
import { infoIcon } from '@vyrnforge/icons/info';
import type { Field } from '../../../../../playground-config.mjs';
import type { EditorProps } from './types.ts';
import { BooleanField } from './BooleanField.tsx';
import { ChoiceField } from './ChoiceField.tsx';
import { NumberField } from './NumberField.tsx';
import { TextField } from './TextField.tsx';
import { VisualChoiceField } from './VisualChoiceField.tsx';

export interface FieldPresentation {
  compactHelp?: boolean; visualCards?: boolean; immediate?: boolean; quietHelp?: boolean; compactSize?: boolean;
}

/** One authored description and one scalar editor selection for both root and item properties. */
export function fieldDescription(field: Field, id: string, { quietHelp = false, compactHelp = false }: FieldPresentation) {
  const describedBy = field.description ? id + '-description' : undefined;
  return { describedBy, description: field.description ? quietHelp ? <details className="vf-docs-field-help vf-docs-contextual-help">
      <summary aria-label={'Help for ' + field.label}><Icon icon={infoIcon} /></summary>
      <Text id={describedBy} variant="body-sm">{field.description}</Text>
    </details> : compactHelp ? <details className="vf-docs-field-help">
      <summary aria-label={'Help for ' + field.label}><Icon icon={infoIcon} /><Text as="span" variant="body-sm">Help</Text></summary>
      <Text id={describedBy} variant="body-sm">{field.description}</Text>
    </details> : <Text id={describedBy} variant="body-sm">{field.description}</Text> : null };
}

export function ScalarFieldEditor({ presentation = {}, ...props }: EditorProps & { presentation?: FieldPresentation }) {
  switch (props.field.kind) {
    case 'boolean': return <BooleanField {...props} immediate={presentation.immediate ?? false} />;
    case 'choice': return props.field.visual ? <VisualChoiceField {...props} cards={presentation.visualCards ?? false} compactSize={presentation.compactSize ?? false} /> : <ChoiceField {...props} />;
    case 'number': return <NumberField {...props} />;
    case 'text': return <TextField {...props} />;
    default: return null;
  }
}
