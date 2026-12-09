import type { Dispatch, SetStateAction, CSSProperties } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { ReferenceTable } from '../components/ReferenceTable.tsx';
import { measurementFactEnabled } from './inspection.ts';
import type { Snapshot, MeasurementModel, FocusRule, StyleGroupModel, Fact, Layers, TokenReference, Size } from './types.ts';

const wrapStyle: CSSProperties = { overflowWrap: 'anywhere', minInlineSize: 0 };
const round = (value: number) => Math.round(value * 10) / 10;
const dimensions = (box: Size | null, scale = 1) => box ? round(box.width / scale) + ' × ' + round(box.height / scale) + ' CSS px' : 'Not present';

interface OverviewProps {
  facts: readonly Fact[]; historical: boolean; layers: Layers; selected: string | null;
  setSelected: Dispatch<SetStateAction<string | null>>;
  setHovered: (value: string | null) => void; setFocused: (value: string | null) => void;
}
export function OverviewReadout({ facts, historical, layers, selected, setSelected, setHovered, setFocused }: OverviewProps) {
  return <dl className="vf-docs-measurement-overview-readout" aria-label={historical ? 'Last observed open geometry by area' : 'Live geometry measurements by area'}>
    {facts.map((fact, index) => {
      const interactive = !historical && fact.rect && !fact.topLayer && fact.highlight !== 'none' && measurementFactEnabled(fact, layers);
      const label = <span className="vf-docs-measurement-overview-number">{index + 1}{' '}</span>;
      return <div key={fact.id} data-vf-docs-measurement-overview-fact={fact.id}>
        <dt>{interactive ? <Button type="button" size="sm" variant="ghost" className="vf-docs-measurement-fact-button" aria-pressed={selected === fact.id}
          onClick={() => setSelected(old => old === fact.id ? null : fact.id)}
          onPointerEnter={() => setHovered(fact.id)} onPointerLeave={() => setHovered(null)}
          onFocus={() => setFocused(fact.id)} onBlur={() => setFocused(null)}>{label}{fact.label}</Button>
          : <span className="vf-docs-measurement-fact-static">{label}{fact.label}</span>}</dt>
        <dd><Code style={wrapStyle}>{fact.value}</Code></dd>
      </div>;
    })}
  </dl>;
}
export function TokenInspector({ references }: { references: readonly TokenReference[] }) {
  if (!references.length) return null;
  return <details className="vf-docs-measurement-disclosure">
    <summary>Source-backed token references</summary>
    <Text variant="body-sm" tone="secondary">References found in the owner stylesheet. Values are resolved on the measured target; they are not asserted to be the winning declarations.</Text>
    {references.map(part => <Flow key={part.label} gap="xs"><Text as="strong">{part.label}</Text>
      <ReferenceTable label={part.label + ' token candidates'} columns={['Token','Resolved value']} rows={part.tokens.map(token => ({ key:token.name,cells:[<Code dir="ltr" style={wrapStyle}>{token.name}</Code>,<Code dir="ltr" style={wrapStyle}>{token.value || 'Unavailable'}</Code>]}))} />
    </Flow>)}
  </details>;
}
export function MeasurementSummary({ snapshot, model, historical }: { snapshot: Snapshot | null | undefined; model: MeasurementModel; historical: boolean }) {
  const p = snapshot?.padding, b = snapshot?.border;
  const rows = [
    ['Border box', snapshot ? snapshot.width + ' × ' + snapshot.height + ' CSS px' : '—'],
    ['Padding top / bottom', p ? p.top + ' / ' + p.bottom + ' px' : '—'],
    ['Padding left / right', p ? p.left + ' / ' + p.right + ' px' : '—'],
    ['Margin top / right / bottom / left', snapshot ? Object.values(snapshot.margin).join(' / ') + ' px' : '—'],
    ['CSS content gap', snapshot?.properties['column-gap'] || '—'],
    ['Observed adjacent-child separation', snapshot?.layoutGaps.length ? snapshot.layoutGaps.map(rect => round(rect.distance / snapshot.scale) + ' px').join(' / ') : 'Not measurable'],
    ['Measured icon / label gap', snapshot?.gap ? round(snapshot.gap.width / snapshot.scale) + ' px' : 'Not measurable in this configuration'],
    ['Border top / right / bottom / left', b ? [b.top, b.right, b.bottom, b.left].join(' / ') + ' px' : '—'],
    ['Icon bounds', snapshot ? dimensions(snapshot.icon, snapshot.scale) : '—'],
    ['Label bounds (text range)', snapshot ? dimensions(snapshot.label, snapshot.scale) : '—'],
    ['Loading indicator (computed CSS)', snapshot?.busySize ? snapshot.busySize.width + ' × ' + snapshot.busySize.height : 'Not present'],
  ] as const;
  return <dl className="vf-docs-measurement-table" aria-label={historical ? 'Last observed open geometry' : 'Live geometry measurements'}>
    {rows.filter(([label]) => model.content === 'inline' || !['Measured icon / label gap', 'Icon bounds', 'Label bounds (text range)', 'Loading indicator (computed CSS)'].includes(label)).map(([label, value]) => <div key={label}>
      <dt>{label}</dt><dd><Code style={wrapStyle} data-vf-docs-measurement-metric={label}>{value}</Code></dd>
    </div>)}
  </dl>;
}
function StyleGroup({ group, snapshot, focusRule }: { group: StyleGroupModel; snapshot: Snapshot | null | undefined; focusRule: FocusRule | null | undefined }) {
  const focus = group.group === 'Interaction' && focusRule;
  const Container = focus ? 'details' : 'div';
  return <Flow gap="sm" className="vf-docs-measurement-details">
    <Text as="h4" variant="heading-sm">{group.group === 'Interaction' ? (focusRule ? 'Focus indication' : 'Interaction and focus') : group.group === 'Geometry' ? 'Spacing and geometry' : group.group === 'Typography' ? 'Typography' : group.group === 'Motion' ? 'Computed motion' : 'Surface styling'}</Text>
    {focus && <>
      <dl className="vf-docs-measurement-table">
        {[['Color', focus.declarations.outline.match(/var\((--vf-[^)]+)\)/)?.[1] ?? focus.declarations.outline],
          ['Outline', focus.declarations.outline.replace(/\s*var\([^)]+\)/, '')], ['Offset', focus.declarations['outline-offset']], ['Trigger', ':focus-visible']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd><Code style={wrapStyle}>{value}</Code></dd></div>)}
      </dl>
      <Text variant="body-sm" tone="secondary">Enable the Focus boundary overlay to illustrate the declared focus rule. Actual keyboard focus and computed values are inspected separately.</Text>
    </>}
    <Container className="vf-docs-measurement-disclosure">
      {focus && <summary>Observed CSS values</summary>}
      <ReferenceTable label="Observed CSS values" columns={['Property','Computed value']} rows={group.properties.map(entry => ({
        key:entry.property,cells:[<Flow gap="xs"><Text variant="body-sm">{entry.label}</Text><Code dir="ltr">{entry.property}</Code></Flow>,<Flow direction="inline" align="center" wrap="wrap" gap="xs">
          {entry.property.endsWith('color') && snapshot?.properties[entry.property] && <span aria-hidden="true" className="vf-docs-measurement-swatch" style={{ backgroundColor: snapshot.properties[entry.property] }} />}
          <Code dir="ltr" data-vf-docs-measurement-property={entry.property} style={wrapStyle}>{snapshot?.properties[entry.property] || '—'}</Code>
        </Flow>]
      }))} />
    </Container>
    {group.properties.some(entry => entry.tokens.length) && <details className="vf-docs-measurement-disclosure">
      <summary>{group.group} token references</summary>
      <dl style={{ margin: 0, ...wrapStyle }}>{group.properties.filter(entry => entry.tokens.length).map(entry => <div key={entry.property} style={{ marginBlockStart: 'var(--vf-space-sm)' }}>
        <dt>{entry.label}</dt><dd style={{ marginInlineStart: 0 }}><ul style={{ paddingInlineStart: '1.25rem', marginBlock: 0 }}>
          {entry.tokens.map(token => <li key={token}><Code style={wrapStyle}>{token}</Code>{snapshot?.tokens[token] && <Text as="span" variant="body-sm" style={wrapStyle}> · {snapshot.tokens[token]}</Text>}</li>)}
        </ul></dd>
      </div>)}</dl>
    </details>}
  </Flow>;
}
export function StylingInspector({ model, snapshot, historical, active, setActive, direction, ready }: {
  model: MeasurementModel; snapshot: Snapshot | null | undefined; historical: boolean; active: string;
  setActive: (value: string) => void; direction: 'ltr' | 'rtl'; ready: boolean;
}) {
  const order = ['Surface', 'Geometry', 'Typography', 'Interaction', 'Motion'];
  const groups = [...model.styles].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  const labels: Record<string, string> = { Surface: 'Surface', Geometry: 'Spacing', Typography: 'Text', Interaction: 'Focus', Motion: 'Motion' };
  return <TabsRoot value={active} onValueChange={setActive} dir={direction} className="vf-docs-measurement-tabs">
    <TabsList aria-label="Measurement styling sections" className="vf-docs-measurement-tablist">
      {groups.map(group => <TabsTab key={group.group} value={group.group} disabled={!ready}>{labels[group.group] ?? group.group}</TabsTab>)}
    </TabsList>
    {groups.map(group => <TabsPanel key={group.group} value={group.group}>
      {group.group === 'Geometry' ? <Flow gap="md">
        <MeasurementSummary snapshot={snapshot} model={model} historical={historical} />
        <details className="vf-docs-measurement-disclosure"><summary>All spacing CSS values</summary><StyleGroup group={group} snapshot={snapshot} focusRule={model.focusRule} /></details>
      </Flow> : <StyleGroup group={group} snapshot={snapshot} focusRule={model.focusRule} />}
    </TabsPanel>)}
  </TabsRoot>;
}
