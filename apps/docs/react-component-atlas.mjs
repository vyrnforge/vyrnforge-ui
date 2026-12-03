import { createElement as h, useEffect, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { Code } from '@vyrnforge/react/code';

const panelStyle = { border: '1px solid var(--vf-color-border-required)', borderRadius: 'var(--vf-control-radius)', padding: 'var(--vf-space-md)', minInlineSize: 0 };
const wrapStyle = { overflowWrap: 'anywhere', minInlineSize: 0 };
const round = value => Math.round(value * 10) / 10;

function readSnapshot(target, model) {
  const computed = window.getComputedStyle(target);
  const rect = target.getBoundingClientRect();
  const properties = Object.fromEntries(model.styles.flatMap(group => group.properties.map(entry =>
    [entry.property, computed.getPropertyValue(entry.property).trim()])));
  const tokenNames = [...new Set(model.styles.flatMap(group => group.properties.flatMap(entry => entry.tokens)))];
  return {
    width: round(rect.width), height: round(rect.height), properties,
    tokens: Object.fromEntries(tokenNames.map(token => [token, computed.getPropertyValue(token).trim()])),
    states: [target.matches(':hover') && 'hover', target.matches(':active') && 'active',
      target.matches(':focus-visible') && 'focus-visible', target.matches(':disabled') && 'disabled',
      target.hasAttribute('data-vf-loading') && 'loading'].filter(Boolean),
    label: target.textContent.trim(),
    icon: Boolean(target.querySelector('svg')),
    iconOnly: target.hasAttribute('data-vf-icon-only'),
    busy: target.hasAttribute('data-vf-loading'),
    busyWidth: parseFloat(window.getComputedStyle(target, '::before').width) || 0,
    outline: computed.outlineStyle !== 'none' ? computed.outlineColor : null,
    rtl: computed.direction === 'rtl',
  };
}

function useSpecimen(model, previewRegion, environment) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    const region = previewRegion.current;
    if (!region) return;
    let frame = 0;
    let disposed = false;
    const resize = new ResizeObserver(schedule);
    let target = null;
    function measure() {
      frame = 0;
      if (disposed) return;
      const next = region.querySelector(model.rootSelector);
      if (next !== target) {
        if (target) resize.unobserve(target);
        target = next;
        if (target) resize.observe(target);
      }
      const result = target ? readSnapshot(target, model) : null;
      setSnapshot(old => JSON.stringify(old) === JSON.stringify(result) ? old : result);
    }
    function schedule() {
      if (!disposed && !frame) frame = window.requestAnimationFrame(measure);
    }
    resize.observe(region);
    const mutation = new MutationObserver(schedule);
    mutation.observe(region, { subtree: true, attributes: true, childList: true, characterData: true });
    mutation.observe(document.documentElement, { attributes: true });
    const events = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout', 'keydown', 'keyup', 'transitionend', 'transitioncancel'];
    for (const name of events) region.addEventListener(name, schedule);
    window.addEventListener('resize', schedule);
    const media = ['(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)', '(forced-colors: active)'].map(query => window.matchMedia(query));
    for (const query of media) query.addEventListener('change', schedule);
    document.fonts?.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      for (const name of events) region.removeEventListener(name, schedule);
      window.removeEventListener('resize', schedule);
      for (const query of media) query.removeEventListener('change', schedule);
    };
  }, [model, previewRegion, environment]);
  return snapshot;
}

