import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractIds, propertyContract, propertyContractProfile, projectPropertyContractUsage, projectThemePropertyContracts } from './property-contracts.mjs';
import { studioField, resolveStudioConfiguration } from './studio-configuration.mjs';
import { runtimeTokenDefaults, componentThemeTokens } from '../tokens/source.mjs';

describe('Shared property contract catalog', () => {
  it('references existing token identities and existing inspector profiles without duplicating values', () => {
    const tokens = new Set([...Object.keys(runtimeTokenDefaults), ...componentThemeTokens]);
    const categories = new Set();
    for (const id of propertyContractIds()) {
      const contract = propertyContract(id);
      categories.add(contract.category);
      expect(contract.purpose).not.toBe('');
      expect(contract.tokens.every(token => tokens.has(token)), id).toBe(true);
      if (contract.profile) expect(studioField(contract.profile)).toBeDefined();
      if (contract.kind === 'token') expect(contract.profile).toBeUndefined();
      if (contract.configuration === 'theme') expect(contract.kind).toBe('token');
    }
    expect([...categories].sort()).toEqual(['accessibility','appearance','forms','geometry','interaction','layout','media','motion','overlay','typography']);
  });

  it('keeps preview direction environment-owned without an obsolete inspector profile', () => {
    expect(propertyContract('accessibility.direction-preview')).toMatchObject({kind:'preview',configuration:'preview'});
    expect(propertyContract('accessibility.direction-preview').profile).toBeUndefined();
    expect(()=>propertyContractProfile('accessibility.direction-preview')).toThrow('Property contract has no Studio field');
    expect(()=>studioField('component-direction')).toThrow('Unknown Studio field profile');
  });

  it('keeps native media loading and interactive busy state distinct', () => {
    expect(propertyContractProfile('media.loading')).toBe('image-loading');
    expect(propertyContractProfile('interaction.loading')).toBe('control-loading');
    expect(studioField('image-loading').kind).toBe('choice');
    expect(studioField('control-loading').kind).toBe('boolean');
    expect(propertyContract('geometry.editor-size').profile).not.toBe(propertyContract('geometry.control-size').profile);
  });

  it('rejects unknown, token-only and conflicting references and semantic overrides', () => {
    const config = field => ({fields:[field],sections:[{label:'Appearance',keys:['size']}],presets:[]});
    expect(()=>resolveStudioConfiguration(config({contract:'unknown'}))).toThrow('Unknown property contract');
    expect(()=>resolveStudioConfiguration(config({contract:'geometry.control-radius'}))).toThrow('Property contract has no Studio field');
    expect(()=>resolveStudioConfiguration(config({contract:'geometry.control-size',profile:'control-size'}))).toThrow('Unexpected Studio profile override');
    expect(()=>resolveStudioConfiguration(config({contract:'geometry.control-size',default:'lg'}))).toThrow('Unexpected Studio profile override');
    expect(resolveStudioConfiguration(config({contract:'geometry.control-size'}))).toEqual(resolveStudioConfiguration(config({profile:'control-size-inherit'})));
    const copy = propertyContract('geometry.nominal-control-height');
    copy.tokens.length=0;
    expect(propertyContract('geometry.nominal-control-height').tokens).toHaveLength(3);
  });

  it('projects reviewed shared references, legacy profiles and local fields without assigning a public API', () => {
    const configuration = {fields:[{contract:'geometry.control-size'},{profile:'field-type'},{kind:'collection',key:'items',itemFields:[{contract:'interaction.disabled'},{kind:'text',key:'label'}]}]};
    const result = projectPropertyContractUsage(configuration);
    expect(result.shared.map(item=>[item.parent,item.contract.id])).toEqual([[[],'geometry.control-size'],[['items'],'interaction.disabled']]);
    expect(result.legacy).toEqual([{parent:[],profile:'field-type'}]);
    expect(result.local).toEqual([{parent:[],key:'items'},{parent:['items'],key:'label'}]);
    expect(projectPropertyContractUsage(null)).toEqual({shared:[],legacy:[],local:[]});
  });

  it('preserves expanded field, section and preset output for every migrated owner', () => {
    const owners = [
      'interactive-controls/button','interactive-controls/input','interactive-controls/checkbox','interactive-controls/radio',
      'composite-widgets/compound-fields/text-field','composite-widgets/collection-selection/combobox',
      'composition-primitives/chip',
      'composition-primitives/avatar',
      'interactive-controls/switch',
      'interactive-controls/textarea',
      'interactive-controls/native-select',
      'interactive-controls/toggle-button',
      'composite-widgets/collection-selection/select',
      'composite-widgets/compound-fields/number-field',
    ];
    for (const owner of owners) {
      const authored = JSON.parse(readFileSync(new URL('../../product/components/'+owner+'/docs/studio.json',import.meta.url),'utf8')).configuration;
      const legacy = {...authored,fields:authored.fields.map(field=>{
        if (!Object.hasOwn(field,'contract')) return field;
        const {contract,...rest}=field;
        return {profile:propertyContractProfile(contract),...rest};
      })};
      expect(projectPropertyContractUsage(authored).shared.length,owner).toBeGreaterThan(0);
      expect(resolveStudioConfiguration(authored),owner).toEqual(resolveStudioConfiguration(legacy));
    }
  });
});

