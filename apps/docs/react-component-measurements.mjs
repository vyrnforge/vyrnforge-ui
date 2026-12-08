import { createElement as h, useEffect, useId, useRef, useState } from 'react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { routeMeasurementCallouts } from './measurement-callout-routing.mjs';

const panelStyle = { border: '1px solid var(--vf-color-border-required)', borderRadius: 'var(--vf-control-radius)', padding: 'var(--vf-space-md)', minInlineSize: 0 };
const wrapStyle = { overflowWrap: 'anywhere', minInlineSize: 0 };
const round = value => Math.round(value * 10) / 10;

const px = value => Number.parseFloat(value) || 0;
const dimensions = (box, scale = 1) => box ? round(box.width/scale) + ' × ' + round(box.height/scale) + ' CSS px' : 'Not present';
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

function layoutSeparations(target,computed,origin) {
  if (!['flex','inline-flex'].includes(computed.display)) return [];
  const horizontal = computed.flexDirection.startsWith('row') === computed.writingMode.startsWith('horizontal');
  const axisGap = px(computed[computed.flexDirection.startsWith('row')?'columnGap':'rowGap']);
  if (!axisGap) return [];
  const boxes = [...target.children].filter(node=>{
    const style=getComputedStyle(node);
    return !['absolute','fixed'].includes(style.position) && style.visibility!=='hidden' && node.getClientRects().length;
  }).map(node=>relativeBox(node.getBoundingClientRect(),origin)).filter(box=>box.width>0&&box.height>0);
  const result=[];
  for(let index=1;index<boxes.length;index++){
    const a=boxes[index-1],b=boxes[index];
    const [first,second]=horizontal?(a.x<=b.x?[a,b]:[b,a]):(a.y<=b.y?[a,b]:[b,a]);
    const crossStart=horizontal?Math.max(a.y,b.y):Math.max(a.x,b.x);
    const crossEnd=horizontal?Math.min(a.y+a.height,b.y+b.height):Math.min(a.x+a.width,b.x+b.width);
    const distance=horizontal?second.x-first.x-first.width:second.y-first.y-first.height;
    // Wrapped or overlapping children do not define a measurable same-line separation.
    if(distance>0 && crossEnd>crossStart)result.push(horizontal?{x:first.x+first.width,y:crossStart,width:distance,height:crossEnd-crossStart,distance}:{x:crossStart,y:first.y+first.height,width:crossEnd-crossStart,height:distance,distance});
  }
  return result;
}

