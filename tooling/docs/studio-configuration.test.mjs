import { describe, expect, it } from 'vitest';
import { studioField, resolveStudioConfiguration } from './studio-configuration.mjs';

describe('Shared Studio metadata', () => {
  const definition = () => ({fields:[{profile:'control-size'},{profile:'disabled'}],sections:[{label:'Appearance',keys:['size']},{label:'State',keys:['disabled']}],presets:[{label:'Large',values:{size:'lg'}}]});
  it('expands reusable fields without sharing mutable option arrays', () => {
    const first = resolveStudioConfiguration(definition());
    first.fields[0].options[0].label='Changed';
    expect(studioField('control-size').options[0].label).toBe('sm');
    expect(resolveStudioConfiguration(definition()).fields.map(field=>field.default)).toEqual(['md',false]);
  });
  it('rejects unknown profiles, duplicate fields, incomplete groups and invalid presets', () => {
    expect(()=>studioField('not-a-profile')).toThrow('Unknown Studio field profile');
    expect(()=>resolveStudioConfiguration({...definition(),fields:[{profile:'disabled'},{profile:'disabled'}]})).toThrow('Duplicate Studio field key');
    expect(()=>resolveStudioConfiguration({...definition(),sections:[]})).toThrow('Ungrouped Studio field');
    expect(()=>resolveStudioConfiguration({...definition(),presets:[{label:'Wrong',values:{size:'xxl'}}]})).toThrow('Invalid Studio preset value');
  });
});
