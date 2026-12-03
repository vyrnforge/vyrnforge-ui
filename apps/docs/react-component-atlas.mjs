import { createElement as h, useEffect, useRef, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { Code } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';

const panelStyle = { border: '1px solid var(--vf-color-border-required)', borderRadius: 'var(--vf-control-radius)', padding: 'var(--vf-space-md)', minInlineSize: 0 };
const wrapStyle = { overflowWrap: 'anywhere', minInlineSize: 0 };
const round = value => Math.round(value * 10) / 10;

const px = value => Number.parseFloat(value) || 0;
const dimensions = box => box ? round(box.width) + ' × ' + round(box.height) + ' CSS px' : 'Not present';
function relativeBox(rect, origin) {
  return { x: round(rect.left-origin.x), y: round(rect.top-origin.y), width: round(rect.width), height: round(rect.height) };
}

// Text ranges are measured without inserting public slots or altering children.
function labelBoxes(target, origin) {
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const boxes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim() || node.parentElement?.closest('svg,[aria-hidden="true"]')) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width && rect.height) boxes.push(relativeBox(rect,origin));
    }
  }
  return boxes;
}

function unionBoxes(boxes) {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map(box=>box.x)), y = Math.min(...boxes.map(box=>box.y));
  const right = Math.max(...boxes.map(box=>box.x+box.width)), bottom = Math.max(...boxes.map(box=>box.y+box.height));
  return { x, y, width:round(right-x), height:round(bottom-y) };
}

function readSnapshot(target, model, stage) {
  const computed = window.getComputedStyle(target);
  const rect = target.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const origin = { x:stageRect.left+stage.clientLeft, y:stageRect.top+stage.clientTop };
  const root = relativeBox(rect,origin);
  const properties = Object.fromEntries(model.styles.flatMap(group => group.properties.map(entry =>
    [entry.property, computed.getPropertyValue(entry.property).trim()])));
  const tokenNames = [...new Set(model.styles.flatMap(group => group.properties.flatMap(entry => entry.tokens)))];
  const iconNode = target.querySelector('svg');
  const iconRect = iconNode && window.getComputedStyle(iconNode).visibility !== 'hidden' ? iconNode.getBoundingClientRect() : null;
  const icon = iconRect?.width && iconRect?.height ? relativeBox(iconRect,origin) : null;
  const labels = labelBoxes(target,origin);
  const label = unionBoxes(labels);
  const gap = icon && label && (icon.x+icon.width <= label.x || label.x+label.width <= icon.x)
    ? { x:Math.min(icon.x+icon.width,label.x+label.width), y:Math.max(icon.y,label.y),
        width:round(Math.max(icon.x,label.x)-Math.min(icon.x+icon.width,label.x+label.width)),
        height:round(Math.max(0,Math.min(icon.y+icon.height,label.y+label.height)-Math.max(icon.y,label.y))) } : null;
  const sides = ['Top','Right','Bottom','Left'];
  const padding = Object.fromEntries(sides.map(side=>[side.toLowerCase(),px(computed['padding'+side])]));
  const border = Object.fromEntries(sides.map(side=>[side.toLowerCase(),px(computed['border'+side+'Width'])]));
  const busy = target.hasAttribute('data-vf-loading');
  const pseudo = busy ? window.getComputedStyle(target,'::before') : null;
  return {
    width: root.width, height: root.height, root, stage:{width:stage.clientWidth,height:stage.clientHeight},
    padding,border,icon,labels,label,gap,properties,
    tokens: Object.fromEntries(tokenNames.map(token => [token, computed.getPropertyValue(token).trim()])),
    states: [target.matches(':hover') && 'hover', target.matches(':active') && 'active',
      target.matches(':focus-visible') && 'focus-visible', target.matches(':disabled') && 'disabled',
      busy && 'loading'].filter(Boolean),
    focusColor: computed.getPropertyValue('--vf-color-focus-ring').trim(),
    canvasBackground: computed.getPropertyValue('--vf-color-surface').trim(),
    canvasForeground: computed.getPropertyValue('--vf-color-text').trim(),
    busySize: pseudo ? { width:pseudo.width,height:pseudo.height } : null,
  };
}