function readSnapshot(target, model, stage, owner) {
  const computed = window.getComputedStyle(target);
  const rect = target.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const origin = { x:stageRect.left+stage.clientLeft, y:stageRect.top+stage.clientTop };
  const root = relativeBox(rect,origin);
  // Read the actual applied transform, not the requested zoom: fit may cap it.
  // CSS computed lengths remain unscaled; DOM and Range rectangles do not.
  const magnifier = target.closest('[data-vf-docs-measurement-magnifier]');
  const ownerMagnifier = owner.closest('[data-vf-docs-measurement-magnifier]');
  const transform = magnifier ? window.getComputedStyle(magnifier).transform : 'none';
  const scale = transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
  const wrapperRect = ownerMagnifier?.getBoundingClientRect();
  const ownerScale = ownerMagnifier ? new DOMMatrixReadOnly(getComputedStyle(ownerMagnifier).transform === 'none' ? undefined : getComputedStyle(ownerMagnifier).transform).a : 1;
  const viewport = owner.closest('.vf-docs-playground-canvas');
  const viewportStyle = viewport && window.getComputedStyle(viewport);
  const available = viewport ? Math.max(0, viewport.clientWidth-px(viewportStyle.paddingLeft)-px(viewportStyle.paddingRight)) : stage.clientWidth;
  const properties = Object.fromEntries(model.styles.flatMap(group => group.properties.map(entry =>
    [entry.property, computed.getPropertyValue(entry.property).trim()])));
  const tokenNames = [...new Set([...model.styles.flatMap(group => group.properties.flatMap(entry => entry.tokens)),...model.parts.flatMap(part=>part.tokens??[])])];
  const iconNode = model.content === 'inline' ? [...target.querySelectorAll('svg')].find(node=>node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden') : null;
  const iconRect = iconNode && window.getComputedStyle(iconNode).visibility !== 'hidden' ? iconNode.getBoundingClientRect() : null;
  const icon = iconRect?.width && iconRect?.height ? relativeBox(iconRect,origin) : null;
  const labels = model.content === 'inline' ? labelBoxes(target,origin) : [];
  const label = unionBoxes(labels);
  const gap = icon && label && (icon.x+icon.width <= label.x || label.x+label.width <= icon.x)
    ? { x:Math.min(icon.x+icon.width,label.x+label.width), y:Math.max(icon.y,label.y),
        width:round(Math.max(icon.x,label.x)-Math.min(icon.x+icon.width,label.x+label.width)),
        height:round(Math.max(0,Math.min(icon.y+icon.height,label.y+label.height)-Math.max(icon.y,label.y))) } : null;
  const sides = ['Top','Right','Bottom','Left'];
  const padding = Object.fromEntries(sides.map(side=>[side.toLowerCase(),px(computed['padding'+side])]));
  const border = Object.fromEntries(sides.map(side=>[side.toLowerCase(),px(computed['border'+side+'Width'])]));
  const stateTarget = model.stateSelector ? owner.querySelector(model.stateSelector) ?? owner : target;
  const busy = stateTarget.hasAttribute('data-vf-loading') || stateTarget.getAttribute('aria-busy') === 'true';
  const pseudo = busy && model.loadingPseudo ? window.getComputedStyle(stateTarget,model.loadingPseudo) : null;
  const margin = Object.fromEntries(sides.map(side=>[side.toLowerCase(),px(computed['margin'+side])]));
  const topLayer = Boolean(target.closest(':popover-open, dialog:modal'));
  const preview=owner.closest('.vf-docs-component-playground-preview');
  const neighbors=[...(preview?.querySelectorAll('label,[role="status"]')??[])].filter(node=>!node.contains(target)&&!target.contains(node)&&node.textContent.trim()&&node.getClientRects().length).map(node=>relativeBox(node.getBoundingClientRect(),origin));
  // Reserve the visible heading glyph bounds, not its full-width block. On
  // compact canvases a marker may otherwise overlap the Preview heading.
  const previewHeading=preview?.querySelector(':scope > h3');
  if(previewHeading)neighbors.push(...labelBoxes(previewHeading,origin));
  return {
    width: round(rect.width/scale), height: round(rect.height/scale), scale, available, root, stage:{width:stage.clientWidth,height:stage.clientHeight},
    specimen: wrapperRect ? {width:round(wrapperRect.width/ownerScale),height:round(wrapperRect.height/ownerScale)} : null,
    topLayer, neighbors, padding,border,margin,icon,labels,label,gap,layoutGaps:gap?[]:layoutSeparations(target,computed,origin),properties,
    tokens: Object.fromEntries(tokenNames.map(token => [token, computed.getPropertyValue(token).trim()])),
    states: [stateTarget.matches(':hover') && 'hover', stateTarget.matches(':active') && 'active',
      stateTarget.matches(':focus-visible') && 'focus-visible',
      (stateTarget.matches(':disabled') || stateTarget.getAttribute('aria-disabled') === 'true') && 'disabled',
      (stateTarget.matches(':checked') || stateTarget.getAttribute('aria-checked') === 'true') && 'checked',
      stateTarget.matches('input[type="checkbox"]:indeterminate') && 'mixed',
      stateTarget.getAttribute('aria-pressed') === 'true' && 'pressed',
      stateTarget.getAttribute('aria-expanded') === 'true' && 'expanded',
      stateTarget.getAttribute('aria-selected') === 'true' && 'selected',
      busy && 'loading'].filter(Boolean),
    focusColor: computed.getPropertyValue('--vf-color-focus-ring').trim(),
    canvasBackground: computed.getPropertyValue('--vf-color-surface').trim(),
    canvasForeground: computed.getPropertyValue('--vf-color-text').trim(),
    busySize: pseudo ? { width:pseudo.width,height:pseudo.height } : null,
  };
}

function resolveParts(model, region, owner) {
  const result = [{key:'root',label:model.parts.find(part=>part.id==='root')?.label ?? 'Root',node:owner}];
  for (const part of model.parts) {
    if (!part.target) continue;
    const scope = part.target.scope === 'preview' ? region : owner;
    const nodes = [...scope.querySelectorAll(part.target.selector)].filter(node=>node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    const matches = part.target.repeat ? nodes : nodes.slice(0,1);
    // Keep unavailable parts selectable so the user can open a popup or
    // reveal a conditional part without transferring focus to a closed popup.
    if (!matches.length) result.push({key:part.id+':0',label:part.label+' (not visible)',node:null});
    else matches.forEach((node,index)=>result.push({key:part.id+':'+index,label:part.label+(part.target.repeat?' '+(index+1):''),node}));
  }
  return result;
}

// The overview resolves semantic references to the existing live DOM. It is
// not a second specimen, synthetic focus state or public component contract.
function overviewFacts(model,parts,origin) {
  const resolve=(id,match)=>parts.find(part=>(part.key===id||part.key.startsWith(id+':'))&&part.node&&(!match||(match==='checked'?part.node.matches(':checked'):part.node.getAttribute('aria-selected')==='true')))?.node;
  const facts=[];
  const measure=node=>{
    const css=getComputedStyle(node), rect=relativeBox(node.getBoundingClientRect(),origin);
    const wrapper=node.closest('[data-vf-docs-measurement-magnifier]');
    const transform=wrapper?getComputedStyle(wrapper).transform:'none';
    const scale=transform==='none'?1:new DOMMatrixReadOnly(transform).a;
    const padding=['Top','Right','Bottom','Left'].map(side=>px(css['padding'+side]));
    const border=['Top','Right','Bottom','Left'].map(side=>px(css['border'+side+'Width']));
    const content={x:rect.x+(padding[3]+border[3])*scale,y:rect.y+(padding[0]+border[0])*scale,width:Math.max(0,rect.width-(padding[1]+padding[3]+border[1]+border[3])*scale),height:Math.max(0,rect.height-(padding[0]+padding[2]+border[0]+border[2])*scale)};
    const radii=Object.fromEntries(['top-left','top-right','bottom-right','bottom-left'].map(side=>['border-'+side+'-radius',css.getPropertyValue('border-'+side+'-radius')]));
    return {css,rect,scale,padding,border,content,radii,topLayer:Boolean(node.closest(':popover-open, dialog:modal'))};
  };
  for(const note of model.overview??[]) {
    const node=resolve(note.part,note.match);
    if(!node){facts.push({...note,value:note.match==='checked'?'No checked option':note.match==='selected'?'No selected item':'Not visible',rect:null});continue;}
    const m=measure(node);
    let rect=m.rect,value=dimensions(rect,m.scale).replace(' CSS px',' px'),highlight='outline',shape=m.radii;
    let extras={};
    if(note.kind==='content'){
      rect=m.content;value=dimensions(rect,m.scale).replace(' CSS px',' px');highlight='content';shape=null;
    }else if(note.kind==='padding'){
      value=m.padding.join(' / ')+' px';highlight='padding';extras={outer:m.rect,content:m.content,padding:m.padding,border:m.border,scale:m.scale};
    }else if(note.kind==='gap'){
      const gaps=layoutSeparations(node,m.css,origin);
      rect=gaps[0]??null;value=(m.css.columnGap==='normal'&&m.css.rowGap==='normal')?'Normal':(m.css.columnGap===m.css.rowGap?m.css.columnGap:m.css.rowGap+' / '+m.css.columnGap);highlight='gap';shape=null;extras={gaps};
    }else if(note.kind==='travel'){
      const related=resolve(note.relatedPart);
      if(!related){rect=null;value='Not visible';}
      else {
        const thumb=measure(related);
        // Geometric horizontal range, not an asserted observed transition.
        const distance=Math.max(0,m.content.width-thumb.rect.width);
        value=round(distance/m.scale)+' px';
        rect={x:m.content.x+thumb.rect.width/2,y:m.rect.y+m.rect.height/2,width:distance,height:0};
        extras={thumb:thumb.rect,range:rect};highlight='travel';shape=null;
      }
    }else if(note.kind==='focus'){
      const observed=m.css.outlineStyle!=='none'&&px(m.css.outlineWidth)>0;
      value=observed?m.css.outlineWidth+' / '+m.css.outlineOffset:'On keyboard focus';
      highlight=observed?'focus':'none';extras={offset:observed?(px(m.css.outlineOffset)+px(m.css.outlineWidth)/2)*m.scale:0};
    }else if(note.kind==='viewport'){
      const b=node.getBoundingClientRect();
      value='x '+round(b.left)+' / y '+round(b.top)+' px';
      rect=null;shape=null;highlight='none';
    }else if(note.kind==='offset'){
      const anchor=resolve(note.relatedPart);
      const a=anchor?.getBoundingClientRect(), b=node.getBoundingClientRect();
      value=a?'Δx '+round(b.left-a.left)+' / Δy '+round(b.top-a.top)+' px':'Anchor not visible';
      rect=null;shape=null;highlight='none';
    }else if(note.kind==='pseudo-box'){
      // A generated box has no DOMRect. Report computed lengths only; never
      // draw a guessed rectangle or treat these as measured DOM dimensions.
      const css=getComputedStyle(node,note.pseudo);
      const length=v=>/^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(v);
      rect=null;shape=null;highlight='none';
      value=css.display==='none'||['none','normal'].includes(css.content)?'Not rendered':
        length(css.width)&&length(css.height)?`${css.width} × ${css.height} (CSS)`:'Computed size unavailable';
    }else if(note.kind==='indicator'){
      const css=getComputedStyle(node,'::after');
      const length=v=>/^-?\d+(\.\d+)?px$/.test(v)?parseFloat(v)*m.scale:null;
      // Only the bounded absolute pseudo layout is resolved. Omit unknown
      // auto/percentage/transform geometry rather than inventing a DOM box.
      const width=length(css.width),height=length(css.height),left=length(css.left),right=length(css.right),top=length(css.top),bottom=length(css.bottom);
      if(css.display==='none'||['none','normal'].includes(css.content)){
        rect=null;value='Not rendered';
      }else if(css.position==='absolute'&&css.transform==='none'&&width!==null&&height!==null&&(left!==null||right!==null)&&(top!==null||bottom!==null)){
        const border=m.border.map(value=>value*m.scale);
        const containing={x:m.rect.x+border[3],y:m.rect.y+border[0],width:m.rect.width-border[1]-border[3],height:m.rect.height-border[0]-border[2]};
        rect={x:containing.x+(left??(containing.width-right-width)),y:containing.y+(top??(containing.height-bottom-height)),width,height};
        value=dimensions(rect,m.scale).replace(' CSS px',' px');
      }else{rect=null;value='CSS pseudo-element';}
      highlight='indicator';shape=null;
    }
    facts.push({...note,rect,value,highlight,shape,scale:m.scale,topLayer:m.topLayer,...extras});
  }
  return facts;
}

function useSpecimen(model, previewRegion, stageRef, environment, selectedPart) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    const region = previewRegion.current;
    const stage = stageRef.current;
    if (!region || !stage) return;
    let frame = 0;
    let disposed = false;
    const resize = new ResizeObserver(schedule);
    let targets = new Set();
    let lastOpen = null;
    function measure() {
      frame = 0;
      if (disposed) return;
      // A closed/hidden real surface must not be reported as a zero-size specimen.
      const specimenScope = region.querySelector('[data-vf-docs-specimen-content]') ?? region;
      const owner = [...specimenScope.querySelectorAll(model.rootSelector)].find(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
      const parts = owner ? resolveParts(model,specimenScope,owner) : [];
      const selected = parts.find(part=>part.key===selectedPart);
      const next = new Set([owner, selected?.node, owner?.closest('[data-vf-docs-measurement-magnifier]'),...parts.map(part=>part.node)].filter(Boolean));
      for (const node of targets) if (!next.has(node)) resize.unobserve(node);
      for (const node of next) if (!targets.has(node)) resize.observe(node);
      targets = next;
      const rootSnapshot = owner ? readSnapshot(owner,model,stage,owner) : null;
      const measured = selected?.node && owner ? (selected.node === owner ? rootSnapshot : readSnapshot(selected.node,model,stage,owner)) : null;
      const stageRect=stage.getBoundingClientRect();
      const origin={x:stageRect.left+stage.clientLeft,y:stageRect.top+stage.clientTop};
      const partBoxes=parts.map(({key,label,node})=>({key,label,available:Boolean(node),box:node?relativeBox(node.getBoundingClientRect(),origin):null,topLayer:Boolean(node?.closest(':popover-open, dialog:modal')),modal:Boolean(node?.closest('dialog:modal'))}));
      // Reserve room beneath the unpadded preview for an actual open surface.
      // Do not infer a popup's size or move it into the canvas.
      const previewBottom=region.getBoundingClientRect().bottom-origin.y;
      const surfaceRoom=Math.min(320,Math.max(0,...partBoxes.filter(part=>part.topLayer&&!part.modal&&part.box).map(part=>Math.ceil(part.box.y+part.box.height-previewBottom+16))));
      const overview=rootSnapshot?overviewFacts(model,parts,origin):[];
      const tokenReferences=model.parts.filter(part=>part.tokens?.length).map(part=>{
        const target=parts.find(p=>(p.key===part.id||p.key.startsWith(part.id+':'))&&p.node)?.node;
        const css=target?getComputedStyle(target):null;
        return {label:part.label,tokens:part.tokens.map(name=>({name,value:css?.getPropertyValue(name).trim()??''}))};
      });
      if(model.capture==='modal'&&owner?.matches('dialog:modal')&&rootSnapshot)lastOpen={snapshot:rootSnapshot,overview,tokenReferences};
      const canvas=region.querySelector('.vf-docs-playground-canvas');
      const canvasCss=canvas?getComputedStyle(canvas):null;
      const result = {rootSnapshot,measured,selectedPart,parts:partBoxes,surfaceRoom,overview,tokenReferences,lastOpen:rootSnapshot?null:lastOpen,canvasBackground:canvasCss?.getPropertyValue('--vf-color-surface').trim(),canvasForeground:canvasCss?.getPropertyValue('--vf-color-text').trim()};
      setSnapshot(old => JSON.stringify(old) === JSON.stringify(result) ? old : result);
    }
    function schedule() {
      if (!disposed && !frame) frame = window.requestAnimationFrame(measure);
    }
    resize.observe(region);
    resize.observe(stage);
    const mutation = new MutationObserver(schedule);
    mutation.observe(region, { subtree: true, attributes: true, childList: true, characterData: true });
    mutation.observe(stage, { attributes: true });
    mutation.observe(document.documentElement, { attributes: true });
    const events = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout', 'keydown', 'keyup', 'transitionend', 'transitioncancel'];
    for (const name of events) region.addEventListener(name, schedule);
    region.addEventListener('scroll', schedule, true);
    region.addEventListener('toggle', schedule, true);
    window.addEventListener('scroll', schedule, true);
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
      region.removeEventListener('toggle', schedule, true);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      for (const query of media) query.removeEventListener('change', schedule);
    };
  }, [model, previewRegion, stageRef, environment, selectedPart]);
  return snapshot;
}

