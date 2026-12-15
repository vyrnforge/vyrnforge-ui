import { useState, type ComponentType } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { Switch } from '@vyrnforge/react/switch';
import { Chip } from '@vyrnforge/react/chip';
import { Avatar } from '@vyrnforge/react/avatar';
import { Progress } from '@vyrnforge/react/progress';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';

/** A small real composition, with local example state only. No remote operations. */
export function ShowcaseComposition() {
  const [reviewed,setReviewed]=useState(false);
  const [notifications,setNotifications]=useState(true);
  return <Flow gap="md" className="vf-docs-showcase" data-vf-docs-showcase="">
    <Flow direction="inline" align="center" justify="space-between" wrap="wrap" gap="sm">
      <Text as="p" variant="overline" tone="secondary">Live component composition</Text>
      <StatusIndicator>{reviewed?'Reviewed':'In review'}</StatusIndicator>
    </Flow>
    <Flow gap="md" className="vf-docs-showcase-surface">
      <Flow direction="inline" gap="sm" align="center">
        <Avatar name="Design system" initials="VF"/>
        <Flow gap="xs">
          <Text as="h2" variant="heading-sm">Design review</Text>
          <Text as="p" variant="body-sm" tone="secondary">Example workspace</Text>
        </Flow>
      </Flow>
      <Flow direction="inline" wrap="wrap" gap="xs"><Chip>React</Chip><Chip>Foundation</Chip></Flow>
      <Flow gap="xs">
        <Flow direction="inline" justify="space-between" gap="sm">
          <Text as="p" variant="body-sm">Checklist progress</Text>
          <Text as="span" variant="body-sm">{reviewed?'3 / 3':'2 / 3'}</Text>
        </Flow>
        <Progress aria-label="Example checklist progress" value={reviewed?3:2} max={3}/>
      </Flow>
      <div className="vf-docs-showcase-setting"><Switch label="Review notifications" checked={notifications} onCheckedChange={setNotifications}/></div>
      <Flow direction="inline" wrap="wrap" gap="sm" align="center">
        <Button type="button" onClick={()=>setReviewed(value=>!value)}>{reviewed?'Reopen review':'Mark reviewed'}</Button>
        <Button type="button" variant="secondary" onClick={()=>{setReviewed(false);setNotifications(true);}}>Reset</Button>
      </Flow>
      <Text role="status" as="p" variant="body-sm" tone="secondary">{notifications?'Notifications on':'Notifications off'} · {reviewed?'Checklist complete':'One task remaining'}</Text>
    </Flow>
    <Text as="p" variant="body-sm" tone="secondary">Real public components. Try the controls; nothing leaves this example.</Text>
  </Flow>;
}

/** Curated composition illustrations, not a catalog registry.
 * The compiler remains the sole authority for which guides are displayed. */
function ButtonSpecimen(){const [pressed,setPressed]=useState(false);return <Button type="button" onClick={()=>setPressed(v=>!v)}>{pressed?'Selected':'Select'}</Button>;}
function SwitchSpecimen(){return <Switch label="Notifications" defaultChecked/>;}
function ChipSpecimen(){return <Flow direction="inline" gap="xs" wrap="wrap"><Chip>Design</Chip><Chip>Engineering</Chip></Flow>;}
function AvatarSpecimen(){return <Flow direction="inline" align="center" gap="xs"><Avatar name="Alex Lee" initials="AL"/><Avatar name="Sam Chen" initials="SC"/></Flow>;}
function ProgressSpecimen(){return <Flow gap="xs" style={{inlineSize:'100%'}}><Text as="p" variant="body-sm" tone="secondary">Example: 3 of 5 tasks</Text><Progress aria-label="Example task progress" value={3} max={5}/></Flow>;}
function StatusSpecimen(){return <Flow gap="xs"><StatusIndicator>Available</StatusIndicator><StatusIndicator severity="success">Complete</StatusIndicator></Flow>;}
export const discoverySpecimens: Readonly<Partial<Record<string,ComponentType>>> = {
  'component:button':ButtonSpecimen,
  'component:switch':SwitchSpecimen,
  'component:chip':ChipSpecimen,
  'component:avatar':AvatarSpecimen,
  'component:progress':ProgressSpecimen,
  'component:status-indicator':StatusSpecimen,
};
