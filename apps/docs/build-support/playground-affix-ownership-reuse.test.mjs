import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract, propertyContractProfile } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const config = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;

it('preserves actual API responsibility and does not imply universal controlled, resize or clear props', () => {
  for (const id of ['interaction.controlled-editor-example','interaction.controlled-source-example'])
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  for (const id of ['forms.field-prefix','forms.field-suffix','interaction.disclosure-open','interaction.rating-clearable'])
    expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
  expect(propertyContractProfile('interaction.disclosure-open')).toBe(propertyContractProfile('overlay.open-state'));
  expect(propertyContractProfile('interaction.rating-clearable')).toBe(propertyContractProfile('forms.clearable'));
  const number=resolveStudioConfiguration(config("product/components/composite-widgets/compound-fields/number-field/docs/studio.json"));
  const text=resolveStudioConfiguration(config("product/components/composite-widgets/compound-fields/text-field/docs/studio.json"));
  expect(number.fields.some(field=>field.key==='resize')).toBe(false);
  for (const key of ['prefix','suffix']) expect(number.fields.find(field=>field.key===key)).toEqual(text.fields.find(field=>field.key===key));
});