// The SVG only annotates a real React specimen. It never paints a replacement
// surface, label, icon, spinner, or shadow. Coordinates follow the enlarged
// DOM rectangles; reported values remain original, unscaled CSS pixels.
function overlaps(a,b) { return a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y; }
function contains(a,b) { return a.x<=b.x+.2 && a.y<=b.y+.2 && a.x+a.width>=b.x+b.width-.2 && a.y+a.height>=b.y+b.height-.2; }

// A bounded annotation lane above or below a part is used only if it
// does not intersect another visible non-ancestor part or the canvas edge.
function partAnnotation(snapshot,parts,selectedPart) {
  if(!snapshot) return null;
  const r=snapshot.root, stage=snapshot.stage;
  const obstacles=[...parts.filter(part=>part.key!==selectedPart&&part.box&&!part.topLayer&&!contains(part.box,r)&&!contains(r,part.box)).map(part=>part.box),...(snapshot.neighbors??[])];
  const center=r.x+r.width/2;
  const label=snapshot.width+' × '+snapshot.height+' px';
  const labelWidth=label.length*7+12;
  for(const side of ['above','below']){
    const y=side==='above'?r.y-28:r.y+r.height+8;
    const lane={x:Math.min(r.x,center-labelWidth/2)-3,y,width:Math.max(r.width,labelWidth)+6,height:24};
    if(lane.x<4||lane.y<30||lane.x+lane.width>stage.width-4||lane.y+lane.height>stage.height-4||obstacles.some(box=>overlaps(lane,box)))continue;
    return {side,center,label,y:side==='above'?r.y-7:r.y+r.height+8,textY:side==='above'?r.y-15:r.y+r.height+24};
  }
  return null;
}

