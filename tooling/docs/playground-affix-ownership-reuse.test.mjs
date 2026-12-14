import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract, propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const cases = [
  [
    "product/components/composite-widgets/compound-fields/number-field/docs/studio.json",
    {
      "field-prefix": "forms.field-prefix",
      "field-suffix": "forms.field-suffix",
      "controlled-usage": "interaction.controlled-editor-example"
    }
  ],
  [
    "product/components/composite-widgets/compound-fields/text-field/docs/studio.json",
    {
      "field-prefix": "forms.field-prefix",
      "field-suffix": "forms.field-suffix",
      "field-resize": "geometry.textarea-resize"
    }
  ],
  [
    "product/components/composite-widgets/commands-actions/menu/docs/studio.json",
    {
      "open-state": "overlay.open-state",
      "controlled-source": "interaction.controlled-source-example"
    }
  ],
  [
    "product/components/composite-widgets/commands-actions/context-menu/docs/studio.json",
    {
      "open-state": "overlay.open-state"
    }
  ],
  [
    "product/components/composite-widgets/disclosure-view-switching/disclosure/docs/studio.json",
    {
      "open-state": "interaction.disclosure-open"
    }
  ],
  [
    "product/components/composite-widgets/disclosure-view-switching/tabs/docs/studio.json",
    {
      "controlled-source": "interaction.controlled-source-example"
    }
  ],
  [
    "product/components/composite-widgets/choice-value/rating/docs/studio.json",
    {
      "controlled-usage": "interaction.controlled-source-example",
      "clearable": "interaction.rating-clearable"
    }
  ],
  [
    "product/components/interactive-controls/slider/docs/studio.json",
    {
      "controlled-usage": "interaction.controlled-source-example"
    }
  ]
];
const config = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;

it('consolidates affixes, resize, open state and ownership without changing the authored choices or defaults', () => {
  for (const [path, refs] of cases) {
    const authored=config(path);
    for (const [profile,id] of Object.entries(refs)) {
      const fields=authored.fields.filter(field=>field.contract===id);
      expect(fields,path).toHaveLength(1);
      expect(authored.fields.some(field=>field.profile===profile),path).toBe(false);
      expect(projectPropertyContractUsage(authored).shared.some(field=>field.contract.id===id),path).toBe(true);
      const sourceOnly = profile==='controlled-usage' && id==='interaction.controlled-source-example';
      expect(propertyContractProfile(id),path).toBe(sourceOnly?'controlled-source':profile);
    }
    const legacy={...authored,fields:authored.fields.map(field=>{
      const profile=Object.keys(refs).find(key=>refs[key]===field.contract);
      if (!profile) return field;
      const {contract,...rest}=field;
      return {profile,...rest};
    })};
    const expected=resolveStudioConfiguration(legacy);
    if (refs['controlled-usage']==='interaction.controlled-source-example') {
      // Slider and Rating previews already use Studio-controlled values.
      // The source-only toggle must use the same honest label as Menu and Tabs.
      expected.fields=expected.fields.map(field=>field.key==='controlled'?{...field,label:'Controlled usage source'}:field);
    }
    expect(resolveStudioConfiguration(authored),path).toEqual(expected);
  }
});

it('preserves actual API responsibility and does not imply universal controlled, resize or clear props', () => {
  for (const id of ['interaction.controlled-editor-example','interaction.controlled-source-example'])
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  for (const id of ['forms.field-prefix','forms.field-suffix','interaction.disclosure-open','interaction.rating-clearable'])
    expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
  expect(propertyContractProfile('interaction.disclosure-open')).toBe(propertyContractProfile('overlay.open-state'));
  expect(propertyContractProfile('interaction.rating-clearable')).toBe(propertyContractProfile('forms.clearable'));
  const number=resolveStudioConfiguration(config(cases[0][0]));
  const text=resolveStudioConfiguration(config(cases[1][0]));
  expect(number.fields.some(field=>field.key==='resize')).toBe(false);
  for (const key of ['prefix','suffix']) expect(number.fields.find(field=>field.key===key)).toEqual(text.fields.find(field=>field.key===key));
});
