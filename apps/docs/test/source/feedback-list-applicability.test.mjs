import {expect,it} from 'vitest';
import {defaultsFor,normalizeConfiguration,changeConfiguration,numericFieldBounds} from '../../playground-config.mjs';
import {alertPlayground,statusIndicatorPlayground,progressPlayground,listPlayground} from '../../src/react/features/developer-studio/recipes/index.ts';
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
