import {expect,it} from 'vitest';
import {defaultsFor,normalizeConfiguration,changeConfiguration,numericFieldBounds} from '../../playground-config.mjs';
import {alertPlayground,statusIndicatorPlayground,progressPlayground,listPlayground,skeletonPlayground,backdropPlayground} from '../../src/react/features/developer-studio/recipes/index.ts';
const cfg=(adapter,patch={})=>normalizeConfiguration(adapter.fields,{...defaultsFor(adapter.fields),...patch});
it('shares the real feedback severity vocabulary without adding an Alert neutral value or announcement coupling',()=>{
 const alert=alertPlayground.fields.find(f=>f.key==='severity');
 const status=statusIndicatorPlayground.fields.find(f=>f.key==='severity');
 expect(status.options.map(o=>o.value)).toEqual(['neutral',...alert.options.map(o=>o.value)]);
 expect(alert.default).toBe('warning');
 expect(status.default).toBe('success');
 expect(statusIndicatorPlayground.source(cfg(statusIndicatorPlayground,{severity:'neutral'}))).not.toContain('severity=');
 expect(alertPlayground.source(cfg(alertPlayground,{severity:'critical'}))).not.toContain('announcement=');
 expect(alertPlayground.source(cfg(alertPlayground,{severity:'success',announcement:'assertive'}))).toContain('announcement="assertive"');
});
it('uses native Progress max rather than a hard-coded percent denominator',()=>{
 const adapter=progressPlayground;
 const c=cfg(adapter,{max:250,value:125});
 expect(adapter.Preview({config:c}).props).toMatchObject({value:125,max:250});
 expect(adapter.source(c)).toContain('max={250}');
 expect(adapter.source(c)).toContain('value={125}');
 const capped=changeConfiguration(adapter.fields,c,{max:20});
 expect(capped.value).toBe(20);
 expect(numericFieldBounds(adapter.fields.find(f=>f.key==='value'),capped)).toEqual({min:0,max:20});
 const unknown=cfg(adapter,{indeterminate:true,max:250,value:125});
 expect(adapter.Preview({config:unknown}).props.value).toBeUndefined();
 expect(adapter.source(unknown)).not.toMatch(/\b(?:max|value)=/);
});
it('keeps native ordered-list numbering and indentation distinct from row layout',()=>{
 const adapter=listPlayground;
 const c=cfg(adapter,{as:'ol',start:5,indent:'md',marker:'auto'});
 expect(adapter.source(c)).toContain('start={5}');
 expect(adapter.source(c)).toContain('indent="md"');
 const plain=changeConfiguration(adapter.fields,c,{as:'ul'});
 expect(plain.start).toBe(1);
 expect(adapter.fields.find(f=>f.key==='start').available(plain)).toBe(false);
 expect(adapter.source(plain)).not.toContain('start=');
 expect(adapter.fields.find(f=>f.key==='dividerInset').hideWhenUnavailable).toBe(true);
});

it('distinguishes a zero corner radius from omission and retains circular geometry',()=>{
 const adapter=skeletonPlayground;
 const initial=cfg(adapter,{shape:'block'});
 expect(adapter.source(initial)).not.toContain('borderRadius');
 const square=changeConfiguration(adapter.fields,initial,{customRadius:true,radius:0});
 expect(adapter.Preview({config:square}).props.style.borderRadius).toBe('0px');
 expect(adapter.source(square)).toContain('"borderRadius":"0px"');
 const rounded=changeConfiguration(adapter.fields,square,{radius:12});
 expect(adapter.Preview({config:rounded}).props.style.borderRadius).toBe('12px');
 const circle=changeConfiguration(adapter.fields,rounded,{shape:'circle'});
 expect(circle.customRadius).toBe(false);
 expect(circle.radius).toBe(0);
 expect(adapter.fields.find(f=>f.key==='radius').available(circle)).toBe(false);
 expect(adapter.source(circle)).not.toContain('borderRadius');
});
it('omits hidden Backdrop opacity and preserves native zero opacity when visible',()=>{
 const adapter=backdropPlayground;
 const transparent=cfg(adapter,{opacity:0});
 expect(adapter.source(transparent)).toContain('opacity: 0');
 const hidden=changeConfiguration(adapter.fields,transparent,{hidden:true});
 expect(hidden.opacity).toBe(1);
 expect(adapter.fields.find(f=>f.key==='opacity').available(hidden)).toBe(false);
 expect(adapter.source(hidden)).toContain('hidden');
 expect(adapter.source(hidden)).not.toContain('opacity:');
});
