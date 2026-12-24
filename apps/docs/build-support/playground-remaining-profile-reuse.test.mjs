import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract } from './property-contracts.mjs';
import { prepareStudioConfiguration, resolveStudioConfiguration } from './studio-configuration.mjs';

const configuration = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;
it('keeps preview composition distinct from real component and native styling contracts', () => {
  for (const id of ['media.navigation-leading-example','interaction.toggle-group-member-selected','appearance.chip-member-tone-example','forms.action-member-label-example','media.tab-leading-example','media.avatar-source-example','media.image-source-example','layout.fab-placement-example'])
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  for (const id of ['appearance.badge-tone','layout.badge-anchor-origin','appearance.fab-variant'])
    expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
  expect(propertyContract('media.image-aspect-ratio')).toMatchObject({kind:'native',configuration:'instance'});
  const field=(path,key)=>resolveStudioConfiguration(prepareStudioConfiguration(configuration(path))).fields.find(f=>f.key===key);
  expect(field("product/components/composition-primitives/avatar/docs/studio.json",'sourceMode').options.map(o=>o.value)).toEqual(['sample','broken','custom']);
  expect(field("product/components/media/image/studio/studio.json",'sourceMode').options.map(o=>o.value)).toEqual(['sample','custom']);
  expect(configuration("product/components/actions/button/studio/studio.json").sections.flatMap(section=>section.fields).find(field=>field.contract==='appearance.fab-variant')).toBeDefined();
  expect(resolveStudioConfiguration({fields:[{contract:'appearance.fab-variant'}],sections:[{label:'FAB',keys:['fabVariant']}],presets:[]}).fields[0].options.map(o=>o.value)).toEqual(['primary','secondary']);
  expect(field("product/components/composition-primitives/badge/docs/studio.json",'placement').options.map(o=>o.value)).not.toContain('inline');
});
