import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const configuration = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;

it('keeps example-only choices distinct from actual popup properties and native capabilities', () => {
  for (const id of ['forms.collection-example-label','forms.collection-example-placeholder','forms.collection-example-initial','forms.collection-rich-example','forms.collection-grouped-example','media.field-leading-example']) {
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  }
  const native=resolveStudioConfiguration(configuration("product/components/interactive-controls/native-select/docs/studio.json")).fields;
  for (const key of ['leadingIcon','rich','grouped','popupWidth','placement']) expect(native.some(field=>field.key===key)).toBe(false);
  const select=resolveStudioConfiguration(configuration("product/components/composite-widgets/collection-selection/select/docs/studio.json")).fields;
  const combobox=resolveStudioConfiguration(configuration("product/components/composite-widgets/collection-selection/combobox/docs/studio.json")).fields;
  for (const key of ['popupWidth','placement','rich','grouped','leadingIcon','initial','label','placeholder']) {
    expect(select.find(field=>field.key===key)).toEqual(combobox.find(field=>field.key===key));
  }
  for (const id of ['overlay.collection-width','overlay.collection-placement']) expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
});
