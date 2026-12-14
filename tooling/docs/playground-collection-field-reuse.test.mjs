import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract, propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const cases = [
  [
    "product/components/interactive-controls/native-select/docs/studio.json",
    {
      "collection-label": "forms.collection-example-label",
      "collection-placeholder": "forms.collection-example-placeholder",
      "collection-initial": "forms.collection-example-initial"
    }
  ],
  [
    "product/components/composite-widgets/collection-selection/select/docs/studio.json",
    {
      "collection-label": "forms.collection-example-label",
      "collection-placeholder": "forms.collection-example-placeholder",
      "collection-initial": "forms.collection-example-initial",
      "field-leading-icon": "media.field-leading-example",
      "collection-rich": "forms.collection-rich-example",
      "collection-grouped": "forms.collection-grouped-example",
      "collection-popup-width": "overlay.collection-width",
      "collection-popup-placement": "overlay.collection-placement"
    }
  ],
  [
    "product/components/composite-widgets/collection-selection/combobox/docs/studio.json",
    {
      "collection-label": "forms.collection-example-label",
      "collection-placeholder": "forms.collection-example-placeholder",
      "collection-initial": "forms.collection-example-initial",
      "field-leading-icon": "media.field-leading-example",
      "collection-rich": "forms.collection-rich-example",
      "collection-grouped": "forms.collection-grouped-example"
    }
  ],
  [
    "product/components/composite-widgets/compound-fields/text-field/docs/studio.json",
    {
      "field-leading-icon": "media.field-leading-example"
    }
  ]
];
const configuration = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;

it('reuses the authored collection and leading slot examples with exact resolved metadata', () => {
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

it('keeps example-only choices distinct from actual popup properties and native capabilities', () => {
  for (const id of ['forms.collection-example-label','forms.collection-example-placeholder','forms.collection-example-initial','forms.collection-rich-example','forms.collection-grouped-example','media.field-leading-example']) {
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  }
  const native=resolveStudioConfiguration(configuration(cases[0][0])).fields;
  for (const key of ['leadingIcon','rich','grouped','popupWidth','placement']) expect(native.some(field=>field.key===key)).toBe(false);
  const select=resolveStudioConfiguration(configuration(cases[1][0])).fields;
  const combobox=resolveStudioConfiguration(configuration(cases[2][0])).fields;
  for (const key of ['popupWidth','placement','rich','grouped','leadingIcon','initial','label','placeholder']) {
    expect(select.find(field=>field.key===key)).toEqual(combobox.find(field=>field.key===key));
  }
  for (const id of ['overlay.collection-width','overlay.collection-placement']) expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
});
