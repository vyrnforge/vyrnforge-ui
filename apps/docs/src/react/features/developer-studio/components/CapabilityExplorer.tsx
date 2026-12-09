import { useId } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Link } from '@vyrnforge/react/link';
import type { StudioMember } from '../model.ts';

interface ExplorerProps {
  members: readonly StudioMember[]; active: StudioMember; familyLabel: string;
  explorer: boolean; ready: boolean; select: (unit: string) => void; rail?: boolean | undefined;
}
export function CapabilityExplorer({ members, active, familyLabel, explorer, ready, select, rail = false }: ExplorerProps) {
  const id = useId();
  const label = familyLabel.replace(/ family$/, '') + ' capability';
  return <Flow gap="xs" className={rail ? 'vf-docs-family-rail' : undefined}>
    {explorer ? <Flow gap="xs">
      <Text as="span" id={id} variant="label-md">{label}</Text>
      <Flow direction="inline" wrap="wrap" gap="xs" role="group" aria-labelledby={id} className="vf-docs-capability-explorer">
        {members.map(member => <Button key={member.unit} type="button" size="md" variant={member.unit === active.unit ? 'secondary' : 'ghost'}
          aria-pressed={member.unit === active.unit} data-vf-docs-capability={member.unit} disabled={!ready} onClick={() => select(member.unit)}
          aria-label={rail ? member.title : undefined} aria-describedby={rail ? id + '-' + member.unit : undefined}>
          {rail ? <Flow gap="2xs" className="vf-docs-family-rail-label">
            <Text as="span" variant="label-md">{member.title}</Text>
            <Text as="span" variant="body-sm" tone="secondary" id={id + '-' + member.unit}>{member.purpose}</Text>
          </Flow> : member.title}</Button>)}
      </Flow>
    </Flow> : <Flow gap="xs">
      <label htmlFor={id} data-vf-text="" data-vf-text-variant="label-md">{label}</label>
      <NativeSelect id={id} value={active.unit} disabled={!ready} onChange={event => select(event.currentTarget.value)}>
        {members.map(member => <option key={member.unit} value={member.unit}>{member.title}</option>)}
      </NativeSelect>
    </Flow>}
    {!rail && <Text as="p" variant="body-sm">{active.purpose}</Text>}
    {!explorer && <Text as="p" variant="body-sm" tone="secondary">Changing capability starts that capability with its own default configuration.</Text>}
    {active.unit !== members[0]?.unit && <Link href={active.href}>Read the focused guide for {active.title}</Link>}
  </Flow>;
}