// Diagram is a schematic of measured geometry, not a second interactive Button
// or a public DOM anatomy. The real preview remains the source of truth.
function ButtonDiagram({ snapshot }) {
  const values = snapshot?.properties ?? {};
  const scale = snapshot ? Math.min(205 / Math.max(snapshot.width, 1), 62 / Math.max(snapshot.height, 1), 2) : 1;
  const width = snapshot ? Math.max(1, snapshot.width * scale) : 170;
  const height = snapshot ? Math.max(1, snapshot.height * scale) : 42;
  const x = (320 - width) / 2, y = 75 - height / 2;
  const padding = Math.min(width / 3, (parseFloat(values['padding-inline-start']) || 0) * scale);
  const radius = Math.min(width / 2, height / 2, (parseFloat(values['border-top-left-radius']) || 0) * scale);
  const artwork = snapshot?.icon && !(snapshot?.iconOnly && snapshot?.busy);
  const busySize = Math.min(height * .65, Math.max(6, (snapshot?.busyWidth || 10) * scale));
  const busyX = snapshot?.iconOnly ? 160 : snapshot?.rtl ? x + width - padding - busySize / 2 : x + padding + busySize / 2;
  const artworkX = snapshot?.iconOnly ? 160 : snapshot?.rtl ? x + width - padding - 5 - (snapshot?.busy ? busySize + 4 : 0) : x + padding + 5 + (snapshot?.busy ? busySize + 4 : 0);
  const label = snapshot?.iconOnly ? '' : (snapshot?.label || 'Content');
  const shown = label.length > 20 ? label.slice(0, 19) + '…' : label;
  const fg = values.color || 'currentColor';
  const bg = values['background-color'] || 'transparent';
  const border = values['border-top-color'] || 'currentColor';
  const marker = (n, mx, my, tx, ty) => h('g', { key: n },
    h('path', { d: 'M' + mx + ' ' + my + ' L' + tx + ' ' + ty, stroke: 'currentColor', fill: 'none', strokeWidth: 1 }),
    h('circle', { cx: mx, cy: my, r: 9, fill: 'var(--vf-color-surface)', stroke: 'currentColor' }),
    h('text', { x: mx, y: my + 3, textAnchor: 'middle', fontSize: 10, fill: 'currentColor' }, n));
  return h('svg', { viewBox: '0 0 320 164', width: '100%', 'aria-hidden': true, style: { display: 'block', maxBlockSize: '16rem' } },
    h('rect', { x: x - 5, y: y - 5, width: width + 10, height: height + 10, rx: radius + 5,
      fill: 'none', stroke: snapshot?.outline || 'currentColor', strokeDasharray: snapshot?.outline ? undefined : '3 4', opacity: snapshot?.outline ? 1 : .6 }),
    h('rect', { x, y, width, height, rx: radius, fill: bg, stroke: border, strokeWidth: 1 }),
    h('path', { d: 'M' + (x + padding) + ' ' + y + ' V' + (y + height) + ' M' + (x + width - padding) + ' ' + y + ' V' + (y + height), stroke: fg, strokeDasharray: '2 3', opacity: .55 }),
    snapshot?.busy ? h('circle', { cx: busyX, cy: 75, r: busySize / 2 - 1, fill: 'none', stroke: fg, strokeWidth: 2, strokeDasharray: `${busySize * 1.9} ${busySize * 1.25}` }) : null,
    artwork ? h('rect', { x: artworkX - 5, y: 70, width: 10, height: 10, rx: 2, stroke: fg, fill: 'none' }) : null,
    shown ? h('text', { x: 160 + (snapshot?.rtl ? -1 : 1) * ((snapshot?.busy ? busySize / 2 : 0) + (artwork ? 6 : 0)), y: 79, textAnchor: 'middle', fontSize: Math.min(12, Math.max(7, width / Math.max(8, shown.length) * 1.4)), fill: fg }, shown) : null,
    marker(1, 18, 27, x + 2, y + 2),
    marker(2, 160, 17, 160, 67),
    marker(3, 18, 111, x + padding, y + height - 2),
    marker(4, 302, 27, x + width + 5, y - 3),
    snapshot?.busy ? marker(5, 302, 111, busyX, 75) : null,
    h('path', { d: 'M' + x + ' 133 H' + (x + width) + ' M' + x + ' 129 V137 M' + (x + width) + ' 129 V137', stroke: 'currentColor', fill: 'none', opacity: .7 }));
}

