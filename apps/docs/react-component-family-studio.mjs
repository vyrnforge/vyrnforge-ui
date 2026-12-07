import { createElement as h, useEffect, useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import { ComponentPlayground } from './react-component-playground.mjs';

// A documentation-only workspace. Each adapter still owns its own real
// public component, configuration schema, source and measurement profile.
function PatternExample({ member, ready }) {
  const id = useId();
  const [selected, setSelected] = useState(member.examples[0].id);
  const example = member.examples.find(entry => entry.id === selected);
  return h(Flow, { gap: 'md', 'data-vf-docs-family-pattern-example': example.id },
    h(Text, { as: 'p' }, 'Composition pattern. These are checked-in executable examples, not a separate component API or a synthetic measurement profile.'),
    h(Flow, { gap: 'xs' },
      h('label', { htmlFor: id, 'data-vf-text': '', 'data-vf-text-variant': 'label-md' }, 'Pattern example'),
      h(NativeSelect, { id, value: selected, disabled: !ready, onChange: event => setSelected(event.currentTarget.value) },
        ...member.examples.map(entry => h('option', { key: entry.id, value: entry.id }, entry.title)))),
    h('iframe', { key: example.id, className: 'vf-docs-react-example-frame', title: 'Family pattern: ' + example.title,
      src: example.href, sandbox: member.unit === 'pattern:button-group' ? 'allow-scripts' : 'allow-scripts allow-forms',
      style: { minBlockSize: member.unit === 'pattern:button-group' ? '14rem' : '19rem' } }),
    h('details', { className: 'vf-docs-source-disclosure' },
      h('summary', null, 'View checked-in React source'),
      h(CodeBlock, { tabIndex: 0 }, example.source)));
}

export function ComponentFamilyStudio({ members, adapters, relatedLinks, familyLabel }) {
  const available = members.filter(member => adapters[member.unit] || member.examples.length);
  const id = useId();
  const [selected, setSelected] = useState(available[0]?.unit);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const active = available.find(member => member.unit === selected);
  if (!active) return null;
  const adapter = adapters[active.unit];
  return h(Flow, { gap: 'md', 'data-vf-docs-family-studio': '' },
    h(Flow, { gap: 'xs' },
      h('label', { htmlFor: id, 'data-vf-text': '', 'data-vf-text-variant': 'label-md' }, familyLabel.replace(/ family$/, '') + ' capability'),
      h(NativeSelect, { id, value: selected, disabled: !ready, onChange: event => setSelected(event.currentTarget.value) },
        ...available.map(member => h('option', { key: member.unit, value: member.unit }, member.title))),
      h(Text, { as: 'p', variant: 'body-sm' }, active.purpose),
      h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, 'Changing capability starts that capability with its own default configuration.'),
      active.unit !== available[0].unit ? h(Link, { href: active.href }, 'Read the focused guide for ' + active.title) : null),
    adapter ? h(ComponentPlayground, { key: active.unit, adapter, title: active.title,
      measurements: active.measurements, componentRelations: active.componentRelations, relatedLinks }) :
      h(PatternExample, { key: active.unit, member: active, ready }));
}