// CSS border-radius may use percentages and elliptical corner pairs. Resolve
// the actual four corners in the displayed box and apply CSS overlap scaling.
function roundedOutline(r,properties,scale) {
  const {x,y,width:w,height:h}=r;
  const radius=(value,basis)=>value?.endsWith('%')?px(value)*basis/100:px(value)*scale;
  const corners=['top-left','top-right','bottom-right','bottom-left'].map(side=>{
    const [a,b=a]=(properties['border-'+side+'-radius']??'0px').split(/\s+/);
    return [Math.max(0,radius(a,w)),Math.max(0,radius(b,h))];
  });
  const factor=Math.min(1,...[[w,corners[0][0]+corners[1][0]],[w,corners[3][0]+corners[2][0]],[h,corners[0][1]+corners[3][1]],[h,corners[1][1]+corners[2][1]]].filter(([,sum])=>sum>0).map(([size,sum])=>size/sum));
  const [tl,tr,br,bl]=corners.map(([a,b])=>[a*factor,b*factor]);
  const arc=(pair,ex,ey)=>pair[0]&&pair[1]?' A'+pair[0]+' '+pair[1]+' 0 0 1 '+ex+' '+ey:' L'+ex+' '+ey;
  return 'M'+(x+tl[0])+' '+y+' H'+(x+w-tr[0])+arc(tr,x+w,y+tr[1])+' V'+(y+h-br[1])+arc(br,x+w-br[0],y+h)+' H'+(x+bl[0])+arc(bl,x,y+h-bl[1])+' V'+(y+tl[1])+arc(tl,x+tl[0],y)+' Z';
}

const measurementFactEnabled=(fact,layers)=>fact.kind==='padding'?layers.padding:fact.kind==='gap'?layers.gap:fact.kind==='focus'?layers.focus:fact.kind==='box'?layers.border:fact.kind==='content'?layers.content:fact.kind==='travel'?layers.dimensions:true;

// Route only observed geometry. Keep complete values in the numbered readout.
function OverviewOverlay({ snapshot, facts, layers, parts, emphasized }) {
  const clipId=useId();
  if(!snapshot||!facts?.length)return null;
  const {width,height}=snapshot.stage;
  const visible=facts.map((fact,index)=>({...fact,index:index+1})).filter(fact=>fact.rect&&fact.rect.x>=0&&fact.rect.y>=0&&fact.rect.x+fact.rect.width<=width+1&&fact.rect.y+fact.rect.height<=height+1);
  const isEnabled=fact=>measurementFactEnabled(fact,layers);
  const outlines=visible.filter(fact=>!fact.topLayer&&isEnabled(fact)).map(fact=>{
    const r=fact.rect, common={key:'shape:'+fact.id,'data-vf-docs-measurement-overview-shape':fact.id,className:'vf-docs-measurement-overview-shape','data-kind':fact.highlight,'data-active':emphasized?String(emphasized===fact.id):undefined};
    if(fact.highlight==='none')return null;
    if(fact.highlight==='padding'){
      if(fact.part==='root')return null; // already painted by MeasurementOverlay
      const o=fact.outer,p=fact.padding,b=fact.border,s=fact.scale;
      const inner={x:o.x+b[3]*s,y:o.y+b[0]*s,width:Math.max(0,o.width-(b[1]+b[3])*s),height:Math.max(0,o.height-(b[0]+b[2])*s)};
      const q=fact.content;
      const d='M'+inner.x+' '+inner.y+' h'+inner.width+' v'+inner.height+' h'+(-inner.width)+' Z M'+q.x+' '+q.y+' h'+q.width+' v'+q.height+' h'+(-q.width)+' Z';
      const id=clipId+'-'+fact.id;
      return h('g',{key:'shape:'+fact.id},h('defs',null,h('clipPath',{id},h('path',{d:roundedOutline(o,fact.shape,fact.scale)}))),h('path',{...common,d,fillRule:'evenodd',clipPath:'url(#'+id+')'}));
    }
    if(fact.highlight==='travel'){
      return h('g',common,h('path',{d:'M'+r.x+' '+(r.y-4)+' v8 M'+(r.x+r.width)+' '+(r.y-4)+' v8 M'+r.x+' '+r.y+' h'+r.width}));
    }
    if(fact.highlight==='focus'){
      const d=fact.offset;
      return h('path',{...common,d:roundedOutline({x:r.x-d,y:r.y-d,width:r.width+2*d,height:r.height+2*d},fact.shape,fact.scale)});
    }
    if(fact.highlight==='gap')return h('g',common,...fact.gaps.map((g,index)=>h('rect',{key:index,x:g.x,y:g.y,width:g.width,height:g.height})));
    return fact.shape?h('path',{...common,d:roundedOutline(r,fact.shape,fact.scale)}):h('rect',{...common,x:r.x,y:r.y,width:r.width,height:r.height});
  });
  const routes=routeMeasurementCallouts({width,height,facts:visible.filter(isEnabled),
    obstacles:[...(snapshot.neighbors??[]),...parts.filter(part=>part.box).map(part=>part.box)]});
  const calls=routes.map(({fact,x,y,start,end,compact})=>h('g',{key:'callout:'+fact.id,'data-vf-docs-measurement-overview-callout':fact.id,'data-compact':String(compact),'data-active':emphasized?String(emphasized===fact.id):undefined,className:'vf-docs-measurement-overview-callout'},
    h('path',{d:'M'+start.x+' '+start.y+' L'+end.x+' '+end.y}),
    h('circle',{cx:end.x,cy:end.y,r:2.5}),
    compact?h('g',{className:'vf-docs-measurement-callout-marker'},
      h('rect',{x:x-11,y:y-11,width:22,height:22,rx:6}),
      h('text',{x,y:y+4,textAnchor:'middle'},String(fact.index))):
      h('g',null,h('text',{x,y:y-3,textAnchor:'middle'},fact.index+'. '+fact.label),
        h('text',{x,y:y+11,textAnchor:'middle',className:'vf-docs-measurement-overview-value'},fact.value))));
  return h('svg',{viewBox:'0 0 '+width+' '+height,className:'vf-docs-measurement-overview-overlay','data-vf-docs-measurement-routed':String(routes.length),'aria-hidden':true,focusable:'false'},...outlines,...calls);
}

