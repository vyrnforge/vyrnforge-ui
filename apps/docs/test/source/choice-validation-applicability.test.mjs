import { expect,it } from 'vitest';
import { defaultsFor,normalizeConfiguration } from '../../playground-config.mjs';
import { checkboxPlayground, radioPlayground, switchPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';
it('reuses the same invalid field for all native choice controls',()=>{
  const invalid=radioPlayground.fields.find(f=>f.key==='invalid');
  for(const adapter of [checkboxPlayground,radioPlayground,switchPlayground]){
    expect(adapter.fields.find(f=>f.key==='invalid')).toEqual(invalid);
    const initial=defaultsFor(adapter.fields);
    expect(adapter.source(normalizeConfiguration(adapter.fields,initial))).not.toContain('aria-invalid');
    const config=normalizeConfiguration(adapter.fields,{...initial,invalid:true,required:true});
    expect(adapter.source(config)).toContain('aria-invalid="true"');
    expect(adapter.source(config)).toContain('required');
  }
});
