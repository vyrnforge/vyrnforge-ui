import { createElement as h, useEffect, useId, useState } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import { ComponentPlayground } from './react-component-playground.mjs';
import { hasStudioRecipe, resolveStudioAdapter } from './react-studio-recipes.mjs';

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
      src: example.href, sandbox: member.exampleFrame.forms ? 'allow-scripts allow-forms' : 'allow-scripts',
      style: { minBlockSize: member.exampleFrame.size === 'tall' ? '19rem' : '14rem' } }),
    h('details', { className: 'vf-docs-source-disclosure' },
      h('summary', null, 'View checked-in React source'),
      h(CodeBlock, { tabIndex: 0 }, example.source)));
}

// Preserve established specimen names while allowing separate discovery aliases.
function previewTitle(member, fallback = member.title) {
  if (member.unit === 'component:number-field') return 'NumberField';
  if (member.unit === 'component:side-nav') return 'SideNav';
  return fallback;
}

export function ComponentFamilyStudio({ members, relatedLinks, familyLabel, explorer = false, developerStudio = false, initialUnit }) {
  const available = members.filter(member => hasStudioRecipe(member.unit) || member.examples.length);
  const id = useId();
  const [selected, setSelected] = useState(available.some(member => member.unit === initialUnit) ? initialUnit : available[0]?.unit);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const active = available.find(member => member.unit === selected);
  if (!active) return null;
  const adapter = resolveStudioAdapter(active);
  return h(Flow, { gap: 'md', 'data-vf-docs-family-studio': '' },
    h(Flow, { gap: 'xs' },
      explorer ? h(Flow, { gap: 'xs' },
        h(Text, { as: 'span', id, variant: 'label-md' }, familyLabel.replace(/ family$/, '') + ' capability'),
        h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'xs', role: 'group', 'aria-labelledby': id, className: 'vf-docs-capability-explorer' },
          ...available.map(member => h(Button, { key: member.unit, type: 'button', size: 'md',
            variant: member.unit === selected ? 'secondary' : 'ghost', 'aria-pressed': member.unit === selected,
            'data-vf-docs-capability': member.unit, disabled: !ready, onClick: () => setSelected(member.unit) }, member.title))))
        : h(Flow, { gap: 'xs' },
          h('label', { htmlFor: id, 'data-vf-text': '', 'data-vf-text-variant': 'label-md' }, familyLabel.replace(/ family$/, '') + ' capability'),
          h(NativeSelect, { id, value: selected, disabled: !ready, onChange: event => setSelected(event.currentTarget.value) },
            ...available.map(member => h('option', { key: member.unit, value: member.unit }, member.title)))),
      h(Text, { as: 'p', variant: 'body-sm' }, active.purpose),
      explorer ? null : h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, 'Changing capability starts that capability with its own default configuration.'),
      active.unit !== available[0].unit ? h(Link, { href: active.href }, 'Read the focused guide for ' + active.title) : null),
    adapter ? h(ComponentPlayground, { key: active.unit, adapter, title: previewTitle(active),
      measurements: active.measurements, componentRelations: active.componentRelations, relatedLinks, previewFirst: explorer, developerStudio }) :
      h(PatternExample, { key: active.unit, member: active, ready }));
}

// The same entry point for every existing guide. The compiled page model,
 // not the calling guide, chooses standalone vs family presentation.
export function hasDocumentationStudio(model) {
  return Boolean(model && (hasStudioRecipe(model.current.unit) ||
    model.family?.members.filter(member => hasStudioRecipe(member.unit) || member.examples.length).length > 1));
}

// Review-only admission. Keep the production renderer unchanged without an explicit URL opt-in.
const reviewUnits = new Set(['component:button','component:text','component:combobox','component:dialog','component:slider','component:app-shell']);
export function DocumentationStudio({ links, title, explorer = false }) {
  const model = links.studioPage;
  const [review, setReview] = useState(false);
  useEffect(() => {
    setReview(new URLSearchParams(window.location.search).get('studio') === 'developer');
  }, []);
  const developerStudio = review && reviewUnits.has(model?.current.unit);
  const useExplorer = explorer || developerStudio;
  if (!model) return null;
  if (model.family && model.family.members.filter(member => hasStudioRecipe(member.unit) || member.examples.length).length > 1) {
    return h(ComponentFamilyStudio, { members: model.family.members, familyLabel: model.family.label, relatedLinks: links.componentRelationLinks, explorer: useExplorer, developerStudio, key: developerStudio ? 'review' : 'default', initialUnit: developerStudio ? model.current.unit : undefined });
  }
  const adapter = resolveStudioAdapter(model.current);
  return adapter ? h(ComponentPlayground, { adapter, title: previewTitle(model.current, title ?? model.current.title),
    measurements: model.current.measurements, componentRelations: model.current.componentRelations, relatedLinks: links.componentRelationLinks, previewFirst: developerStudio, developerStudio, key: developerStudio ? 'review' : 'default' }) : null;
}