function OverviewReadout({ facts, historical = false, layers, selected, setSelected, setHovered, setFocused }) {
  return h('dl',{className:'vf-docs-measurement-overview-readout','aria-label':historical?'Last observed open geometry by area':'Live geometry measurements by area'},
    ...facts.map((fact,index)=>{
      const interactive=!historical&&fact.rect&&!fact.topLayer&&fact.highlight!=='none'&&measurementFactEnabled(fact,layers);
      // The visible index is part of the accessible name, including for speech input.
      const label=h('span',{className:'vf-docs-measurement-overview-number'},String(index+1)+' ');
      return h('div',{key:fact.id,'data-vf-docs-measurement-overview-fact':fact.id},
        h('dt',null,interactive?h(Button,{type:'button',size:'sm',variant:'ghost',className:'vf-docs-measurement-fact-button','aria-pressed':selected===fact.id,
          onClick:()=>setSelected(old=>old===fact.id?null:fact.id),
          onPointerEnter:()=>setHovered(fact.id),onPointerLeave:()=>setHovered(null),
          onFocus:()=>setFocused(fact.id),onBlur:()=>setFocused(null)},label,fact.label):h('span',{className:'vf-docs-measurement-fact-static'},label,fact.label)),
        h('dd',null,h(Code,{style:wrapStyle},fact.value)));
    }));
}

function MeasurementOverlay({ snapshot, layers, focusRule, contained, parts, selectedPart, overview }) {
  const clipId=useId();
  if (!snapshot || snapshot.topLayer || !snapshot.stage.width || !snapshot.stage.height) return null;
  const { root:r, icon, labels, gap, stage, properties:v, scale } = snapshot;
  const p = Object.fromEntries(Object.entries(snapshot.padding).map(([side,value])=>[side,value*scale]));
  const b = Object.fromEntries(Object.entries(snapshot.border).map(([side,value])=>[side,value*scale]));
  const x=r.x,y=r.y,w=r.width,height=r.height,right=x+w,bottom=y+height;
  const inner={x:x+b.left,y:y+b.top,width:Math.max(0,w-b.left-b.right),height:Math.max(0,height-b.top-b.bottom)};
  const box=(key,rect,layer,value)=>h('rect',{key,x:rect.x,y:rect.y,width:Math.max(0,rect.width),height:Math.max(0,rect.height),
    'data-vf-docs-measurement-layer':layer,'data-vf-docs-measurement-measure':key,'data-vf-docs-measurement-value':value,clipPath:['padding','border'].includes(layer)?'url(#'+clipId+')':undefined});
  const text=(key,tx,ty,value,anchor='middle')=>h('text',{key,x:tx,y:ty,textAnchor:anchor,className:'vf-docs-measurement-measure-label'},value);
  const line=(key,d)=>h('path',{key,d,className:'vf-docs-measurement-measure-line'});
  // Part annotations must not cover adjacent interactive content. Keep the
  // real highlights and numeric inspector when an internal part is selected.
  const showLabels = !contained && stage.width >= 340 && x>=55 && right<=stage.width-55;
  const focusWidth = scale * (snapshot.states.includes('focus-visible') && v['outline-style']!=='none' ? px(v['outline-width']) : px(focusRule?.declarations.outline));
  const focusOffset = scale * (snapshot.states.includes('focus-visible') ? px(v['outline-offset']) : px(focusRule?.declarations['outline-offset']));
  const focusDistance = focusWidth/2+focusOffset;
  const radius = Math.min(w/2,height/2,px(v['border-top-left-radius'])*scale);
  const clearAbove=!(snapshot.neighbors??[]).some(rect=>overlaps(rect,{x,y:y-55,width:w,height:55}));
  const clearBelow=!(snapshot.neighbors??[]).some(rect=>overlaps(rect,{x,y:bottom,width:w,height:56}));
  const showVertical = showLabels && y>=55 && bottom+56<=stage.height;
  const showWidth = !contained && clearBelow && x>=0 && right<=stage.width && bottom+56<=stage.height;
  const lane=contained&&!overview&&layers.dimensions?partAnnotation(snapshot,parts,selectedPart):null;
  return h('svg',{viewBox:'0 0 '+stage.width+' '+stage.height, className:'vf-docs-measurement-overlay','aria-hidden':true,focusable:'false'},
    h('defs',null,h('clipPath',{id:clipId},h('path',{d:roundedOutline(r,v,scale)}))),
    contained && !overview ? h('path',{d:roundedOutline(r,v,scale),fill:'none',className:'vf-docs-measurement-part-boundary','data-vf-docs-measurement-measure':'selected-part'}) : null,
    lane ? h('g',{'data-vf-docs-measurement-part-callout':''},
      line('part-width','M'+x+' '+(lane.y-3)+' V'+(lane.y+3)+' M'+right+' '+(lane.y-3)+' V'+(lane.y+3)+' M'+x+' '+lane.y+' H'+right),
      text('part-dimensions',lane.center,lane.textY,lane.label)) : null,
    layers.padding ? [
      box('padding-top',{x:inner.x,y:inner.y,width:inner.width,height:p.top},'padding',snapshot.padding.top),
      box('padding-bottom',{x:inner.x,y:inner.y+inner.height-p.bottom,width:inner.width,height:p.bottom},'padding',snapshot.padding.bottom),
      box('padding-left',{x:inner.x,y:inner.y+p.top,width:p.left,height:inner.height-p.top-p.bottom},'padding',snapshot.padding.left),
      box('padding-right',{x:inner.x+inner.width-p.right,y:inner.y+p.top,width:p.right,height:inner.height-p.top-p.bottom},'padding',snapshot.padding.right),
      showVertical && clearAbove ? text('pt',x+w/2,y-25,'Top '+snapshot.padding.top+'px') : null,
      showVertical && clearAbove ? line('ptl','M'+(x+w/2)+' '+(y-21)+' V'+(inner.y+p.top/2)) : null,
      showLabels ? text('pl',x-8,y+height/2+4,snapshot.padding.left+'px','end') : null,
      showLabels ? line('pll','M'+(x-5)+' '+(y+height/2)+' H'+(inner.x+p.left/2)) : null,
      showLabels ? text('pr',right+8,y+height/2+4,snapshot.padding.right+'px','start') : null,
      showLabels ? line('prl','M'+(right+5)+' '+(y+height/2)+' H'+(inner.x+inner.width-p.right/2)) : null,
      showVertical && clearBelow ? text('pb',x+w/2,bottom+20,'Bottom '+snapshot.padding.bottom+'px') : null,
      showVertical && clearBelow ? line('pbl','M'+(x+w/2)+' '+(bottom+10)+' V'+(inner.y+inner.height-p.bottom/2)) : null,
    ] : null,
    layers.margin ? ['top','right','bottom','left'].map(side=>{ const value=snapshot.margin[side]; const size=value*scale; if(size<=0)return null; const rect=side==='top'?{x,y:y-size,width:w,height:size}:side==='bottom'?{x,y:bottom,width:w,height:size}:side==='left'?{x:x-size,y,width:size,height}: {x:right,y,width:size,height}; return box('margin-'+side,rect,'margin',value); }) : null,
    layers.gap && gap && gap.width>0 && gap.height>0 ? [
      box('icon-label-gap',gap,'gap',round(gap.width/scale)),
      showVertical && clearAbove ? line('gl','M'+(gap.x+gap.width/2)+' '+gap.y+' V'+(y-46)+' H'+(x+w/2)) : null,
      showVertical && clearAbove ? text('gt',x+w/2,y-51,'Gap '+round(gap.width/scale)+'px') : null,
    ] : null,
    layers.gap ? snapshot.layoutGaps.map((rect,index)=>box('layout-gap-'+index,rect,'gap',round(rect.distance/scale))) : null,
    layers.border ? [
      box('border-top',{x,y,width:w,height:b.top},'border',snapshot.border.top),
      box('border-bottom',{x,y:bottom-b.bottom,width:w,height:b.bottom},'border',snapshot.border.bottom),
      box('border-left',{x,y,width:b.left,height:height},'border',snapshot.border.left),
      box('border-right',{x:right-b.right,y,width:b.right,height:height},'border',snapshot.border.right),
      showLabels ? text('radius',right+6,y-8,'r '+v['border-top-left-radius'],'start') : null,
    ] : null,
    layers.content ? [
      icon ? box('icon',icon,'content',dimensions(icon,scale)) : null,
      ...labels.map((label,index)=>box('label-'+index,label,'content',dimensions(label,scale))),
    ] : null,
    layers.focus && focusWidth>0 ? h('rect',{x:x-focusDistance,y:y-focusDistance,width:w+focusDistance*2,height:height+focusDistance*2,rx:radius+focusDistance,
      fill:'none',stroke:snapshot.focusColor || 'currentColor',strokeWidth:focusWidth,strokeDasharray:snapshot.states.includes('focus-visible')?undefined:'4 3','data-vf-docs-measurement-layer':'focus'}) : null,
    layers.dimensions ? [
      showWidth ? line('width','M'+x+' '+(bottom+31)+' V'+(bottom+41)+' M'+right+' '+(bottom+31)+' V'+(bottom+41)+' M'+x+' '+(bottom+36)+' H'+right) : null,
      showWidth ? text('wt',x+w/2,bottom+53,snapshot.width+'px') : null,
      showLabels ? line('height','M'+(right+27)+' '+y+' H'+(right+37)+' M'+(right+27)+' '+bottom+' H'+(right+37)+' M'+(right+32)+' '+y+' V'+bottom) : null,
      showLabels ? h('text',{key:'ht',x:right+44,y:y+height/2,textAnchor:'middle',transform:'rotate(90 '+(right+44)+' '+(y+height/2)+')',className:'vf-docs-measurement-measure-label'},snapshot.height+'px') : null,
    ] : null);
}