function useSpecimen(model, previewRegion, stageRef, environment) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    const region = previewRegion.current;
    const stage = stageRef.current;
    if (!region || !stage) return;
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
      const result = target ? readSnapshot(target, model, stage) : null;
      setSnapshot(old => JSON.stringify(old) === JSON.stringify(result) ? old : result);
    }
    function schedule() {
      if (!disposed && !frame) frame = window.requestAnimationFrame(measure);
    }
    resize.observe(region);
    resize.observe(stage);
    const mutation = new MutationObserver(schedule);
    mutation.observe(region, { subtree: true, attributes: true, childList: true, characterData: true });
    mutation.observe(document.documentElement, { attributes: true });
    const events = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout', 'keydown', 'keyup', 'transitionend', 'transitioncancel'];
    for (const name of events) region.addEventListener(name, schedule);
    region.addEventListener('scroll', schedule, true);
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
      region.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      for (const query of media) query.removeEventListener('change', schedule);
    };
  }, [model, previewRegion, stageRef, environment]);
  return snapshot;
}

// The SVG only annotates a real React specimen. It never paints a replacement
// surface, label, icon, spinner, or shadow. All coordinates are CSS pixels.
function MeasurementOverlay({ snapshot, layers, focusRule }) {
  if (!snapshot || !snapshot.stage.width || !snapshot.stage.height) return null;
  const { root:r, padding:p, border:b, icon, labels, gap, stage, properties:v } = snapshot;
  const x=r.x,y=r.y,w=r.width,height=r.height,right=x+w,bottom=y+height;
  const inner={x:x+b.left,y:y+b.top,width:Math.max(0,w-b.left-b.right),height:Math.max(0,height-b.top-b.bottom)};
  const box=(key,rect,layer,value)=>h('rect',{key,x:rect.x,y:rect.y,width:Math.max(0,rect.width),height:Math.max(0,rect.height),
    'data-vf-docs-atlas-layer':layer,'data-vf-docs-atlas-measure':key,'data-vf-docs-atlas-value':value});
  const text=(key,tx,ty,value,anchor='middle')=>h('text',{key,x:tx,y:ty,textAnchor:anchor,className:'vf-docs-atlas-measure-label'},value);
  const line=(key,d)=>h('path',{key,d,className:'vf-docs-atlas-measure-line'});
  const showLabels = stage.width >= 340 && x>=55 && right<=stage.width-55;
  const focusWidth = snapshot.states.includes('focus-visible') ? px(v['outline-width']) : px(focusRule?.declarations.outline);
  const focusOffset = snapshot.states.includes('focus-visible') ? px(v['outline-offset']) : px(focusRule?.declarations['outline-offset']);
  const focusDistance = focusWidth/2+focusOffset;
  const radius = Math.min(w/2,height/2,px(v['border-top-left-radius']));
  const showVertical = showLabels && y>=55 && bottom+56<=stage.height;
  const showWidth = x>=0 && right<=stage.width && bottom+56<=stage.height;
  return h('svg',{viewBox:'0 0 '+stage.width+' '+stage.height, className:'vf-docs-atlas-overlay','aria-hidden':true,focusable:'false'},
    layers.padding ? [
      box('padding-top',{x:inner.x,y:inner.y,width:inner.width,height:p.top},'padding',p.top),
      box('padding-bottom',{x:inner.x,y:inner.y+inner.height-p.bottom,width:inner.width,height:p.bottom},'padding',p.bottom),
      box('padding-left',{x:inner.x,y:inner.y+p.top,width:p.left,height:inner.height-p.top-p.bottom},'padding',p.left),
      box('padding-right',{x:inner.x+inner.width-p.right,y:inner.y+p.top,width:p.right,height:inner.height-p.top-p.bottom},'padding',p.right),
      showVertical ? text('pt',x+w/2,y-25,'Top '+p.top+'px') : null,
      showVertical ? line('ptl','M'+(x+w/2)+' '+(y-21)+' V'+(inner.y+p.top/2)) : null,
      showLabels ? text('pl',x-8,y+height/2+4,p.left+'px','end') : null,
      showLabels ? line('pll','M'+(x-5)+' '+(y+height/2)+' H'+(inner.x+p.left/2)) : null,
      showLabels ? text('pr',right+8,y+height/2+4,p.right+'px','start') : null,
      showLabels ? line('prl','M'+(right+5)+' '+(y+height/2)+' H'+(inner.x+inner.width-p.right/2)) : null,
      showVertical ? text('pb',x+w/2,bottom+20,'Bottom '+p.bottom+'px') : null,
      showVertical ? line('pbl','M'+(x+w/2)+' '+(bottom+10)+' V'+(inner.y+inner.height-p.bottom/2)) : null,
    ] : null,
    layers.gap && gap && gap.width>0 && gap.height>0 ? [
      box('icon-label-gap',gap,'gap',gap.width),
      showVertical ? line('gl','M'+(gap.x+gap.width/2)+' '+gap.y+' V'+(y-46)+' H'+(x+w/2)) : null,
      showVertical ? text('gt',x+w/2,y-51,'Gap '+gap.width+'px') : null,
    ] : null,
    layers.border ? [
      box('border-top',{x,y,width:w,height:b.top},'border',b.top),
      box('border-bottom',{x,y:bottom-b.bottom,width:w,height:b.bottom},'border',b.bottom),
      box('border-left',{x,y,width:b.left,height:height},'border',b.left),
      box('border-right',{x:right-b.right,y,width:b.right,height:height},'border',b.right),
      showLabels ? text('radius',right+6,y-8,'r '+v['border-top-left-radius'],'start') : null,
    ] : null,
    layers.content ? [
      icon ? box('icon',icon,'content',dimensions(icon)) : null,
      ...labels.map((label,index)=>box('label-'+index,label,'content',dimensions(label))),
    ] : null,
    layers.focus && focusWidth>0 ? h('rect',{x:x-focusDistance,y:y-focusDistance,width:w+focusDistance*2,height:height+focusDistance*2,rx:radius+focusDistance,
      fill:'none',stroke:snapshot.focusColor || 'currentColor',strokeWidth:focusWidth,strokeDasharray:snapshot.states.includes('focus-visible')?undefined:'4 3','data-vf-docs-atlas-layer':'focus'}) : null,
    layers.dimensions ? [
      showWidth ? line('width','M'+x+' '+(bottom+31)+' V'+(bottom+41)+' M'+right+' '+(bottom+31)+' V'+(bottom+41)+' M'+x+' '+(bottom+36)+' H'+right) : null,
      showWidth ? text('wt',x+w/2,bottom+53,round(w)+'px') : null,
      showLabels ? line('height','M'+(right+27)+' '+y+' H'+(right+37)+' M'+(right+27)+' '+bottom+' H'+(right+37)+' M'+(right+32)+' '+y+' V'+bottom) : null,
      showLabels ? h('text',{key:'ht',x:right+44,y:y+height/2,textAnchor:'middle',transform:'rotate(90 '+(right+44)+' '+(y+height/2)+')',className:'vf-docs-atlas-measure-label'},round(height)+'px') : null,
    ] : null);
}

