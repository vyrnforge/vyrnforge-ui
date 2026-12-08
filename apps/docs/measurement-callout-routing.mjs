// Documentation-only geometry routing. Inputs and outputs use displayed canvas
// coordinates; measured CSS-pixel values remain owned by the live inspector.
const clearance = 6;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const point = (x, y) => ({ x, y });
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
function pointDistance(p,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y, length=dx*dx+dy*dy;
  const t=length?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/length,0,1):0;
  return distance(p,point(a.x+t*dx,a.y+t*dy));
}
function cross(a,b,c) { return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x); }
export function leadersConflict(a,b,minimum=clearance) {
  const [p,q]=a,[r,s]=b;
  const crosses=cross(p,q,r)*cross(p,q,s)<0&&cross(r,s,p)*cross(r,s,q)<0;
  return crosses||Math.min(pointDistance(p,r,s),pointDistance(q,r,s),pointDistance(r,p,q),pointDistance(s,p,q))<minimum;
}
function overlaps(a,b,margin=0) {
  return a.x<b.x+b.width+margin&&a.x+a.width+margin>b.x&&a.y<b.y+b.height+margin&&a.y+a.height+margin>b.y;
}
function inside(p,r) { return p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height; }
function hits(rect,segment) {
  const r={x:rect.x-2,y:rect.y-2,width:rect.width+4,height:rect.height+4};
  if(segment.some(p=>inside(p,r)))return true;
  const a=point(r.x,r.y),b=point(r.x+r.width,r.y),c=point(r.x+r.width,r.y+r.height),d=point(r.x,r.y+r.height);
  return [[a,b],[b,c],[c,d],[d,a]].some(edge=>leadersConflict(edge,segment,.1));
}
function inCanvas(r,width,height) {
  return r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=height;
}
function anchorRect(fact) {
  const r=fact.rect;
  if(fact.highlight==='focus'){
    const d=fact.offset??0;
    return {x:r.x-d,y:r.y-d,width:r.width+2*d,height:r.height+2*d};
  }
  if(fact.highlight==='padding'){
    const [t,rp,b,l]=fact.padding.map(n=>n*fact.scale);
    const [bt,br,bb,bl]=fact.border.map(n=>n*fact.scale);
    const x=r.x+bl,y=r.y+bt,w=r.width-bl-br,h=r.height-bt-bb;
    // Keep endpoints on a real, nonzero padding strip, never on a zero inset.
    return {x,y,width:w,height:h,strips:[
      t>0&&{x,y,width:w,height:t},
      rp>0&&{x:x+w-rp,y,width:rp,height:h},
      b>0&&{x,y:y+h-b,width:w,height:b},
      l>0&&{x,y,width:l,height:h},
    ].filter(Boolean)};
  }
  return r;
}
function anchors(fact,side,toward) {
  const r=anchorRect(fact);
  const vertical=side==='above'||side==='below';
  const variants=r.strips??[r];
  const candidates=variants.flatMap(box=>[.5,.25,.75,.1,.9].map(f=>{
    // Padding endpoints describe the actual inset band, not the outer track.
    if(r.strips)return vertical?point(box.x+box.width*f,box.y+box.height/2):point(box.x+box.width/2,box.y+box.height*f);
    return vertical?point(box.x+box.width*f,side==='above'?box.y:box.y+box.height):point(side==='left'?box.x:box.x+box.width,box.y+box.height*f);
  }));
  return candidates.sort((a,b)=>distance(a,toward)-distance(b,toward));
}
const labelBox=(x,y,w,h)=>({x:x-w/2,y:y-h/2,width:w,height:h});
function candidate(fact,side,x,y,slot,compact=false) {
  const title=fact.index+'. '+fact.label;
  // Conservative width estimate; don't compress glyph spacing to fit.
  const width=compact?24:Math.max(title.length*7,fact.value.length*6.5)+12;
  const height=compact?24:34;
  if(width>slot-8)return null;
  const box=labelBox(x,y,width,height);
  const start=side==='above'?point(x,box.y+box.height):side==='below'?point(x,box.y):side==='left'?point(box.x+box.width,y):point(box.x,y);
  return {fact,side,x,y,box,start,compact};
}
/** Select readable, non-crossing external labels. If full labels don't fit,
 * use numbered markers; if even these can't route safely, retain only the
 * complete numbered readout. No guessed geometry or hidden focus outline.
 * @param {{width: number, height: number, facts: object[], obstacles?: {x:number,y:number,width:number,height:number}[]}} input
 */
export function routeMeasurementCallouts({width,height,facts,obstacles=[]}) {
  if(!width||!height)return [];
  const eligible=facts.filter(f=>f.rect&&!f.topLayer&&f.highlight!=='none'&&inCanvas(anchorRect(f),width+1,height+1));
  const routed=[];
  const occupied=obstacles.filter(r=>r.width>0&&r.height>0);
  function place(c) {
    if(!c||!inCanvas(c.box,width,height)||occupied.some(r=>overlaps(c.box,r,3))||eligible.some(f=>overlaps(c.box,anchorRect(f),3)))return false;
    if(routed.some(o=>overlaps(c.box,o.box,4)||hits(c.box,o.segment)))return false;
    const target=anchorRect(c.fact);
    const other=eligible.filter(f=>f!==c.fact).map(anchorRect).filter(r=>!overlaps(target,r));
    // Ancestor / nested geometry is allowed, but avoid unrelated parts and
    // actual neighboring preview content, as well as other labels/leaders.
    const blockers=[...other,...occupied.filter(r=>!overlaps(target,r))];
    for(const end of anchors(c.fact,c.side,c.start)){
      if(!inside(end,{x:0,y:0,width,height}))continue;
      if(c.side==='above'?end.y<c.start.y+10:c.side==='below'?end.y>c.start.y-10:c.side==='left'?end.x<c.start.x+10:end.x>c.start.x-10)continue;
      const segment=[c.start,end];
      if(blockers.some(r=>hits(r,segment))||routed.some(o=>leadersConflict(o.segment,segment)||hits(o.box,segment)))continue;
      routed.push({...c,end,segment});return true;
    }
    return false;
  }
  // Both lanes share an identical start line: the diagonal fan has no
  // stacked horizontal rails. Physical x sorting also works in RTL.
  for(const side of ['above','below']){
    const list=eligible.filter(f=>f.lane===side).sort((a,b)=>(a.rect.x+a.rect.width/2)-(b.rect.x+b.rect.width/2)||a.index-b.index);
    const slot=width/Math.max(1,list.length);
    for(const [i,fact] of list.entries()){
      if(width<448)continue;
      const x=slot*(i+.5),y=side==='above'?20:height-20;
      if(!place(candidate(fact,side,x,y,slot)))place(candidate(fact,side,x,y,slot,true));
    }
  }
  // Try compact markers in unused external space, including sides. Never
  // move the specimen or cover an interactive target to make room.
  for(const fact of eligible.filter(f=>!routed.some(r=>r.fact===f))){
    const r=anchorRect(fact),cx=r.x+r.width/2,cy=r.y+r.height/2;
    const preferred=fact.lane==='below'?['below','above','left','right']:['above','below','left','right'];
    for(const side of preferred){
      const vertical=side==='above'||side==='below';
      const offsets=[0,-32,32,-64,64];
      if(offsets.some(offset=>{
        const x=vertical?clamp(cx+offset,16,width-16):side==='left'?16:width-16;
        const y=vertical?(side==='above'?16:height-16):clamp(cy+offset,16,height-16);
        return place(candidate(fact,side,x,y,32,true));
      }))break;
    }
  }
  return routed;
}