const overlayOptions = [['padding','Padding'],['margin','Margin'],['gap','Content gap'],['border','Border / radius'],['dimensions','Dimensions'],['content','Icon / label bounds'],['focus','Focus boundary']];
function MeasurementSummary({ snapshot, model, historical = false }) {
  const p=snapshot?.padding, b=snapshot?.border;
  const rows=[
    ['Border box',snapshot?snapshot.width+' × '+snapshot.height+' CSS px':'—'],
    ['Padding top / bottom',p?p.top+' / '+p.bottom+' px':'—'],
    ['Padding left / right',p?p.left+' / '+p.right+' px':'—'],
    ['Margin top / right / bottom / left',snapshot?Object.values(snapshot.margin).join(' / ')+' px':'—'],
    ['CSS content gap',snapshot?.properties['column-gap']||'—'],
    ['Observed adjacent-child separation',snapshot?.layoutGaps.length?snapshot.layoutGaps.map(rect=>round(rect.distance/snapshot.scale)+' px').join(' / '):'Not measurable'],
    ['Measured icon / label gap',snapshot?.gap?round(snapshot.gap.width/snapshot.scale)+' px':'Not measurable in this configuration'],
    ['Border top / right / bottom / left',b?[b.top,b.right,b.bottom,b.left].join(' / ')+' px':'—'],
    ['Icon bounds',snapshot?dimensions(snapshot.icon,snapshot.scale):'—'],
    ['Label bounds (text range)',snapshot?dimensions(snapshot.label,snapshot.scale):'—'],
    ['Loading indicator (computed CSS)',snapshot?.busySize?snapshot.busySize.width+' × '+snapshot.busySize.height:'Not present'],
  ];
  return h('dl',{className:'vf-docs-measurement-table','aria-label':historical?'Last observed open geometry':'Live geometry measurements'},...rows.filter(([label])=>model.content==='inline'||!['Measured icon / label gap','Icon bounds','Label bounds (text range)','Loading indicator (computed CSS)'].includes(label)).map(([label,value])=>h('div',{key:label},h('dt',null,label),h('dd',null,h(Code,{style:wrapStyle,'data-vf-docs-measurement-metric':label},value)))));
}

function StyleGroup({ group, snapshot, focusRule }) {
  return h(Flow, { gap: 'sm', className: 'vf-docs-measurement-details' },
    h(Text, { as:'h4', variant:'heading-sm' }, group.group === 'Interaction' ? (focusRule ? 'Focus indication' : 'Interaction and focus') : group.group === 'Geometry' ? 'Spacing and geometry' : group.group === 'Typography' ? 'Typography' : group.group === 'Motion' ? 'Computed motion' : 'Surface styling'),
    group.group === 'Interaction' && focusRule ? h('dl', { className:'vf-docs-measurement-table' },
      ...[['Color', focusRule.declarations.outline.match(/var\((--vf-[^)]+)\)/)?.[1] ?? focusRule.declarations.outline], ['Outline', focusRule.declarations.outline.replace(/\s*var\([^)]+\)/,'')], ['Offset', focusRule.declarations['outline-offset']], ['Trigger', ':focus-visible']].map(([label,value]) => h('div',{key:label},h('dt',null,label),h('dd',null,h(Code,{style:wrapStyle},value))))) : null,
    group.group === 'Interaction' && focusRule ? h(Text, {variant:'body-sm',tone:'secondary'}, 'Enable the Focus boundary overlay to illustrate the declared focus rule. Actual keyboard focus and computed values are inspected separately.') : null,
    h(group.group === 'Interaction' && focusRule ? 'details' : 'div', {className:'vf-docs-measurement-disclosure'},
      group.group === 'Interaction' && focusRule ? h('summary',null,'Observed CSS values') : null,
      h('dl', { className:'vf-docs-measurement-table', 'aria-label':'Observed CSS values' },
      ...group.properties.map(entry => h('div', { key:entry.property },
        h('dt',null,h(Text,{as:'span',variant:'body-sm',tone:'secondary'},entry.label)),
        h('dd',null,h(Flow,{direction:'inline',align:'center',wrap:'wrap',justify:'end',gap:'xs'},
          entry.property.endsWith('color') && snapshot?.properties[entry.property] ? h('span',{'aria-hidden':true,className:'vf-docs-measurement-swatch',style:{backgroundColor:snapshot.properties[entry.property]}}) : null,
          h(Code,{'data-vf-docs-measurement-property':entry.property,style:wrapStyle},snapshot?.properties[entry.property] || '—'))))))),
    group.properties.some(entry=>entry.tokens.length) ? h('details', {className:'vf-docs-measurement-disclosure'},
      h('summary',null,group.group+' token references'),
      h('dl',{style:{margin:0,...wrapStyle}},...group.properties.filter(entry=>entry.tokens.length).map(entry=>h('div',{key:entry.property,style:{marginBlockStart:'var(--vf-space-sm)'}},
        h('dt',null,entry.label),h('dd',{style:{marginInlineStart:0}},h('ul',{style:{paddingInlineStart:'1.25rem',marginBlock:0}},...entry.tokens.map(token=>h('li',{key:token},h(Code,{style:wrapStyle},token),snapshot?.tokens[token] ? h(Text,{as:'span',variant:'body-sm',style:wrapStyle},' · '+snapshot.tokens[token]) : null)))))))) : null);
}