it('projects theme roles without duplicate controls or accidental control height on native choices', () => {
  const projection = projectThemePropertyContracts(['geometry.control-radius','geometry.editor-radius','geometry.nominal-control-height']);
  expect(projection.tokens.map(item => item.name)).toEqual(['--vf-control-radius','--vf-editor-radius','--vf-control-height-sm','--vf-control-height-md','--vf-control-height-lg']);
  expect(projectThemePropertyContracts(['geometry.choice-indicator']).tokens.map(item => item.name)).toEqual(['--vf-space-xs','--vf-space-md','--vf-space-lg']);
  expect(propertyContract('geometry.control-size').tokens).toEqual([]);
  expect(()=>projectThemePropertyContracts(['interaction.disabled'])).toThrow('Not a theme property contract');
  expect(()=>projectThemePropertyContracts(['geometry.control-radius','geometry.control-radius'])).toThrow('Invalid theme property contract references');
  expect(()=>projectThemePropertyContracts(['missing'])).toThrow('Unknown property contract');
  expect(()=>projectThemePropertyContracts('geometry.control-radius')).toThrow('Invalid theme property contract references');
});

it('does not conflate compact, identity, switch and inherited ordinary control sizing or native and composite disabled policies', () => {
  const ids = ['geometry.compact-chip-size','geometry.identity-size','geometry.switch-size','geometry.control-size','geometry.editor-size'];
  expect(new Set(ids.map(id=>propertyContract(id).id)).size).toBe(ids.length);
  expect(propertyContract('geometry.compact-chip-size').configuration).toBe('instance');
  expect(propertyContract('geometry.identity-size').configuration).toBe('instance');
  expect(propertyContract('geometry.switch-size').configuration).toBe('scoped');
  expect(propertyContract('interaction.chip-disabled').kind).toBe('component');
  expect(propertyContract('interaction.disabled').kind).toBe('native');
  expect(propertyContractProfile('geometry.identity-size')).toBe('control-size');
  expect(propertyContractProfile('geometry.control-size')).toBe('control-size-inherit');
});

// All admitted ordinary editors use the same size choice vocabulary and visual
// editor; the actual public binding remains fieldSize, not native input size.
it('reuses the common size editor for applicable action and editor showcases', () => {
  const families = {
    'geometry.control-size': ['interactive-controls/button', 'interactive-controls/toggle-button', 'interactive-controls/checkbox', 'interactive-controls/radio'],
    'geometry.editor-size': ['interactive-controls/input', 'interactive-controls/textarea', 'interactive-controls/native-select', 'composite-widgets/compound-fields/text-field', 'composite-widgets/collection-selection/combobox', 'composite-widgets/collection-selection/select', 'composite-widgets/compound-fields/number-field'],
  };
  for (const [contract, owners] of Object.entries(families)) {
    const profile = studioField(propertyContractProfile(contract));
    for (const owner of owners) {
      const authored = JSON.parse(readFileSync(new URL('../../product/components/'+owner+'/docs/studio.json',import.meta.url),'utf8')).configuration;
      const fields = authored.fields.filter(field => field.contract === contract);
      expect(fields, owner).toHaveLength(1);
      const resolved = resolveStudioConfiguration(authored).fields.find(field => field.key === profile.key);
      expect(resolved, owner).toMatchObject({ key: profile.key, kind: 'choice', default: 'inherit', visual: 'control-size', options: profile.options });
    }
  }
  expect(studioField('field-size-inherit').options).toEqual(studioField('control-size-inherit').options);
  expect(studioField('tooltip-size').key).toBe('tooltipSize');
});

