import { describe, expect, it } from 'vitest';
import { leadersConflict, routeMeasurementCallouts } from './measurement-callout-routing.mjs';

const box=(x,y,width,height)=>({x,y,width,height});
const fact=(id,index,rect,lane='above',more={})=>({id,index,rect,lane,label:id,value:'44 × 24 px',highlight:'outline',...more});
const track=box(174,150,116,64);
const switchFacts=[
  fact('Track / surface',1,track),
  fact('Thumb',2,box(181,157,46,46)),
  fact('Visible label',3,box(302,150,220,64)),
  fact('Track inset',4,track,'below',{highlight:'padding',padding:[2,2,2,2],border:[1,1,1,1],scale:2.6,value:'2 / 2 / 2 / 2 px'}),
  fact('Thumb travel range',5,box(204,182,52,0),'below',{highlight:'travel',value:'20 px'}),
  fact('Focus boundary',6,track,'below',{highlight:'none',value:'On keyboard focus'}),
];
function clear(routes) {
  for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)expect(leadersConflict(routes[i].segment,routes[j].segment)).toBe(false);
}
describe('measurement callout routing',()=>{
  it('detects crossing, collinear, and close parallel segments',()=>{
    const a=[{x:0,y:0},{x:20,y:20}];
    expect(leadersConflict(a,[{x:0,y:20},{x:20,y:0}])).toBe(true);
    expect(leadersConflict(a,[{x:5,y:5},{x:15,y:15}])).toBe(true);
    expect(leadersConflict(a,[{x:0,y:2},{x:20,y:22}])).toBe(true);
    expect(leadersConflict(a,[{x:50,y:0},{x:50,y:20}])).toBe(false);
  });
  it('routes shared switch geometry without coincident leaders and omits unobserved focus',()=>{
    const routes=routeMeasurementCallouts({width:730,height:344,facts:switchFacts});
    expect(routes.map(r=>r.fact.id)).toContain('Track / surface');
    expect(routes.map(r=>r.fact.id)).toContain('Thumb travel range');
    expect(routes.map(r=>r.fact.id)).not.toContain('Focus boundary');
    expect(routes.length).toBeGreaterThanOrEqual(4);
    clear(routes);
  });
  it('keeps compact markers and anchors inside narrow or mirrored canvases',()=>{
    for(const width of [280,340,730]){
      const facts=switchFacts.map(f=>({...f,rect:{...f.rect,x:width-f.rect.x-f.rect.width}}));
      const routes=routeMeasurementCallouts({width,height:344,facts});
      clear(routes);
      for(const r of routes){
        expect(r.box.x).toBeGreaterThanOrEqual(0);
        expect(r.box.x+r.box.width).toBeLessThanOrEqual(width);
        if(width<448)expect(r.compact).toBe(true);
      }
    }
    const routes=routeMeasurementCallouts({width:330,height:220,facts:[fact('Long annotation for mobile',1,box(100,80,110,50))]});
    expect(routes).toHaveLength(1);
    expect(routes[0].compact).toBe(true);
  });
  it('uses the observed focus offset and never routes a native top-layer target',()=>{
    const facts=[fact('Focus',1,track,'below',{highlight:'focus',offset:7}),fact('Popup',2,box(30,20,70,30),'above',{topLayer:true})];
    const routes=routeMeasurementCallouts({width:730,height:344,facts});
    expect(routes).toHaveLength(1);
    expect(routes[0].end.y).toBe(track.y+track.height+7);
  });
  it('falls back safely when the canvas is occupied or targets are unavailable',()=>{
    const facts=[fact('Hidden',1,null),fact('Content',2,box(30,30,60,50))];
    expect(routeMeasurementCallouts({width:120,height:100,facts,obstacles:[box(0,0,120,100)]})).toEqual([]);
  });
  it('keeps repeated dense targets deterministic and does not mutate input',()=>{
    const facts=Array.from({length:9},(_,i)=>fact('Measurement '+i,i+1,box(100,70,70,30),'below'));
    const input={width:320,height:180,facts};
    const before=JSON.stringify(input);
    const routes=routeMeasurementCallouts(input);
    expect(routes.length).toBeGreaterThan(0);
    clear(routes);
    expect(routeMeasurementCallouts(input)).toEqual(routes);
    expect(JSON.stringify(input)).toBe(before);
  });
});
