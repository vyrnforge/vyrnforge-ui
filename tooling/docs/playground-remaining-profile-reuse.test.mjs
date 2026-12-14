import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContract, propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const cases = [
  [
    "product/components/application-structures/side-nav/docs/studio.json",
    {
      "command-artwork": "media.navigation-leading-example"
    }
  ],
  [
    "product/components/composite-widgets/choice-value/toggle-group/docs/studio.json",
    {
      "action-artwork": "artwork.action-preview",
      "disabled": "interaction.disabled",
      "selected": "interaction.toggle-group-member-selected"
    }
  ],
  [
    "product/components/composite-widgets/collection-selection/tag-group/docs/studio.json",
    {
      "member-tone-inherit": "appearance.chip-member-tone-example"
    }
  ],
  [
    "product/components/composite-widgets/commands-actions/split-button/docs/studio.json",
    {
      "member-action-label": "forms.action-member-label-example"
    }
  ],
  [
    "product/components/composite-widgets/disclosure-view-switching/tabs/docs/studio.json",
    {
      "leading-icons": "media.tab-leading-example"
    }
  ],
  [
    "product/components/composition-primitives/avatar/docs/studio.json",
    {
      "image-source-with-failure": "media.avatar-source-example"
    }
  ],
  [
    "product/components/composition-primitives/badge/docs/studio.json",
    {
      "indicator-tone": "appearance.badge-tone",
      "indicator-placement": "layout.badge-anchor-origin"
    }
  ],
  [
    "product/components/elemental-primitives/media/image/docs/studio.json",
    {
      "image-source": "media.image-source-example",
      "image-ratio": "media.image-aspect-ratio"
    }
  ],
  [
    "product/components/interactive-controls/button/docs/studio.json",
    {
      "fab-tone": "appearance.fab-tone",
      "fab-variant": "appearance.fab-variant",
      "fab-placement": "layout.fab-placement-example"
    }
  ],
  [
    "product/patterns/button-group/docs/studio.json",
    {
      "member-action-label": "forms.action-member-label-example"
    }
  ]
];
const configuration = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;
it('retains exact metadata for reviewed root and member references and preserves profile editor reuse', () => {
  for (const [path, refs] of cases) {
    const authored=configuration(path);
    const usage=projectPropertyContractUsage(authored);
    const profiles=new Map(Object.entries(refs).map(([profile,id])=>[id,profile]));
    for (const [id,profile] of profiles) {
      expect(propertyContractProfile(id),path).toBe(profile);
      expect(usage.shared.filter(field=>field.contract.id===id),path).toHaveLength(1);
      expect(usage.legacy.some(field=>field.profile===profile),path).toBe(false);
    }
    function legacyFields(fields) {
      return fields.map(field=>{
        if (field.kind==='collection') return {...field,itemFields:legacyFields(field.itemFields)};
        if (!profiles.has(field.contract)) return field;
        const {contract,...rest}=field;
        return {profile:profiles.get(contract),...rest};
      });
    }
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration({...authored,fields:legacyFields(authored.fields)}));
    expect(usage.legacy,path).toEqual([]);
  }
});
it('keeps preview composition distinct from real component and native styling contracts', () => {
  for (const id of ['media.navigation-leading-example','interaction.toggle-group-member-selected','appearance.chip-member-tone-example','forms.action-member-label-example','media.tab-leading-example','media.avatar-source-example','media.image-source-example','layout.fab-placement-example'])
    expect(propertyContract(id)).toMatchObject({kind:'preview',configuration:'preview'});
  for (const id of ['appearance.badge-tone','layout.badge-anchor-origin','appearance.fab-tone','appearance.fab-variant'])
    expect(propertyContract(id)).toMatchObject({kind:'component',configuration:'instance'});
  expect(propertyContract('media.image-aspect-ratio')).toMatchObject({kind:'native',configuration:'instance'});
  const field=(path,key)=>resolveStudioConfiguration(configuration(path)).fields.find(f=>f.key===key);
  expect(field(cases[5][0],'sourceMode').options.map(o=>o.value)).toEqual(['sample','broken','custom']);
  expect(field(cases[7][0],'sourceMode').options.map(o=>o.value)).toEqual(['sample','custom']);
  expect(field(cases[8][0],'fabVariant').options.map(o=>o.value)).toEqual(['primary','secondary']);
  expect(field(cases[6][0],'placement').options.map(o=>o.value)).not.toContain('inline');
});