// Every migrated reference resolves byte-equivalent authored choices/defaults.
// The shared visual editor is reused even where runtime size meaning differs.
it('preserves specialized and composed size fields while sharing their editor vocabulary', () => {
  const cases = [
    [
      "product/components/application-structures/side-nav/docs/studio.json",
      "control-size",
      "geometry.navigation-size"
    ],
    [
      "product/components/composite-widgets/choice-value/rating/docs/studio.json",
      "control-size",
      "media.icon-size"
    ],
    [
      "product/components/composite-widgets/collection-selection/tag-group/docs/studio.json",
      "control-size",
      "geometry.compact-chip-size"
    ],
    [
      "product/components/composite-widgets/disclosure-view-switching/tabs/docs/studio.json",
      "control-size-default",
      "geometry.tabs-size"
    ],
    [
      "product/components/composite-widgets/transient-surfaces/tooltip/docs/studio.json",
      "control-size",
      "geometry.tooltip-size"
    ],
    [
      "product/components/composition-primitives/badge/docs/studio.json",
      "control-size",
      "geometry.badge-size"
    ],
    [
      "product/components/composition-primitives/list/docs/studio.json",
      "control-size",
      "geometry.list-size"
    ],
    [
      "product/components/elemental-primitives/media/icon/docs/studio.json",
      "control-size",
      "media.icon-size"
    ],
    [
      "product/components/elemental-primitives/media/image/docs/studio.json",
      "image-sizes",
      "media.source-sizes"
    ],
    [
      "product/components/interactive-controls/slider/docs/studio.json",
      "control-size-inherit",
      "geometry.slider-size"
    ],
    [
      "product/components/interactive-controls/slider/docs/studio.json",
      "tooltip-size",
      "geometry.slider-tooltip-size"
    ],
    [
      "product/patterns/button-group/docs/studio.json",
      "control-size-inherit",
      "geometry.control-size"
    ],
    [
      "product/patterns/loading/docs/studio.json",
      "control-size",
      "geometry.loading-size"
    ]
  ];
  for (const [owner, profile, contract] of cases) {
    const authored = JSON.parse(readFileSync(new URL('../../'+owner,import.meta.url),'utf8')).configuration;
    const field = authored.fields.find(field => field.contract === contract);
    expect(field,owner).toBeDefined();
    expect(propertyContractProfile(contract),owner).toBe(profile);
    const {contract: ignored,...rest} = field;
    const legacy = {...authored,fields:authored.fields.map(candidate=>candidate===field?{profile,...rest}:candidate)};
    expect(resolveStudioConfiguration(authored),owner).toEqual(resolveStudioConfiguration(legacy));
    if (profile !== 'image-sizes') {
      const resolved = resolveStudioConfiguration(authored).fields.find(candidate=>candidate.key===studioField(profile).key);
      expect(resolved.visual,owner).toBe('control-size');
      expect(resolved.options.filter(option=>['sm','md','lg'].includes(option.value)).map(option=>option.value),owner).toEqual(['sm','md','lg']);
    }
  }
});

it('uniform compositions expose one nominal Size field owned by the group, never by members', () => {
  const owners = [
    'product/patterns/button-group',
    'product/components/composite-widgets/choice-value/toggle-group',
    'product/components/composite-widgets/choice-value/segmented-control',
    'product/components/composition-primitives/avatar',
    'product/components/composite-widgets/collection-selection/tag-group',
  ];
  for (const owner of owners) {
    const authored = JSON.parse(readFileSync(new URL('../../'+owner+'/docs/studio.json',import.meta.url),'utf8')).configuration;
    const fields = resolveStudioConfiguration(authored).fields;
    const nominalSize = field => field.visual === 'control-size' || ['size','fieldSize'].includes(field.key);
    expect(fields.filter(nominalSize).map(field=>field.key),owner).toEqual(['size']);
    for (const field of fields.filter(field=>field.kind==='collection')) {
      expect(field.itemFields.filter(nominalSize),owner).toEqual([]);
    }
  }
});
