import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const cases = [
  [
    "product/components/interactive-controls/file-input/docs/studio.json",
    {
      "file-multiple": "forms.file-multiple",
      "file-accept": "forms.file-accept-hint"
    }
  ],
  [
    "product/components/composite-widgets/compound-fields/file-uploader/docs/studio.json",
    {
      "file-multiple": "forms.file-multiple",
      "file-accept": "forms.file-accept-hint"
    }
  ],
  [
    "product/components/interactive-controls/input/docs/studio.json",
    {
      "field-initial-text": "forms.initial-text",
      "field-type": "forms.text-input-type"
    }
  ],
  [
    "product/components/interactive-controls/textarea/docs/studio.json",
    {
      "field-initial-text": "forms.initial-text"
    }
  ],
  [
    "product/components/composite-widgets/compound-fields/text-field/docs/studio.json",
    {
      "field-type": "forms.text-input-type"
    }
  ]
];
const configuration = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;

it('reuses native acquisition and text-field profiles with exact existing defaults and options', () => {
  for (const [path, refs] of cases) {
    const authored=configuration(path);
    const profiles=new Map(Object.entries(refs).map(([profile,contract])=>[contract,profile]));
    for (const [contract,profile] of profiles) {
      expect(propertyContractProfile(contract),path).toBe(profile);
      expect(authored.fields.filter(field=>field.contract===contract),path).toHaveLength(1);
      expect(authored.fields.some(field=>field.profile===profile),path).toBe(false);
      expect(projectPropertyContractUsage(authored).shared.some(field=>field.contract.id===contract),path).toBe(true);
    }
    const legacy={...authored,fields:authored.fields.map(field=>{
      if (!profiles.has(field.contract)) return field;
      const {contract,...rest}=field;
      return {profile:profiles.get(contract),...rest};
    })};
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration(legacy));
  }
});

it('preserves the actual chooser hint, omitted values and distinct field capabilities', () => {
  for (const [path] of cases.slice(0,2)) {
    const fields=resolveStudioConfiguration(configuration(path)).fields;
    expect(fields.find(field=>field.key==='multiple')).toMatchObject({kind:'boolean',default:false});
    expect(fields.find(field=>field.key==='accept')).toMatchObject({default:'any'});
    expect(fields.find(field=>field.key==='accept').options.map(option=>option.value)).toEqual(['any','.txt','image/*']);
  }
  const input=resolveStudioConfiguration(configuration(cases[2][0])).fields;
  const textarea=resolveStudioConfiguration(configuration(cases[3][0])).fields;
  const textField=resolveStudioConfiguration(configuration(cases[4][0])).fields;
  expect(input.find(field=>field.key==='initial').default).toBe('');
  expect(textarea.find(field=>field.key==='initial').default).toBe('');
  expect(textField.some(field=>field.key==='initial')).toBe(false);
  expect(textarea.some(field=>field.key==='type')).toBe(false);
  expect(input.find(field=>field.key==='type')).toEqual(textField.find(field=>field.key==='type'));
});
