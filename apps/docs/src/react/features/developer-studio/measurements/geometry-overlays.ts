// SVG annotation algorithms retained verbatim; never paint a replacement specimen.
import { createElement as h, useId } from 'react';
import type { Box, Size, Shape, Fact, Snapshot, PartBox, Sides, Layers, FocusRule, Layer } from './types.ts';
import { measurementFactEnabled } from './inspection.ts';

export interface OverlayProps {
  snapshot: Snapshot | null; layers: Layers; focusRule: FocusRule | null | undefined;
  parts: readonly PartBox[]; selectedPart: string; contained: boolean; overview: boolean;
}
export interface OverviewProps { snapshot: Snapshot | null; facts: readonly Fact[]; layers: Layers; parts: readonly PartBox[]; emphasized: string | null }
type VisibleFact = Fact & { rect: Box; index: number };
interface RoutedCallout { fact: VisibleFact; x: number; y: number; start: Pick<Box,'x'|'y'>; end: Pick<Box,'x'|'y'>; compact: boolean }
const scaledSides = (s: Sides, scale: number): Sides => ({top:s.top*scale,right:s.right*scale,bottom:s.bottom*scale,left:s.left*scale});
const sides = ['top','right','bottom','left'] as const;
import { routeMeasurementCallouts } from '../../../../../measurement-callout-routing.mjs';
const round = (value: number) => Math.round(value * 10) / 10;
const px = (value: string | undefined) => Number.parseFloat(value ?? '') || 0;
const dimensions = (box: Size | null, scale = 1) => box ? round(box.width/scale) + ' × ' + round(box.height/scale) + ' CSS px' : 'Not present';
function overlaps(a: Box,b: Box) { return a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y; }
function contains(a: Box,b: Box) { return a.x<=b.x+.2 && a.y<=b.y+.2 && a.x+a.width>=b.x+b.width-.2 && a.y+a.height>=b.y+b.height-.2; }

