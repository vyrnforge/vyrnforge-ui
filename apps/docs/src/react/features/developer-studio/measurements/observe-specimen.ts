// Existing DOM observation and geometry engine, independent of the panels.
// No UI rendering or document globals at module evaluation time.
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { Box, Size, Sides, Snapshot, MeasurementModel, Inspection, Fact, Insets, OverviewNote } from './types.ts';

type Origin = Pick<Box, 'x' | 'y'>;
interface ResolvedPart { key: string; label: string; node: Element | null }
function insets(css: CSSStyleDeclaration, prefix: 'padding' | 'border' | 'margin'): Insets {
  const get = (side: 'Top' | 'Right' | 'Bottom' | 'Left') => px(css.getPropertyValue(prefix + '-' + side.toLowerCase() + (prefix === 'border' ? '-width' : '')));
  return [get('Top'), get('Right'), get('Bottom'), get('Left')];
}
function sides([top, right, bottom, left]: Insets): Sides { return { top, right, bottom, left }; }
const round = (value: number) => Math.round(value * 10) / 10;

const px = (value: string | undefined) => Number.parseFloat(value ?? '') || 0;
const dimensions = (box: Size | null, scale = 1) => box ? round(box.width/scale) + ' × ' + round(box.height/scale) + ' CSS px' : 'Not present';
function relativeBox(rect: DOMRectReadOnly, origin: Origin): Box {
  return { x: round(rect.left-origin.x), y: round(rect.top-origin.y), width: round(rect.width), height: round(rect.height) };
}

// Text ranges are measured without inserting public slots or altering children.
function labelBoxes(target: Element, origin: Origin): Box[] {
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const boxes: Box[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent?.trim() || node.parentElement?.closest('svg,[aria-hidden="true"]')) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width && rect.height) boxes.push(relativeBox(rect,origin));
    }
  }
  return boxes;
}

function unionBoxes(boxes: readonly Box[]): Box | null {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map(box=>box.x)), y = Math.min(...boxes.map(box=>box.y));
  const right = Math.max(...boxes.map(box=>box.x+box.width)), bottom = Math.max(...boxes.map(box=>box.y+box.height));
  return { x, y, width:round(right-x), height:round(bottom-y) };
}

function layoutSeparations(target: Element,computed: CSSStyleDeclaration,origin: Origin): (Box & { distance: number })[] {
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
    if (!a || !b) continue;
    const [first,second]=horizontal?(a.x<=b.x?[a,b]:[b,a]):(a.y<=b.y?[a,b]:[b,a]);
    const crossStart=horizontal?Math.max(a.y,b.y):Math.max(a.x,b.x);
    const crossEnd=horizontal?Math.min(a.y+a.height,b.y+b.height):Math.min(a.x+a.width,b.x+b.width);
    const distance=horizontal?second.x-first.x-first.width:second.y-first.y-first.height;
    // Wrapped or overlapping children do not define a measurable same-line separation.
    if(distance>0 && crossEnd>crossStart)result.push(horizontal?{x:first.x+first.width,y:crossStart,width:distance,height:crossEnd-crossStart,distance}:{x:crossStart,y:first.y+first.height,width:crossEnd-crossStart,height:distance,distance});
  }
  return result;
}

function readSnapshot(target: Element, model: MeasurementModel, stage: HTMLElement, owner: Element): Snapshot {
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
  const available = viewport ? Math.max(0, viewport.clientWidth-px(viewportStyle?.paddingLeft)-px(viewportStyle?.paddingRight)) : stage.clientWidth;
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
  const padding = sides(insets(computed, 'padding'));
  const border = sides(insets(computed, 'border'));
  const stateTarget = model.stateSelector ? owner.querySelector(model.stateSelector) ?? owner : target;
  const busy = stateTarget.hasAttribute('data-vf-loading') || stateTarget.getAttribute('aria-busy') === 'true';
  const pseudo = busy && model.loadingPseudo ? window.getComputedStyle(stateTarget,model.loadingPseudo) : null;
  const margin = sides(insets(computed, 'margin'));
  const topLayer = Boolean(target.closest(':popover-open, dialog:modal'));
  const preview=owner.closest('.vf-docs-component-playground-preview');
  const neighbors=[...(preview?.querySelectorAll('label,[role="status"]')??[])].filter(node=>!node.contains(target)&&!target.contains(node)&&node.textContent?.trim()&&node.getClientRects().length).map(node=>relativeBox(node.getBoundingClientRect(),origin));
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
      busy && 'loading'].filter((state): state is string => typeof state === 'string'),
    focusColor: computed.getPropertyValue('--vf-color-focus-ring').trim(),
    canvasBackground: computed.getPropertyValue('--vf-color-surface').trim(),
    canvasForeground: computed.getPropertyValue('--vf-color-text').trim(),
    busySize: pseudo ? { width:pseudo.width,height:pseudo.height } : null,
  };
}

