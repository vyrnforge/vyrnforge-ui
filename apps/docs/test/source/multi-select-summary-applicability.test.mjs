import { expect,it } from 'vitest';
import { defaultsFor, normalizeConfiguration } from '../../playground-config.mjs';
import { additionalGuidePlaygrounds } from '../../src/react/features/developer-studio/recipes/index.ts';
const multi=additionalGuidePlaygrounds['multi-select'];
it('composes the real selection summary only when enabled',()=>{
  const initial=defaultsFor(multi.fields);
  const config=normalizeConfiguration(multi.fields,{...initial,selectionSummary:true,selected:'React, Angular',emptySummaryLabel:'Choose one'});
  const preview=multi.Preview({config,update(){}});
  expect(preview.props.selectionSummary).toBe(true);
  expect(preview.props.children[2].props).toMatchObject({label:'Selected frameworks',emptyLabel:'Choose one',locale:'en'});
  expect(preview.props.children[2].props.items).toContainEqual({value:'React',label:'React',removeLabel:'Remove React'});
  expect(multi.source(config)).toContain('MultiSelectSelection');
  expect(multi.source(config)).toContain('emptyLabel="Choose one"');
  const off=normalizeConfiguration(multi.fields,{...config,selectionSummary:false});
  expect(multi.fields.find(f=>f.key==='emptySummaryLabel').available(off)).toBe(false);
  expect(off.emptySummaryLabel).toBe(initial.emptySummaryLabel);
  expect(multi.Preview({config:off,update(){}}).props.children.filter(Boolean)).toHaveLength(2);
  expect(multi.source(off)).not.toContain('MultiSelectSelection');
});