const overlayOptions = [['padding','Padding'],['gap','Content gap'],['border','Border / radius'],['dimensions','Dimensions'],['content','Icon / label bounds'],['focus','Focus boundary']];
function MeasurementSummary({ snapshot }) {
  const p=snapshot?.padding, b=snapshot?.border;
  const rows=[
    ['Border box',snapshot?dimensions(snapshot.root):'—'],
    ['Padding top / bottom',p?p.top+' / '+p.bottom+' px':'—'],
    ['Padding left / right',p?p.left+' / '+p.right+' px':'—'],
    ['CSS content gap',snapshot?.properties['column-gap']||'—'],
    ['Measured icon / label gap',snapshot?.gap?snapshot.gap.width+' px':'Not measurable in this configuration'],
    ['Border top / right / bottom / left',b?[b.top,b.right,b.bottom,b.left].join(' / ')+' px':'—'],
    ['Icon bounds',snapshot?dimensions(snapshot.icon):'—'],
    ['Label bounds (text range)',snapshot?dimensions(snapshot.label):'—'],
    ['Loading indicator (computed CSS)',snapshot?.busySize?snapshot.busySize.width+' × '+snapshot.busySize.height:'Not present'],
  ];
  return h('dl',{className:'vf-docs-atlas-table','aria-label':'Live geometry measurements'},...rows.map(([label,value])=>h('div',{key:label},h('dt',null,label),h('dd',null,h(Code,{style:wrapStyle,'data-vf-docs-atlas-metric':label},value)))));
}

function StyleGroup({ group, snapshot, focusRule }) {
  return h(Flow, { gap: 'sm', className: 'vf-docs-atlas-details' },
    h(Text, { as:'h4', variant:'heading-sm' }, group.group === 'Interaction' ? 'Focus indication' : group.group === 'Geometry' ? 'Spacing and geometry' : group.group === 'Typography' ? 'Typography' : 'Surface styling'),
    group.group === 'Interaction' && focusRule ? h('dl', { className:'vf-docs-atlas-table' },
      ...[['Color', focusRule.declarations.outline.match(/var\((--vf-[^)]+)\)/)?.[1] ?? focusRule.declarations.outline], ['Outline', focusRule.declarations.outline.replace(/\s*var\([^)]+\)/,'')], ['Offset', focusRule.declarations['outline-offset']], ['Trigger', ':focus-visible']].map(([label,value]) => h('div',{key:label},h('dt',null,label),h('dd',null,h(Code,{style:wrapStyle},value))))) : null,
    group.group === 'Interaction' ? h(Text, {variant:'body-sm',tone:'secondary'}, 'Enable the Focus boundary overlay to illustrate the declared focus rule. Actual keyboard focus and computed values are inspected separately.') : null,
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

