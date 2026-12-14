import { expect,it } from 'vitest';
import { defaultsFor,normalizeConfiguration,changeConfiguration,numericFieldBounds } from '../../playground-config.mjs';
import { additionalGuidePlaygrounds } from '../../src/react/features/developer-studio/recipes/index.ts';
const cfg=(adapter,patch={})=>normalizeConfiguration(adapter.fields,{...defaultsFor(adapter.fields),...patch});
it('Carousel index is constrained by the authored slide count in inspector, preview and source',()=>{
  const adapter=additionalGuidePlaygrounds.carousel;
  const initial=cfg(adapter,{index:2});
  const config=changeConfiguration(adapter.fields,initial,{count:'2'});
  expect(config.index).toBe(1);
  expect(numericFieldBounds(adapter.fields.find(f=>f.key==='index'),config)).toEqual({min:0,max:1});
  expect(adapter.Preview({config,update(){}}).props.index).toBe(1);
  expect(adapter.source(config)).toContain('defaultIndex={1}');
});
it('SplitPanel uses actual bounds, with one normalized percentage in inspector, preview and source',()=>{
  const adapter=additionalGuidePlaygrounds['split-panel'];
  const config=cfg(adapter,{min:30,max:70,size:5});
  expect(config.size).toBe(30);
  expect(numericFieldBounds(adapter.fields.find(f=>f.key==='size'),config)).toEqual({min:30,max:70});
  expect(adapter.Preview({config,update(){}}).props).toMatchObject({size:30,min:30,max:70});
  for(const value of ['defaultSize={30}','min={30}','max={70}']) expect(adapter.source(config)).toContain(value);
  expect(adapter.source(cfg(adapter))).not.toMatch(/\b(?:min|max)=/);
  expect(changeConfiguration(adapter.fields,config,{min:80})).toMatchObject({min:80,max:80,size:80});
});
