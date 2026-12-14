import { expect,it } from 'vitest';
import { defaultsFor,normalizeConfiguration } from '../../playground-config.mjs';
import { menuPlayground,menubarPlayground,contextMenuPlayground,dialogPlayground,drawerPlayground,alertDialogPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';
const cfg=(adapter,patch={})=>normalizeConfiguration(adapter.fields,{...defaultsFor(adapter.fields),...patch});
it('shares illustrative command shortcut field and markup across all command menus',()=>{
  const field=menuPlayground.fields.find(f=>f.key==='shortcuts');
  for(const adapter of [menuPlayground,menubarPlayground,contextMenuPlayground]){
    expect(adapter.fields.find(f=>f.key==='shortcuts')).toEqual(field);
    expect(adapter.source(cfg(adapter))).not.toContain('data-vf-menu-trailing');
    const source=adapter.source(cfg(adapter,{shortcuts:true}));
    expect(source).toContain('data-vf-menu-trailing=""');
    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('Ctrl+D');
    expect(source).not.toContain('aria-keyshortcuts');
  }
});
it('only enables modal dividers for actual authored header or footer parts',()=>{
  for(const adapter of [dialogPlayground,drawerPlayground,alertDialogPlayground]){
    const field=adapter.fields.find(f=>f.key==='dividers');
    expect(field.hideWhenUnavailable).toBe(true);
    const minimal=cfg(adapter,{header:false,footer:false,dividers:true});
    expect(field.available(minimal)).toBe(false);
    expect(minimal.dividers).toBe(false);
    expect(adapter.source(minimal)).not.toMatch(/\bdivider\b/);
    for(const [header,footer] of [[true,false],[false,true],[true,true]]){
      const composed=cfg(adapter,{header,footer,dividers:true});
      expect(field.available(composed)).toBe(true);
      expect(composed.dividers).toBe(true);
      expect(adapter.source(composed).match(/\bdivider\b/g)).toHaveLength(Number(header)+Number(footer));
    }
  }
});