export function ComponentAtlas({ model, previewRegion, environment, relatedLinks, config, update, ready, direction, children }) {
  const stageRef=useRef(null);
  const snapshot = useSpecimen(model, previewRegion, stageRef, environment);
  const [active,setActive] = useState('Geometry');
  const [layers,setLayers]=useState({padding:true,gap:true,border:true,dimensions:true,content:false,focus:false});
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
    h('div',{className:'vf-docs-atlas-canvas',ref:stageRef,style:{'--vf-docs-atlas-canvas-bg':snapshot?.canvasBackground||undefined,'--vf-docs-atlas-canvas-fg':snapshot?.canvasForeground||undefined},'data-vf-docs-atlas-expanded':expanded?'':undefined},
      children,h(MeasurementOverlay,{snapshot,layers,focusRule:model.focusRule})),
    h(Flow,{direction:'inline',wrap:'wrap',gap:'sm',role:'group','aria-label':'Measurement overlays'},
      ...overlayOptions.map(([key,label])=>h('label',{key,className:'vf-docs-atlas-layer-toggle','data-vf-docs-atlas-toggle':key},
        h(Checkbox,{checked:layers[key],disabled:!ready,onChange:event=>{ const checked=event.currentTarget.checked; setLayers(old=>({...old,[key]:checked})); }}),
        h('span',null,label)))),
    h(Text,{variant:'body-sm',tone:'secondary'},'Live React specimen · overlays measure the rendered Button without replacing its styling.'),
    h(Flow,{direction:'inline',wrap:'wrap',justify:'space-between',gap:'xs'},
      h(Text,{variant:'body-sm','data-vf-docs-atlas-size':''},snapshot?snapshot.width+' × '+snapshot.height+' CSS px':'Live size available after hydration.'),
      h(Text,{variant:'body-sm','data-vf-docs-atlas-state':''},snapshot?'Observed: '+(snapshot.states.join(', ')||'resting'):'Waiting for live measurement.')),
    h(TabsRoot,{value:active,onValueChange:setActive,dir:direction,className:'vf-docs-atlas-tabs'},
      h(TabsList,{'aria-label':'Atlas styling sections',className:'vf-docs-atlas-tablist'},...groups.map(group=>h(TabsTab,{key:group.group,value:group.group,disabled:!ready},labels[group.group]))),
      ...groups.map(group=>h(TabsPanel,{key:group.group,value:group.group},group.group==='Geometry'?h(Flow,{gap:'md'},h(MeasurementSummary,{snapshot}),h('details',{className:'vf-docs-atlas-disclosure'},h('summary',null,'All spacing CSS values'),h(StyleGroup,{group,snapshot,focusRule:model.focusRule}))):h(StyleGroup,{group,snapshot,focusRule:model.focusRule})))),
    h('details',{className:'vf-docs-atlas-disclosure'},h('summary',null,'Anatomy and interaction notes'),
      h(Flow,{as:'ul',gap:'sm',style:{paddingInlineStart:'1.25rem'}},...model.parts.map(part=>h('li',{key:part.id},h(Text,{as:'span',variant:'body-sm'},part.label+' — '+part.description))))),
    h(Text,{as:'h4',variant:'heading-sm'},'Related product knowledge'),
    h(AutoGrid,{minItemSize:'16rem',gap:'sm'},...model.relationships.map(relation=>h(Flow,{key:relation.target,gap:'xs',style:panelStyle},
      relatedLinks?.[relation.target]?h(Link,{href:relatedLinks[relation.target]},relation.label):h(Text,{as:'span'},relation.label),
      h(Text,{variant:'body-sm',tone:'secondary'},relation.type==='alternativeTo'?'Alternative':relation.type==='composesWith'?'Composition':'Related'),
      h(Text,{variant:'body-sm'},relation.description)))),
    h(Text,{variant:'body-sm',tone:'secondary'},'The actual Studio component is rendered at its real size; the annotation layers are documentation-only. Related tokens are candidates, and semantic relationships are not import dependencies.'));
}
