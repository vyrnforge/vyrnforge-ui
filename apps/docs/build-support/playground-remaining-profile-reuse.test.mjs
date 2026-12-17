import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const configuration = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;
it('keeps preview composition distinct from real component and native styling contracts', () => {
  for (const id of ['media.navigation-leading-example','interaction.toggle-group-member-selected','appearance.chip-member-tone-example','forms.action-member-label-example','media.tab-leading-example','media.avatar-source-example','media.image-source-example','layout.fab-placement-example'])
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  for (const id of ['appearance.badge-tone','layout.badge-anchor-origin','appearance.fab-tone','appearance.fab-variant'])
    expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
  expect(propertyContract('media.image-aspect-ratio')).toMatchObject({kind:'native',configuration:'instance'});
  const field=(path,key)=>resolveStudioConfiguration(configuration(path)).fields.find(f=>f.key===key);
  expect(field("product/components/composition-primitives/avatar/docs/studio.json",'sourceMode').options.map(o=>o.value)).toEqual(['sample','broken','custom']);
  expect(field("product/components/elemental-primitives/media/image/docs/studio.json",'sourceMode').options.map(o=>o.value)).toEqual(['sample','custom']);
  expect(field("product/components/interactive-controls/button/docs/studio.json",'fabVariant').options.map(o=>o.value)).toEqual(['primary','secondary']);
  expect(field("product/components/composition-primitives/badge/docs/studio.json",'placement').options.map(o=>o.value)).not.toContain('inline');
});
