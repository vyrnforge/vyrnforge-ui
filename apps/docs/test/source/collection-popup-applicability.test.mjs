import { expect,it } from 'vitest';
import { defaultsFor, normalizeConfiguration } from '../../playground-config.mjs';
import { selectPlayground, autocompletePlayground } from '../../src/react/features/developer-studio/recipes/index.ts';

const cfg=(adapter,patch={})=>normalizeConfiguration(adapter.fields,{...defaultsFor(adapter.fields),...patch});
it('shares the real collection popup bound definitions without emitting inherit as CSS',()=>{
  for(const key of ['popupMinWidth','maxPopupWidth','maxPopupHeight'])
    expect(selectPlayground.fields.find(f=>f.key===key)).toEqual(autocompletePlayground.fields.find(f=>f.key===key));
  const patch={popupMinWidth:'240px',maxPopupWidth:'320px',maxPopupHeight:'160px'};
  for(const adapter of [selectPlayground,autocompletePlayground]){
    const source=adapter.source(cfg(adapter,patch));
    for(const [prop,value] of [['minPopupWidth','240px'],['maxPopupWidth','320px'],['maxPopupHeight','160px']]) expect(source).toContain(prop+'="'+value+'"');
    expect(adapter.source(cfg(adapter))).not.toMatch(/(?:minPopupWidth|maxPopupWidth|maxPopupHeight)=/);
  }
  const preview=selectPlayground.Preview({config:cfg(selectPlayground,patch)});
  expect(preview.props).toMatchObject({minPopupWidth:'240px',maxPopupWidth:'320px',maxPopupHeight:'160px'});
});
it('preserves mode-dependent closure by omission and exposes explicit focus and closure behavior',()=>{
  for(const multiple of [false,true]){
    const source=autocompletePlayground.source(cfg(autocompletePlayground,{multiple}));
    expect(source).not.toMatch(/(?:openOnFocus|closeOnSelect)=/);
    expect(autocompletePlayground.source(cfg(autocompletePlayground,{multiple,openOnFocus:false,closeOnSelect:'keep-open'}))).toContain('closeOnSelect={false}');
    const closed=autocompletePlayground.source(cfg(autocompletePlayground,{multiple,closeOnSelect:'close'}));
    expect(closed).toContain('closeOnSelect={true}');
  }
  expect(autocompletePlayground.source(cfg(autocompletePlayground,{openOnFocus:false}))).toContain('openOnFocus={false}');
});
it('resets inapplicable clear action while respecting the different required contracts',()=>{
  for(const adapter of [selectPlayground,autocompletePlayground]){
    for(const state of ['disabled','readOnly']){
      const config=cfg(adapter,{clearable:true,[state]:true});
      expect(config.clearable).toBe(false);
      expect(adapter.fields.find(f=>f.key==='clearable').available(config)).toBe(false);
      expect(adapter.source(config)).not.toContain('clearLabel=');
    }
  }
  expect(cfg(selectPlayground,{required:true,clearable:true}).clearable).toBe(false);
  expect(cfg(autocompletePlayground,{required:true,clearable:true}).clearable).toBe(true);
});