export function ComponentMeasurements({ model, title, previewRegion, environment, config, update, ready, direction, adapter, children, previewFirst = false }) {
  const stageRef=useRef(null);
  const selectedPart='root';
  const inspection = useSpecimen(model, previewRegion, stageRef, environment, selectedPart);
  const snapshot = inspection?.selectedPart===selectedPart ? inspection.measured : null;
  const rootSnapshot = inspection?.rootSnapshot;
  const historical = !snapshot && Boolean(inspection?.lastOpen);
  const readoutSnapshot = snapshot ?? inspection?.lastOpen?.snapshot;
  const tokenReferences = historical ? inspection.lastOpen.tokenReferences : inspection?.tokenReferences ?? [];
  const focusRule = selectedPart==='root' ? model.focusRule : null;
  const [active,setActive] = useState('Geometry');
  const [inspect,setInspect] = useState(!previewFirst);
  const inspecting = !previewFirst || inspect;
  const [layers,setLayers]=useState({padding:true,margin:false,gap:true,border:true,dimensions:true,content:Boolean(model.overview?.some(note=>note.kind==='content')),focus:Boolean(model.overview?.some(note=>note.kind==='focus'))});
  const [expanded,setExpanded] = useState(false);
  const [selectedFact,setSelectedFact]=useState(null);
  const [hoveredFact,setHoveredFact]=useState(null);
  const [focusedFact,setFocusedFact]=useState(null);
  const [zoom,setZoom] = useState(adapter.measurementZoom ?? 'fit');
  // Fit inside the real Studio viewport, not the browser window. Never shrink
  // below 1x: extreme text enlargement retains the existing local scroll area.
  // Leave room for annotation callouts when available.
  const canZoom = Boolean(rootSnapshot?.specimen);
  const specimen = rootSnapshot?.specimen;
  const maxZoom = specimen?.width > 0 ? Math.max(1, Math.floor((rootSnapshot.available-96)/specimen.width*100)/100) : 1;
  // Fit targets a useful visual height rather than making a tiny control
  // fill the entire width. Cap magnification and retain a true 1x floor.
  const fitZoom = specimen?.height>0 ? Math.max(1,Math.min(6,Math.round(112/specimen.height*10)/10)) : 1;
  const appliedZoom = inspecting && canZoom ? Math.min(zoom === 'fit' ? fitZoom : Number(zoom), maxZoom) : 1;
  const zoomStyle = specimen ? {
    '--vf-docs-measurement-zoom':appliedZoom,
    '--vf-docs-measurement-reserved-width':Math.ceil(specimen.width*appliedZoom)+'px',
    '--vf-docs-measurement-reserved-height':Math.ceil(specimen.height*appliedZoom)+'px',
  } : {};
  const parts=inspection?.parts ?? [{key:'root',label:model.parts.find(part=>part.id==='root')?.label??'Root',available:true}];
  const overview=Boolean(model.overview?.length);
  const facts=inspection?.overview??[];
  const readoutFacts=historical?inspection.lastOpen.overview:facts;
  const requestedFact=hoveredFact??focusedFact??selectedFact;
  const emphasized=facts.some(f=>f.id===requestedFact&&f.rect&&!f.topLayer&&f.highlight!=='none'&&measurementFactEnabled(f,layers))?requestedFact:null;
  const quickFields = (adapter.measurementControls?.(config) ?? []).map(key=>adapter.fields.find(field=>field.key===key)).filter(field=>field && field.kind==='choice' && (!field.available || field.available(config)));
  const choices = (name,key,values) => h(Flow,{direction:'inline',wrap:'wrap',gap:'xs',role:'group','aria-label':name},
    ...values.map(([value,label])=>h(Button,{key:value,type:'button',size:'sm',variant:config[key]===value?'primary':'ghost','aria-pressed':config[key]===value,'aria-label':'Measurement '+label,disabled:!ready,onClick:()=>update(key,value)},label)));
  const order=['Surface','Geometry','Typography','Interaction','Motion'];
  const groups = [...model.styles].sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group));
  const labels = {Surface:'Surface',Geometry:'Spacing',Typography:'Text',Interaction:'Focus',Motion:'Motion'};
  return h(Flow,{as:'section',gap:'md',className:'vf-docs-measurement',id:'react-'+model.unit.split(':').at(-1)+'-measurement','aria-label':'Live measurements','data-vf-docs-component-measurements':model.unit,'data-vf-docs-measurement-inspecting':inspecting?'':undefined},
    h(Flow,{direction:'inline',wrap:'wrap',align:'start',justify:'space-between',gap:'sm',className:'vf-docs-measurement-heading'},
      h(Flow,{gap:'xs',className:'vf-docs-measurement-heading-copy'},inspecting ? h(Text,{variant:'body-sm',tone:'secondary'},'Live component preview') : null,h(Text,{as:'h3',variant:inspecting?'heading-md':'heading-sm'},inspecting?title+' measurements':'Preview'),inspecting ? h(Text,{variant:'body-sm',tone:'secondary'},'Actual size, spacing and computed styles') : null),
      previewFirst ? h(Button,{type:'button',size:'sm',variant:'secondary','aria-pressed':inspecting,disabled:!ready,onClick:()=>setInspect(old=>!old)},'Inspect measurements') : null,
      inspecting ? h(Button,{type:'button',size:'sm',variant:'ghost','aria-pressed':expanded,disabled:!ready,onClick:()=>setExpanded(old=>!old)},expanded?'Reduce canvas':'Expand canvas') : null),
    h(Flow,{direction:'inline',wrap:'wrap',align:'center',gap:'md',className:'vf-docs-measurement-controls'},
      ...quickFields.map(field=>choices('Measurement '+field.label,field.key,field.options.map(option=>[option.value,option.label.length<=3?option.label.toUpperCase():option.label[0].toUpperCase()+option.label.slice(1)]))),
      ...(adapter.measurementToggles?.(config) ?? []).map(toggle=>h(Button,{key:toggle.key,type:'button',size:'sm',variant:'ghost','aria-pressed':config[toggle.key]===toggle.on,'aria-label':toggle.accessibleLabel,disabled:!ready,onClick:()=>update(toggle.key,config[toggle.key]===toggle.on?toggle.off:toggle.on)},toggle.label))),
    h(Flow,{direction:'inline',wrap:'wrap',align:'center',justify:'space-between',gap:'sm',className:'vf-docs-measurement-magnification-controls'},
      canZoom ? h(Flow,{direction:'inline',wrap:'wrap',align:'center',gap:'xs',role:'group','aria-label':'Specimen magnification'},
        ...['1','1.5','2','3','4','fit'].map(value=>h(Button,{key:value,type:'button',size:'sm',variant:zoom===value?'primary':'ghost','aria-pressed':zoom===value,'aria-label':value==='fit'?'Magnification fit':'Magnification '+value+'×',disabled:!ready||!canZoom,onClick:()=>setZoom(value)},value==='fit'?'Fit':value+'×'))) : null,
      h(Text,{variant:'body-sm',tone:'secondary','data-vf-docs-measurement-magnification':String(appliedZoom)},'Displayed at '+appliedZoom+'×'+(!canZoom?' · native layout':zoom==='fit'?' · automatic fit':appliedZoom<Number(zoom)?' · fitted to canvas':''))),
    h('div',{className:'vf-docs-measurement-frame'},
      h('div',{className:'vf-docs-measurement-canvas',ref:stageRef,style:{'--vf-docs-measurement-canvas-bg':inspection?.canvasBackground||rootSnapshot?.canvasBackground||undefined,'--vf-docs-measurement-canvas-fg':inspection?.canvasForeground||rootSnapshot?.canvasForeground||undefined,'--vf-docs-measurement-surface-room':(inspecting?(inspection?.surfaceRoom??0):0)+'px',...zoomStyle},'data-vf-docs-measurement-expanded':inspecting&&expanded?'':undefined,'data-vf-docs-measurement-native':canZoom?undefined:'','data-vf-docs-measurement-overview':inspecting&&overview?'':undefined},
        children,inspecting?h(MeasurementOverlay,{snapshot,layers,focusRule,parts,selectedPart,contained:overview||selectedPart!=='root'||model.parts.some(part=>part.target?.scope==='preview' && part.target.surface!=='top-layer'),overview}):null,
        inspecting&&overview?h(OverviewOverlay,{snapshot,facts,layers,parts,emphasized}):null),
      h(Flow,{gap:'xs',className:'vf-docs-measurement-readout'},
        h(Flow,{direction:'inline',wrap:'wrap',align:'center',justify:'space-between',gap:'xs'},
          h(Text,{as:'span',variant:'heading-sm','data-vf-docs-measurement-part-name':''},title),
          h(Text,{as:'span',variant:'heading-sm','data-vf-docs-measurement-size':''},readoutSnapshot?(historical?'Last open: ':'')+readoutSnapshot.width+' × '+readoutSnapshot.height+' CSS px':inspection?'Specimen not visible':'Live size available after hydration.')),
        h(Text,{variant:'body-sm','data-vf-docs-measurement-state':''},historical?'Closed · last observed open surface (not live)':snapshot?'Observed: '+(snapshot.states.join(', ')||'resting'):inspection?(model.capture==='modal'?'Open the modal, then close it to review its last observed geometry.':'No visible measurement target in this configuration.'):'Waiting for live measurement.'),
        readoutSnapshot?h(Flow,{direction:'inline',wrap:'wrap',gap:'sm',className:'vf-docs-measurement-metric-strip'},
          ...[['Padding',readoutSnapshot.padding.top+' / '+readoutSnapshot.padding.right+' / '+readoutSnapshot.padding.bottom+' / '+readoutSnapshot.padding.left+' px'],['Margin',readoutSnapshot.margin.top+' / '+readoutSnapshot.margin.right+' / '+readoutSnapshot.margin.bottom+' / '+readoutSnapshot.margin.left+' px'],['Radius',readoutSnapshot.properties['border-top-left-radius']||'—'],['Border',readoutSnapshot.properties['border-top-width']||'—'],['Gap',readoutSnapshot.properties['column-gap']||'—']].map(([label,value])=>h('div',{key:label},h(Text,{variant:'body-sm',tone:'secondary'},label),h(Code,null,value)))):null)),

    overview&&readoutFacts.length?h(Flow,{gap:'xs'},!historical?h(Text,{variant:'body-sm',tone:'secondary'},'Select a numbered measurement to emphasize its geometry. When space is limited, the readout retains all measurements even if a leader cannot be drawn.'):null,h(OverviewReadout,{facts:readoutFacts,historical,layers,selected:selectedFact,setSelected:setSelectedFact,setHovered:setHoveredFact,setFocused:setFocusedFact})):null,
    tokenReferences.length?h('details',{className:'vf-docs-measurement-disclosure'},h('summary',null,'Source-backed token references'),h(Text,{variant:'body-sm',tone:'secondary'},'References found in the owner stylesheet. Values are resolved on the measured target; they are not asserted to be the winning declarations.'),...tokenReferences.map(part=>h(Flow,{key:part.label,gap:'xs'},h(Text,{as:'strong'},part.label),h('dl',{className:'vf-docs-measurement-table'},...part.tokens.map(token=>h('div',{key:token.name},h('dt',null,h(Code,{style:wrapStyle},token.name)),h('dd',null,h(Code,{style:wrapStyle},token.value||'Unavailable')))))))):null,
    h(Flow,{direction:'inline',wrap:'wrap',gap:'sm',role:'group','aria-label':'Measurement overlays'},
      ...overlayOptions.filter(([key])=>model.content==='inline'||model.overview?.some(note=>note.kind==='content')||key!=='content').map(([key,label])=>h('label',{key,className:'vf-docs-measurement-layer-toggle','data-vf-docs-measurement-toggle':key},
        h(Checkbox,{checked:layers[key],disabled:!ready,onChange:event=>{ const checked=event.currentTarget.checked; setLayers(old=>({...old,[key]:checked})); }}),
        h('span',null,key==='content'&&model.content!=='inline'?'Content bounds':label)))),
    h(Text,{variant:'body-sm',tone:'secondary'},'Live values in original CSS pixels. Padding and margin are top / right / bottom / left. Native popups retain their own positioning.'),
    h(TabsRoot,{value:active,onValueChange:setActive,dir:direction,className:'vf-docs-measurement-tabs'},
      h(TabsList,{'aria-label':'Measurement styling sections',className:'vf-docs-measurement-tablist'},...groups.map(group=>h(TabsTab,{key:group.group,value:group.group,disabled:!ready},labels[group.group] ?? group.group))),
      ...groups.map(group=>h(TabsPanel,{key:group.group,value:group.group},group.group==='Geometry'?h(Flow,{gap:'md'},h(MeasurementSummary,{snapshot:readoutSnapshot,model,historical}),h('details',{className:'vf-docs-measurement-disclosure'},h('summary',null,'All spacing CSS values'),h(StyleGroup,{group,snapshot:readoutSnapshot,focusRule}))):h(StyleGroup,{group,snapshot:readoutSnapshot,focusRule})))),
    h(Text,{variant:'body-sm',tone:'secondary'},'Magnification and measurement layers are documentation-only; component size props, tokens and generated usage remain unchanged. Token references are candidates.'));
}