function resolveParts(model: MeasurementModel, region: Element, owner: Element): ResolvedPart[] {
  const result: ResolvedPart[] = [{key:'root',label:model.parts.find(part=>part.id==='root')?.label ?? 'Root',node:owner}];
  for (const part of model.parts) {
    if (!part.target) continue;
    const { target } = part;
    const scope = target.scope === 'preview' ? region : owner;
    const nodes = [...scope.querySelectorAll(target.selector)].filter(node=>node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    const matches = target.repeat ? nodes : nodes.slice(0,1);
    // Keep unavailable parts selectable so the user can open a popup or
    // reveal a conditional part without transferring focus to a closed popup.
    if (!matches.length) result.push({key:part.id+':0',label:part.label+' (not visible)',node:null});
    else matches.forEach((node,index)=>result.push({key:part.id+':'+index,label:part.label+(target.repeat?' '+(index+1):''),node}));
  }
  return result;
}

// The overview resolves semantic references to the existing live DOM. It is
// not a second specimen, synthetic focus state or public component contract.
function overviewFacts(model: MeasurementModel,parts: readonly ResolvedPart[],origin: Origin): Fact[] {
  const resolve=(id: string | undefined,match?: OverviewNote['match'])=>id ? parts.find(part=>(part.key===id||part.key.startsWith(id+':'))&&part.node&&(!match||(match==='checked'?part.node.matches(':checked'):part.node.getAttribute('aria-selected')==='true')))?.node : null;
  const facts: Fact[]=[];
  const measure=(node: Element)=>{
    const css=getComputedStyle(node), rect=relativeBox(node.getBoundingClientRect(),origin);
    const wrapper=node.closest('[data-vf-docs-measurement-magnifier]');
    const transform=wrapper?getComputedStyle(wrapper).transform:'none';
    const scale=transform==='none'?1:new DOMMatrixReadOnly(transform).a;
    const padding=insets(css,'padding');
    const border=insets(css,'border');
    const content={x:rect.x+(padding[3]+border[3])*scale,y:rect.y+(padding[0]+border[0])*scale,width:Math.max(0,rect.width-(padding[1]+padding[3]+border[1]+border[3])*scale),height:Math.max(0,rect.height-(padding[0]+padding[2]+border[0]+border[2])*scale)};
    const radii=Object.fromEntries(['top-left','top-right','bottom-right','bottom-left'].map(side=>['border-'+side+'-radius',css.getPropertyValue('border-'+side+'-radius')]));
    return {css,rect,scale,padding,border,content,radii,topLayer:Boolean(node.closest(':popover-open, dialog:modal'))};
  };
  for(const note of model.overview??[]) {
    const node=resolve(note.part,note.match);
    if(!node){facts.push({...note,value:note.match==='checked'?'No checked option':note.match==='selected'?'No selected item':'Not visible',rect:null});continue;}
    const m=measure(node);
    let rect: Box | null=m.rect, value=dimensions(rect,m.scale).replace(' CSS px',' px'), highlight='outline', shape: Fact['shape']=m.radii;
    let extras: Partial<Fact>={};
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
      const length=(v: string)=>/^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(v);
      rect=null;shape=null;highlight='none';
      value=css.display==='none'||['none','normal'].includes(css.content)?'Not rendered':
        length(css.width)&&length(css.height)?`${css.width} × ${css.height} (CSS)`:'Computed size unavailable';
    }else if(note.kind==='indicator'){
      const css=getComputedStyle(node,'::after');
      const length=(v: string)=>/^-?\d+(\.\d+)?px$/.test(v)?parseFloat(v)*m.scale:null;
      // Only the bounded absolute pseudo layout is resolved. Omit unknown
      // auto/percentage/transform geometry rather than inventing a DOM box.
      const width=length(css.width),height=length(css.height),left=length(css.left),right=length(css.right),top=length(css.top),bottom=length(css.bottom);
      if(css.display==='none'||['none','normal'].includes(css.content)){
        rect=null;value='Not rendered';
      }else if(css.position==='absolute'&&css.transform==='none'&&width!==null&&height!==null&&(left!==null||right!==null)&&(top!==null||bottom!==null)){
        const [bt,br,bb,bl]=m.border.map(value=>value*m.scale) as Insets;
        const containing={x:m.rect.x+bl,y:m.rect.y+bt,width:m.rect.width-br-bl,height:m.rect.height-bt-bb};
        rect={x:containing.x+(left??(containing.width-(right ?? 0)-width)),y:containing.y+(top??(containing.height-(bottom ?? 0)-height)),width,height};
        value=dimensions(rect,m.scale).replace(' CSS px',' px');
      }else{rect=null;value='CSS pseudo-element';}
      highlight='indicator';shape=null;
    }
    facts.push({...note,rect,value,highlight,shape,scale:m.scale,topLayer:m.topLayer,...extras});
  }
  return facts;
}