function StyleGroup({ group, snapshot }) {
  const tokens = [...new Set(group.properties.flatMap(entry => entry.tokens))];
  return h(Flow, { gap: 'sm', style: panelStyle },
    h(Text, { as: 'h4', variant: 'heading-sm' }, group.group),
    h('dl', { style: { margin: 0, ...wrapStyle } },
      ...group.properties.map(entry => h('div', { key: entry.property, style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)', gap: 'var(--vf-space-xs)', alignItems: 'baseline', paddingBlock: 'var(--vf-space-xs)' } },
        h('dt', null, h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, entry.label)),
        h('dd', { style: { marginInlineStart: 0, minInlineSize: 0 } },
          h(Flow, { direction: 'inline', align: 'center', wrap: 'wrap', gap: 'xs' },
            entry.property.endsWith('color') && snapshot?.properties[entry.property] ? h('span', { 'aria-hidden': true, style: { display: 'inline-block', inlineSize: '1rem', blockSize: '1rem', border: '1px solid currentColor', backgroundColor: snapshot.properties[entry.property] } }) : null,
            h(Code, { 'data-vf-docs-atlas-property': entry.property, style: wrapStyle }, snapshot?.properties[entry.property] || '—')))))),
    tokens.length ? h('details', null,
      h('summary', null, group.group + ' token references'),
      h('dl', { style: { margin: 0, ...wrapStyle } }, ...group.properties.filter(entry => entry.tokens.length).map(entry =>
        h('div', { key: entry.property, style: { marginBlockStart: 'var(--vf-space-sm)' } },
          h('dt', null, h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, entry.label)),
          h('dd', { style: { marginInlineStart: 0 } }, h('ul', { style: { paddingInlineStart: '1.25rem', marginBlock: 0 } },
            ...entry.tokens.map(token => h('li', { key: token },
              h(Code, { style: wrapStyle }, token),
              snapshot?.tokens[token] ? h(Text, { as: 'span', variant: 'body-sm', style: wrapStyle }, ' · ' + snapshot.tokens[token]) : null)))))))) : null);
}

export function ComponentAtlas({ model, previewRegion, environment, relatedLinks }) {
  const snapshot = useSpecimen(model, previewRegion, environment);
  return h(Flow, { as: 'section', gap: 'md', id: 'react-' + model.unit.split(':').at(-1) + '-atlas', 'aria-label': 'Component Atlas', 'data-vf-docs-component-atlas': model.unit },
    h(Text, { as: 'h3', variant: 'heading-sm' }, 'Component Atlas'),
    h(Text, { as: 'p', variant: 'body-sm' }, 'Inspect the rendered preview above. Measurements reflect the browser cascade in the current theme and configuration; related tokens are source-backed candidates, not a computed cascade trace.'),
    h(AutoGrid, { minItemSize: '16rem', gap: 'md' },
      h(Flow, { gap: 'sm', style: panelStyle },
        h(Text, { as: 'h4', variant: 'heading-sm' }, '2D anatomy'),
        h(ButtonDiagram, { snapshot }),
        h(Text, { variant: 'body-sm', 'data-vf-docs-atlas-size': '' }, snapshot ? snapshot.width + ' × ' + snapshot.height + ' CSS px' : 'Live size available after hydration.'),
        h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Schematic · dashed outline marks the focus indication location; it is not a simulated focus state.'),
        h(Text, { variant: 'body-sm', 'data-vf-docs-atlas-state': '' }, snapshot ? 'Observed: ' + (snapshot.states.join(', ') || 'resting') : 'Waiting for live measurement.')),
      h(Flow, { gap: 'sm', style: panelStyle },
        h(Text, { as: 'h4', variant: 'heading-sm' }, 'Visual parts'),
        h(Flow, { as: 'ol', gap: 'sm', style: { margin: 0, paddingInlineStart: '1.5rem' } }, ...model.parts.map(part => h('li', { key: part.id },
          h(Text, { as: 'span', variant: 'body-sm' }, part.label + ' — ' + part.description)))))),
    h(Text, { as: 'h4', variant: 'heading-sm' }, 'Resolved styling'),
    h(AutoGrid, { minItemSize: '20rem', gap: 'md' }, ...model.styles.map(group => h(StyleGroup, { key: group.group, group, snapshot }))),
    h(Text, { as: 'h4', variant: 'heading-sm' }, 'Related product knowledge'),
    h(AutoGrid, { minItemSize: '18rem', gap: 'sm' }, ...model.relationships.map(relation => h(Flow, { key: relation.target, gap: 'xs', style: panelStyle },
      relatedLinks?.[relation.target] ? h(Link, { href: relatedLinks[relation.target] }, relation.label) : h(Text, { as: 'span' }, relation.label),
      h(Text, { variant: 'body-sm', tone: 'secondary' }, relation.type === 'alternativeTo' ? 'Alternative' : relation.type === 'composesWith' ? 'Composition' : 'Related'),
      h(Text, { variant: 'body-sm' }, relation.description)))),
    h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Semantic relationships are authored guidance, not implementation dependency edges.'));
}
