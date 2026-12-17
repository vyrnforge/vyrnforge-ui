import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const config = id => JSON.parse(readFileSync(new URL('../../../product/components/composite-widgets/collection-selection/'+id+'/docs/studio.json',import.meta.url),'utf8')).configuration;
it('references one definition for framework selection and per-option disable in both owners', () => {
  const ids = ['forms.framework-selection-example','interaction.framework-option-disabled-example'];
  for (const owner of ['listbox','multi-select']) {
    const authored = config(owner);
    for (const id of ids) {
      expect(authored.fields.filter(field=>field.contract===id)).toHaveLength(1);
      expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
      expect(projectPropertyContractUsage(authored).shared.some(field=>field.contract.id===id)).toBe(true);
    }
    const resolved=resolveStudioConfiguration(authored);
    expect(resolved.fields.find(field=>field.key==='selected')).toMatchObject({kind:'text',label:'Selected values',default:'React'});
    expect(resolved.fields.find(field=>field.key==='disableOption')).toMatchObject({kind:'boolean',label:'Disable Vue',default:false});
    expect(resolved.fields.some(field=>field.key==='disabled')).toBe(owner==='multi-select');
    if(owner==='listbox') expect(resolved.presets.find(p=>p.label==='Disabled option').values).toEqual({disableOption:true});
  }
  expect(config('multi-select').fields.filter(field=>field.contract==='interaction.disabled')).toHaveLength(1);
});