export function useSpecimen(model: MeasurementModel, previewRegion: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLElement | null>, environment: string, selectedPart: string): Inspection | null {
  const [snapshot, setSnapshot] = useState<Inspection | null>(null);
  useEffect(() => {
    const regionNode = previewRegion.current;
    const stageNode = stageRef.current;
    if (!regionNode || !stageNode) return;
    const region: HTMLElement = regionNode;
    const stage: HTMLElement = stageNode;
    let frame = 0;
    let disposed = false;
    const resize = new ResizeObserver(schedule);
    let targets = new Set<Element>();
    let lastOpen: Inspection['lastOpen'] = null;
    function measure() {
      frame = 0;
      if (disposed) return;
      // A closed/hidden real surface must not be reported as a zero-size specimen.
      const specimenScope = region.querySelector('[data-vf-docs-specimen-content]') ?? region;
      const owner = [...specimenScope.querySelectorAll(model.rootSelector)].find(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
      const parts = owner ? resolveParts(model,specimenScope,owner) : [];
      const selected = parts.find(part=>part.key===selectedPart);
      const next = new Set([owner, selected?.node, owner?.closest('[data-vf-docs-measurement-magnifier]'),...parts.map(part=>part.node)].filter((node): node is Element => node != null));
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
      const surfaceRoom=Math.min(320,Math.max(0,...partBoxes.flatMap(part=>part.topLayer&&!part.modal&&part.box?[Math.ceil(part.box.y+part.box.height-previewBottom+16)]:[])));
      const overview=rootSnapshot?overviewFacts(model,parts,origin):[];
      const tokenReferences=model.parts.filter(part=>part.tokens?.length).map(part=>{
        const target=parts.find(p=>(p.key===part.id||p.key.startsWith(part.id+':'))&&p.node)?.node;
        const css=target?getComputedStyle(target):null;
        return {label:part.label,tokens:(part.tokens ?? []).map(name=>({name,value:css?.getPropertyValue(name).trim()??''}))};
      });
      if(model.capture==='modal'&&owner?.matches('dialog:modal')&&rootSnapshot)lastOpen={snapshot:rootSnapshot,overview,tokenReferences};
      const canvas=region.querySelector('.vf-docs-playground-canvas');
      const canvasCss=canvas?getComputedStyle(canvas):null;
      const result: Inspection = {rootSnapshot,measured,selectedPart,parts:partBoxes,surfaceRoom,overview,tokenReferences,lastOpen:rootSnapshot?null:lastOpen,canvasBackground:canvasCss?.getPropertyValue('--vf-color-surface').trim(),canvasForeground:canvasCss?.getPropertyValue('--vf-color-text').trim()};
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

