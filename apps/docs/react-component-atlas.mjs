import { createElement as h, useEffect, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { Code } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';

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
    iconTrailing: Boolean(target.lastElementChild?.matches('svg') && target.lastChild === target.lastElementChild),
    focusColor: computed.getPropertyValue('--vf-color-focus-ring').trim(),
    canvasBackground: computed.getPropertyValue('--vf-color-surface').trim(),
    canvasForeground: computed.getPropertyValue('--vf-color-text').trim(),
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

// Enlarged schematic using measured specimen geometry and resolved paint.
// Annotation positions are documentation presentation, not public slots.
function ButtonDiagram({ snapshot, active, expanded, focusRule }) {
  const v = snapshot?.properties ?? {};
  const scale = snapshot ? Math.min(280 / Math.max(snapshot.width, 1), 86 / Math.max(snapshot.height, 1), 3) : 1;
  const w = snapshot ? Math.max(1, snapshot.width * scale) : 220;
  const height = snapshot ? Math.max(1, snapshot.height * scale) : 64;
  const x = 240 - w / 2, y = 150 - height / 2, right = x + w, bottom = y + height;
  const pad = Math.min(w / 3, (parseFloat(v['padding-inline-start']) || 0) * scale);
  const radius = Math.min(w / 2, height / 2, (parseFloat(v['border-top-left-radius']) || 0) * scale);
  const ringOffset = Math.max(4, (parseFloat(focusRule?.declarations['outline-offset']) || 0) * scale);
  const ringColor = snapshot?.outline || snapshot?.focusColor || 'var(--vf-color-focus-ring)';
  const foreground = v.color || 'var(--vf-color-accent-foreground)';
  const bg = v['background-color'] || 'var(--vf-color-accent-background)';
  const border = v['border-top-color'] || 'currentColor';
  const label = snapshot?.iconOnly ? '' : snapshot?.label || 'Save changes';
  const shown = label.length > 24 ? label.slice(0, 23) + '…' : label;
  const icon = snapshot?.icon && !(snapshot?.iconOnly && snapshot?.busy);
  const iconSize = Math.min(height * .46, 28);
  const leading = !snapshot?.rtl !== Boolean(snapshot?.iconTrailing);
  const iconX = snapshot?.iconOnly ? 240 : leading ? x + pad + iconSize / 2 : right - pad - iconSize / 2;
  const spinner = Math.min(height * .45, Math.max(9, (snapshot?.busyWidth || 10) * scale));
  const spinnerX = snapshot?.iconOnly ? 240 : snapshot?.rtl ? right - pad - spinner / 2 : x + pad + spinner / 2;
  const shift = (icon && !snapshot?.iconOnly ? (leading ? 1 : -1) * iconSize / 2 : 0) + (snapshot?.busy && !snapshot?.iconOnly ? (snapshot.rtl ? -1 : 1) * spinner / 2 : 0);
  const textX = 240 + shift;
  const callout = (key, labelText, tx, ty, points, anchor = 'start') => h('g', { key, className: 'vf-docs-atlas-callout', 'data-vf-docs-atlas-highlight': active === key ? '' : undefined },
    h('polyline', { points, stroke: 'currentColor', strokeWidth: 1, fill: 'none' }),
    h('text', { x: tx, y: ty, textAnchor: anchor, fontSize: 15, fill: 'currentColor' }, labelText));
  return h('div', { className: 'vf-docs-atlas-canvas', style: { '--vf-docs-atlas-canvas-bg':snapshot?.canvasBackground || undefined, '--vf-docs-atlas-canvas-fg':snapshot?.canvasForeground || undefined }, 'data-vf-docs-atlas-expanded': expanded ? '' : undefined },
    h('svg', { viewBox: '0 0 480 310', width: '100%', 'aria-hidden': true, className: 'vf-docs-atlas-diagram' },
      h('rect', { x: x - ringOffset, y: y - ringOffset, width: w + 2 * ringOffset, height: height + 2 * ringOffset, rx: radius + ringOffset,
        fill: 'none', stroke: ringColor, strokeWidth: active === 'Interaction' ? 2.5 : 1.5, strokeDasharray: '5 4' }),
      h('rect', { x, y, width: w, height, rx: radius, fill: bg, stroke: border, strokeWidth: Math.max(1, (parseFloat(v['border-top-width']) || 1) * scale) }),
      ...(active === 'Geometry' && pad > 0 ? [h('rect', { key: 'left', x: x+1, y: y+1, width: pad, height: Math.max(1,height-2), fill: foreground, fillOpacity: .13 }), h('rect', { key: 'right', x: right-pad-1, y: y+1, width: pad, height: Math.max(1,height-2), fill: foreground, fillOpacity: .13 })] : []),
      snapshot?.busy ? h('circle', { cx: spinnerX, cy: 150, r: spinner/2, fill: 'none', stroke: foreground, strokeWidth: 2, strokeDasharray: spinner*1.9 + ' ' + spinner*1.25 }) : null,
      icon ? h('path', { d: 'M3 2 H15 V20 L9 15 L3 20 Z', transform: 'translate(' + (iconX-iconSize/2+(snapshot?.busy && !snapshot?.iconOnly && leading === !snapshot.rtl ? (snapshot.rtl ? -1 : 1)*(spinner+4) : 0)) + ' ' + (150-iconSize/2) + ') scale(' + iconSize/22 + ')', stroke: foreground, strokeWidth: 1.6, fill: 'none', strokeLinejoin: 'round' }) : null,
      shown ? h('text', { x: textX, y: 150, dy: '.35em', textAnchor: 'middle', fill: foreground, fontFamily: v['font-family'], fontWeight: v['font-weight'] || '600', fontSize: Math.min(22, Math.max(9, w / Math.max(8,shown.length)*1.35), (parseFloat(v['font-size'])||14)*scale) }, shown) : null,
      callout('Surface', 'Surface / border', 18, 51, '82,59 ' + (x+Math.min(22,w/4)) + ',59 ' + (x+Math.min(22,w/4)) + ',' + y),
      callout('Interaction', 'Focus-visible boundary', 240, 24, '240,34 240,' + (y-ringOffset), 'middle'),
      callout('Radius', 'Radius', 461, 77, '436,85 436,' + (y+radius) + ' ' + right + ',' + (y+radius), 'end'),
      callout('Geometry', 'Padding', 18, 251, '66,234 ' + (x+Math.max(3,pad/2)) + ',234 ' + (x+Math.max(3,pad/2)) + ',' + bottom),
      callout('Typography', snapshot?.iconOnly ? (snapshot?.busy ? 'Loading indicator' : 'Icon') : 'Label', 461, 260, '414,243 ' + (snapshot?.iconOnly ? 240 : textX) + ',243 ' + (snapshot?.iconOnly ? 240 : textX) + ',' + (150+height*.25), 'end'),
      snapshot?.busy && !snapshot?.iconOnly ? callout('Busy','Loading indicator',18,92,'95,97 '+spinnerX+',97 '+spinnerX+',150') : null,
      h('path', { d: 'M' + x + ' ' + (bottom+14) + ' H' + right + ' M' + x + ' ' + (bottom+8) + ' V' + (bottom+20) + ' M' + right + ' ' + (bottom+8) + ' V' + (bottom+20), stroke: 'currentColor', fill: 'none', opacity: .65 }),
      h('text', { x:240, y:291, fontSize:14, textAnchor:'middle', fill:'currentColor', opacity:.75 }, 'Measured component geometry')));
}

function StyleGroup({ group, snapshot, focusRule }) {
  return h(Flow, { gap: 'sm', className: 'vf-docs-atlas-details' },
    h(Text, { as:'h4', variant:'heading-sm' }, group.group === 'Interaction' ? 'Focus indication' : group.group === 'Geometry' ? 'Spacing and geometry' : group.group === 'Typography' ? 'Typography' : 'Surface styling'),
    group.group === 'Interaction' && focusRule ? h('dl', { className:'vf-docs-atlas-table' },
      ...[['Color', focusRule.declarations.outline.match(/var\((--vf-[^)]+)\)/)?.[1] ?? focusRule.declarations.outline], ['Outline', focusRule.declarations.outline.replace(/\s*var\([^)]+\)/,'')], ['Offset', focusRule.declarations['outline-offset']], ['Trigger', ':focus-visible']].map(([label,value]) => h('div',{key:label},h('dt',null,label),h('dd',null,h(Code,{style:wrapStyle},value))))) : null,
    group.group === 'Interaction' ? h(Text, {variant:'body-sm',tone:'secondary'}, 'The dashed boundary illustrates the declared focus rule. Actual keyboard focus and computed values are inspected separately.') : null,
    h(group.group === 'Interaction' ? 'details' : 'div', {className:'vf-docs-atlas-disclosure'},
      group.group === 'Interaction' ? h('summary',null,'Observed CSS values') : null,
      h('dl', { className:'vf-docs-atlas-table', 'aria-label':'Observed CSS values' },
      ...group.properties.map(entry => h('div', { key:entry.property },
        h('dt',null,h(Text,{as:'span',variant:'body-sm',tone:'secondary'},entry.label)),
        h('dd',null,h(Flow,{direction:'inline',align:'center',wrap:'wrap',justify:'end',gap:'xs'},
          entry.property.endsWith('color') && snapshot?.properties[entry.property] ? h('span',{'aria-hidden':true,className:'vf-docs-atlas-swatch',style:{backgroundColor:snapshot.properties[entry.property]}}) : null,
          h(Code,{'data-vf-docs-atlas-property':entry.property,style:wrapStyle},snapshot?.properties[entry.property] || '—'))))))),
    group.properties.some(entry=>entry.tokens.length) ? h('details', {className:'vf-docs-atlas-disclosure'},
      h('summary',null,group.group+' token references'),
      h('dl',{style:{margin:0,...wrapStyle}},...group.properties.filter(entry=>entry.tokens.length).map(entry=>h('div',{key:entry.property,style:{marginBlockStart:'var(--vf-space-sm)'}},
        h('dt',null,entry.label),h('dd',{style:{marginInlineStart:0}},h('ul',{style:{paddingInlineStart:'1.25rem',marginBlock:0}},...entry.tokens.map(token=>h('li',{key:token},h(Code,{style:wrapStyle},token),snapshot?.tokens[token] ? h(Text,{as:'span',variant:'body-sm',style:wrapStyle},' · '+snapshot.tokens[token]) : null)))))))) : null);
}

