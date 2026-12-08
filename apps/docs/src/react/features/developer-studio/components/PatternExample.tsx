import { useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { CodeBlock } from '@vyrnforge/react/code';
import type { StudioMember } from '../model.ts';

export function PatternExample({ member, ready }: { member: StudioMember; ready: boolean }) {
  const id = useId();
  const [selected, setSelected] = useState(member.examples[0]?.id);
  const example = member.examples.find(entry => entry.id === selected) ?? member.examples[0];
  if (!example) return null;
  return <Flow gap="md" data-vf-docs-family-pattern-example={example.id}>
    <Text as="p">Composition pattern. These are checked-in executable examples, not a separate component API or a synthetic measurement profile.</Text>
    <Flow gap="xs">
      <label htmlFor={id} data-vf-text="" data-vf-text-variant="label-md">Pattern example</label>
      <NativeSelect id={id} value={example.id} disabled={!ready} onChange={event => setSelected(event.currentTarget.value)}>
        {member.examples.map(entry => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
      </NativeSelect>
    </Flow>
    <iframe key={example.id} className="vf-docs-react-example-frame" title={'Family pattern: ' + example.title}
      src={example.href} sandbox={member.exampleFrame?.forms ? 'allow-scripts allow-forms' : 'allow-scripts'}
      style={{ minBlockSize: member.exampleFrame?.size === 'tall' ? '19rem' : '14rem' }} />
    <details className="vf-docs-source-disclosure"><summary>View checked-in React source</summary><CodeBlock tabIndex={0}>{example.source}</CodeBlock></details>
  </Flow>;
}
