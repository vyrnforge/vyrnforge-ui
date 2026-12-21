import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile } from './property-contracts.mjs';
import { prepareStudioConfiguration, resolveStudioConfiguration } from './studio-configuration.mjs';

it('reuses action artwork and the group-specific action variant profile without duplicating editors', () => {
  const authored=prepareStudioConfiguration(JSON.parse(readFileSync(new URL('../../../product/patterns/button-group/studio/studio.json',import.meta.url),'utf8')).configuration);
  const legacy={...authored,fields:authored.fields.map(field=>{
    if (!['appearance.group-action-variant','artwork.action-preview'].includes(field.contract)) return field;
    const {contract,...rest}=field;
    return {profile:propertyContractProfile(contract),...rest};
  })};
  const resolved=resolveStudioConfiguration(authored);
  expect(resolved).toEqual(resolveStudioConfiguration(legacy));
  expect(resolved.fields.find(field=>field.key==='variant')).toMatchObject({label:'Button variant',default:'secondary',visual:'action-variant'});
  expect(authored.fields.filter(field=>field.contract==='artwork.action-preview')).toHaveLength(1);
});

it('Switch reuses the semantic color swatch editor but retains its own public binding and allowed colors', () => {
  const authored=JSON.parse(readFileSync(new URL('../../../product/components/interactive-controls/switch/docs/studio.json',import.meta.url),'utf8')).configuration;
  const field=resolveStudioConfiguration(authored).fields.find(field=>field.key==='color');
  expect(field).toMatchObject({kind:'choice',key:'color',label:'Color',default:'accent',visual:'tone'});
  expect(field.options.map(option=>option.value)).toEqual(['accent','success','warning','info','danger']);
  expect(propertyContractProfile('appearance.switch-color')).toBe('switch-color');
  expect(propertyContractProfile('appearance.chip-tone')).not.toBe('switch-color');
});