export function ComponentAtlas({ model, previewRegion, environment, relatedLinks, config, update, ready, direction }) {
  const snapshot = useSpecimen(model, previewRegion, environment);
  const [active,setActive] = useState('Interaction');
  const [expanded,setExpanded] = useState(false);
  const variantKey = config.presentation === 'fab' ? 'fabVariant' : 'variant';
  const choices = (name,key,values) => h(Flow,{direction:'inline',wrap:'wrap',gap:'xs',role:'group','aria-label':name},
    ...values.map(([value,label])=>h(Button,{key:value,type:'button',size:'sm',variant:config[key]===value?'primary':'ghost','aria-pressed':config[key]===value,'aria-label':'Atlas '+label,disabled:!ready,onClick:()=>update(key,value)},label)));
  const groups = ['Surface','Geometry','Typography','Interaction'].map(id=>model.styles.find(group=>group.group===id)).filter(Boolean);
  const labels = {Surface:'Surface',Geometry:'Spacing',Typography:'Text',Interaction:'Focus'};
  return h(Flow,{as:'section',gap:'md',className:'vf-docs-atlas',id:'react-'+model.unit.split(':').at(-1)+'-atlas','aria-label':'Component Atlas','data-vf-docs-component-atlas':model.unit},
    h(Flow,{direction:'inline',align:'start',justify:'space-between',gap:'sm'},
      h(Flow,{gap:'xs'},h(Text,{variant:'body-sm',tone:'secondary'},'Actions / Button'),h(Text,{as:'h3',variant:'heading-md'},'Button anatomy'),h(Text,{variant:'body-sm',tone:'secondary'},'Interactive action · Native button semantics')),
      h(Button,{type:'button',size:'sm',variant:'ghost','aria-pressed':expanded,disabled:!ready,onClick:()=>setExpanded(old=>!old)},expanded?'Reduce canvas':'Expand canvas')),
    h(Flow,{direction:'inline',wrap:'wrap',align:'center',gap:'md',className:'vf-docs-atlas-controls'},
      choices('Atlas variant',variantKey,config.presentation==='fab'?[['primary','Primary'],['secondary','Secondary']]:[['primary','Primary'],['secondary','Secondary'],['ghost','Ghost']]),
      choices('Atlas size','size',[['sm','SM'],['md','MD'],['lg','LG']]),
      config.presentation!=='fab'?h(Button,{type:'button',size:'sm',variant:'ghost','aria-pressed':config.artwork==='icon','aria-label':'Atlas inline icon',disabled:!ready,onClick:()=>update('artwork',config.artwork==='icon'?'none':'icon')},'Icon'):null),
    h(ButtonDiagram,{snapshot,active,expanded,focusRule:model.focusRule}),
    h(Flow,{direction:'inline',wrap:'wrap',justify:'space-between',gap:'xs'},
      h(Text,{variant:'body-sm','data-vf-docs-atlas-size':''},snapshot?snapshot.width+' × '+snapshot.height+' CSS px':'Live size available after hydration.'),
      h(Text,{variant:'body-sm','data-vf-docs-atlas-state':''},snapshot?'Observed: '+(snapshot.states.join(', ')||'resting'):'Waiting for live measurement.')),
    h(TabsRoot,{value:active,onValueChange:setActive,dir:direction,className:'vf-docs-atlas-tabs'},
      h(TabsList,{'aria-label':'Atlas styling sections',className:'vf-docs-atlas-tablist'},...groups.map(group=>h(TabsTab,{key:group.group,value:group.group,disabled:!ready},labels[group.group]))),
      ...groups.map(group=>h(TabsPanel,{key:group.group,value:group.group},h(StyleGroup,{group,snapshot,focusRule:model.focusRule})))),
    h('details',{className:'vf-docs-atlas-disclosure'},h('summary',null,'Anatomy and interaction notes'),
      h(Flow,{as:'ul',gap:'sm',style:{paddingInlineStart:'1.25rem'}},...model.parts.map(part=>h('li',{key:part.id},h(Text,{as:'span',variant:'body-sm'},part.label+' — '+part.description))))),
    h(Text,{as:'h4',variant:'heading-sm'},'Related product knowledge'),
    h(AutoGrid,{minItemSize:'16rem',gap:'sm'},...model.relationships.map(relation=>h(Flow,{key:relation.target,gap:'xs',style:panelStyle},
      relatedLinks?.[relation.target]?h(Link,{href:relatedLinks[relation.target]},relation.label):h(Text,{as:'span'},relation.label),
      h(Text,{variant:'body-sm',tone:'secondary'},relation.type==='alternativeTo'?'Alternative':relation.type==='composesWith'?'Composition':'Related'),
      h(Text,{variant:'body-sm'},relation.description)))),
    h(Text,{variant:'body-sm',tone:'secondary'},'Enlarged schematic from the live specimen in Component Studio. Related tokens are candidates, and semantic relationships are not import dependencies.'));
}