// A bounded annotation lane above or below a part is used only if it
// does not intersect another visible non-ancestor part or the canvas edge.
function partAnnotation(snapshot: Snapshot | null,parts: readonly PartBox[],selectedPart: string) {
  if(!snapshot) return null;
  const r=snapshot.root, stage=snapshot.stage;
  const obstacles=[...parts.flatMap(part=>part.key!==selectedPart&&part.box&&!part.topLayer&&!contains(part.box,r)&&!contains(r,part.box)?[part.box]:[]),...(snapshot.neighbors??[])];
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
function roundedOutline(r: Box,properties: Shape | null | undefined,scale: number) {
  const {x,y,width:w,height:h}=r;
  const radius=(value: string | undefined,basis: number)=>value?.endsWith('%')?px(value)*basis/100:px(value)*scale;
  type Pair = [number, number];
  const corner=(side: string): Pair => {
    const [a,b=a]=(properties?.['border-'+side+'-radius']??'0px').split(/\s+/);
    return [Math.max(0,radius(a,w)),Math.max(0,radius(b,h))];
  };
  const a=corner('top-left'),b=corner('top-right'),c=corner('bottom-right'),d=corner('bottom-left');
  const ratios: Pair[] = [[w,a[0]+b[0]],[w,d[0]+c[0]],[h,a[1]+d[1]],[h,b[1]+c[1]]];
  const factor=Math.min(1,...ratios.filter(([,sum])=>sum>0).map(([size,sum])=>size/sum));
  const fit=([a,b]: Pair): Pair=>[a*factor,b*factor];
  const tl=fit(a),tr=fit(b),br=fit(c),bl=fit(d);
  const arc=(pair: Pair,ex: number,ey: number)=>pair[0]&&pair[1]?' A'+pair[0]+' '+pair[1]+' 0 0 1 '+ex+' '+ey:' L'+ex+' '+ey;
  return 'M'+(x+tl[0])+' '+y+' H'+(x+w-tr[0])+arc(tr,x+w,y+tr[1])+' V'+(y+h-br[1])+arc(br,x+w-br[0],y+h)+' H'+(x+bl[0])+arc(bl,x,y+h-bl[1])+' V'+(y+tl[1])+arc(tl,x+tl[0],y)+' Z';
}


// Route only observed geometry. Keep complete values in the numbered readout.
export function OverviewOverlay({ snapshot, facts, layers, parts, emphasized }: OverviewProps) {
  const clipId=useId();
  if(!snapshot||!facts?.length)return null;
  const {width,height}=snapshot.stage;
  const visible=facts.map((fact,index)=>({...fact,index:index+1})).filter((fact): fact is VisibleFact =>Boolean(fact.rect&&fact.rect.x>=0&&fact.rect.y>=0&&fact.rect.x+fact.rect.width<=width+1&&fact.rect.y+fact.rect.height<=height+1));
  const isEnabled=(fact: VisibleFact)=>measurementFactEnabled(fact,layers);
  const outlines=visible.filter(fact=>!fact.topLayer&&isEnabled(fact)).map(fact=>{
    const r=fact.rect, common={key:'shape:'+fact.id,'data-vf-docs-measurement-overview-shape':fact.id,className:'vf-docs-measurement-overview-shape','data-kind':fact.highlight,'data-active':emphasized?String(emphasized===fact.id):undefined};
    if(fact.highlight==='none')return null;
    if(fact.highlight==='padding'){
      if(fact.part==='root')return null; // already painted by MeasurementOverlay
      const o=fact.outer,b=fact.border,s=fact.scale,q=fact.content;
      if (!o || !b || s === undefined || !q) return null;
      const inner={x:o.x+b[3]*s,y:o.y+b[0]*s,width:Math.max(0,o.width-(b[1]+b[3])*s),height:Math.max(0,o.height-(b[0]+b[2])*s)};
      const d='M'+inner.x+' '+inner.y+' h'+inner.width+' v'+inner.height+' h'+(-inner.width)+' Z M'+q.x+' '+q.y+' h'+q.width+' v'+q.height+' h'+(-q.width)+' Z';
      const id=clipId+'-'+fact.id;
      return h('g',{key:'shape:'+fact.id},h('defs',null,h('clipPath',{id},h('path',{d:roundedOutline(o,fact.shape,s)}))),h('path',{...common,d,fillRule:'evenodd',clipPath:'url(#'+id+')'}));
    }
    if(fact.highlight==='travel'){
      return h('g',common,h('path',{d:'M'+r.x+' '+(r.y-4)+' v8 M'+(r.x+r.width)+' '+(r.y-4)+' v8 M'+r.x+' '+r.y+' h'+r.width}));
    }
    if(fact.highlight==='focus'){
      const d=fact.offset ?? 0;
      return h('path',{...common,d:roundedOutline({x:r.x-d,y:r.y-d,width:r.width+2*d,height:r.height+2*d},fact.shape,fact.scale ?? 1)});
    }
    if(fact.highlight==='gap')return h('g',common,...(fact.gaps ?? []).map((g,index)=>h('rect',{key:index,x:g.x,y:g.y,width:g.width,height:g.height})));
    return fact.shape?h('path',{...common,d:roundedOutline(r,fact.shape,fact.scale ?? 1)}):h('rect',{...common,x:r.x,y:r.y,width:r.width,height:r.height});
  });
  const routes: RoutedCallout[]=routeMeasurementCallouts({width,height,facts:visible.filter(isEnabled),
    obstacles:[...snapshot.neighbors,...parts.flatMap(part=>part.box?[part.box]:[])]});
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

export function MeasurementOverlay({ snapshot, layers, focusRule, contained, parts, selectedPart, overview }: OverlayProps) {
  const clipId=useId();
  if (!snapshot || snapshot.topLayer || !snapshot.stage.width || !snapshot.stage.height) return null;
  const { root:r, icon, labels, gap, stage, properties:v, scale } = snapshot;
  const p = scaledSides(snapshot.padding, scale);
  const b = scaledSides(snapshot.border, scale);
  const x=r.x,y=r.y,w=r.width,height=r.height,right=x+w,bottom=y+height;
  const inner={x:x+b.left,y:y+b.top,width:Math.max(0,w-b.left-b.right),height:Math.max(0,height-b.top-b.bottom)};
  const box=(key: string,rect: Box,layer: Layer,value: number | string)=>h('rect',{key,x:rect.x,y:rect.y,width:Math.max(0,rect.width),height:Math.max(0,rect.height),
    'data-vf-docs-measurement-layer':layer,'data-vf-docs-measurement-measure':key,'data-vf-docs-measurement-value':value,clipPath:['padding','border'].includes(layer)?'url(#'+clipId+')':undefined});
  const text=(key: string,tx: number,ty: number,value: string,anchor='middle')=>h('text',{key,x:tx,y:ty,textAnchor:anchor,className:'vf-docs-measurement-measure-label'},value);
  const line=(key: string,d: string)=>h('path',{key,d,className:'vf-docs-measurement-measure-line'});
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
    layers.margin ? sides.map(side=>{ const value=snapshot.margin[side]; const size=value*scale; if(size<=0)return null; const rect=side==='top'?{x,y:y-size,width:w,height:size}:side==='bottom'?{x,y:bottom,width:w,height:size}:side==='left'?{x:x-size,y,width:size,height}: {x:right,y,width:size,height}; return box('margin-'+side,rect,'margin',value); }) : null,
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

