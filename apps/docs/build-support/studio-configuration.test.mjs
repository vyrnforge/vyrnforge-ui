import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { propertyContractProfile } from './property-contracts.mjs';
import { readFamilyFields, resolveFamilyFields } from './family-fields.mjs';
import { studioField, studioFieldProfileNames, studioSizePresentation, prepareStudioConfiguration, resolveStudioConfiguration } from './studio-configuration.mjs';

describe('Shared Studio metadata', () => {
  it('derives new choices from the product and falls back when a glyph is unavailable', () => {
    const variant = { kind: 'choice', key: 'variant', label: 'Variant', default: 'solid',
      visual: 'action-variant', optionsFrom: 'appearance.appearance.variant' };
    const source = () => "export const appearance = {variant: ['solid', 'new-choice']} as const;";
    const fields = resolveFamilyFields({ variant }, source, 'component:sample');
    const config = prepareStudioConfiguration({
      sections: [{ label: 'Options', fields: [{ familyField: 'variant' }] }],
    }, fields);
    const field = resolveStudioConfiguration(config).fields[0];
    expect(field.options.map(option => option.value)).toEqual(['solid', 'new-choice']);
    expect(field.editor).toBe('select');
    expect(field.visual).toBeUndefined();
    for (const change of [{ default: 'invalid' }, { options: [] }, { optionsFrom: '../outside' }]) {
      expect(() => resolveFamilyFields({ variant: { ...variant, ...change } }, source, 'component:sample'))
        .toThrow('Invalid family choices for component:sample.variant');
    }
  });

  it('derives keys from grouped fields and keeps existing validation for contracts and family fields', () => {
    const family = { variant: { kind: 'text', key: 'variant', label: 'Variant', default: 'solid' } };
    const group = fields => prepareStudioConfiguration({ sections: [{ label: 'Options', fields }] }, family);
    const disabled = { contract: 'interaction.disabled' };
    const config = group([{ familyField: 'variant' }, disabled]);
    expect(config.fields[1]).toEqual(disabled);
    expect(resolveStudioConfiguration(config).sections).toEqual([{ label: 'Options', keys: ['variant', 'disabled'] }]);
    expect(() => group([{ familyField: 'unknown' }])).toThrow('Invalid Studio family field');
    expect(() => resolveStudioConfiguration(group([disabled, disabled]))).toThrow('Duplicate Studio field key');
    expect(() => group([{ ...disabled, default: true }])).toThrow('Unexpected Studio profile override');
  });

  const definition = () => ({fields:[{profile:'control-size'},{profile:'disabled'}],sections:[{label:'Appearance',keys:['size']},{label:'State',keys:['disabled']}],presets:[{label:'Large',values:{size:'lg'}}]});
  it('expands reusable fields without sharing mutable option arrays', () => {
    const first = resolveStudioConfiguration(definition());
    first.fields[0].options[0].label='Changed';
    expect(studioField('control-size').options[0].label).toBe('sm');
    expect(resolveStudioConfiguration(definition()).fields.map(field=>field.default)).toEqual(['md',false]);
  });
  it('permits contextual field guidance without overriding reusable profile behavior', () => {
    const source = definition();
    const described = {...source, fields:[{profile:'control-size',description:'Contextual guidance'}, {profile:'disabled'}]};
    expect(resolveStudioConfiguration(described).fields[0]).toMatchObject({key:'size',default:'md',description:'Contextual guidance'});
    expect(studioField('control-size').description).toBeUndefined();
    expect(()=>resolveStudioConfiguration({...source,fields:[{profile:'control-size',default:'lg'},{profile:'disabled'}]})).toThrow('Unexpected Studio profile override');
  });
  it('validates portable visual hints without changing choice values', () => {
    const source = definition();
    const size = {...studioField('control-size'),visual:'control-size'};
    const authored = {...source,fields:[size,{profile:'disabled'}]};
    expect(resolveStudioConfiguration(authored).fields[0]).toEqual(size);
    expect(()=>resolveStudioConfiguration({...authored,fields:[{...size,visual:'unknown'},{profile:'disabled'}]})).toThrow('Invalid Studio visual choice');
    expect(()=>resolveStudioConfiguration({...authored,fields:[{...size,visual:'shape'},{profile:'disabled'}]})).toThrow('Invalid Studio visual choice');
  });
  it('allows a deliberately empty choice value with a visible label', () => {
    const configuration = { fields: [{profile:'collection-initial'}], sections:[{label:'Selection',keys:['initial']}], presets:[{label:'Unselected',values:{initial:''}}] };
    expect(resolveStudioConfiguration(configuration).fields[0].options[0]).toEqual({value:'',label:'Unselected'});
  });
  it('preserves a presentation preset as an optional presentation hint', () => {
    const source = definition();
    const preset = {...source.presets[0],kind:'presentation'};
    expect(resolveStudioConfiguration({...source,presets:[preset]}).presets).toEqual([preset]);
    expect(()=>resolveStudioConfiguration({...source,presets:[{...preset,kind:'unknown'}]})).toThrow('Invalid Studio preset');
  });
  it('rejects unsupported nested metadata and empty presets', () => {
    const source = definition();
    expect(()=>resolveStudioConfiguration({...source,sections:[{...source.sections[0],unsupported:true},source.sections[1]]})).toThrow('Invalid Studio section');
    expect(()=>resolveStudioConfiguration({...source,presets:[{...source.presets[0],unsupported:true}]})).toThrow('Invalid Studio preset');
    expect(()=>resolveStudioConfiguration({...source,presets:[{label:'Empty',values:{}}]})).toThrow('Invalid Studio preset');
  });
  it('rejects unknown profiles, duplicate fields, incomplete groups and invalid presets', () => {
    expect(()=>studioField('not-a-profile')).toThrow('Unknown Studio field profile');
    expect(()=>resolveStudioConfiguration({...definition(),fields:[{profile:'disabled'},{profile:'disabled'}]})).toThrow('Duplicate Studio field key');
    expect(()=>resolveStudioConfiguration({...definition(),sections:[]})).toThrow('Ungrouped Studio field');
    expect(()=>resolveStudioConfiguration({...definition(),presets:[{label:'Wrong',values:{size:'xxl'}}]})).toThrow('Invalid Studio preset value');
  });
});

it('validates bounded portable item collections without admitting nested collections or duplicate identities', () => {
  const itemFields=[{kind:'text',key:'label',label:'Label',default:'New'}];
  const field={kind:'collection',key:'items',label:'Items',minItems:2,maxItems:6,itemLabelKey:'label',itemFields,default:[{id:'one',values:{label:'One'}},{id:'two',values:{label:'Two'}}]};
  const definition=field=>({fields:[field],sections:[{label:'Content',keys:['items']}],presets:[]});
  expect(resolveStudioConfiguration(definition(field)).fields[0]).toEqual(field);
  expect(()=>resolveStudioConfiguration(definition({...field,default:[field.default[0],field.default[0]]}))).toThrow('Invalid Studio collection default');
  expect(()=>resolveStudioConfiguration(definition({...field,maxItems:99}))).toThrow('Invalid Studio collection');
  expect(()=>resolveStudioConfiguration(definition({...field,itemFields:[field]}))).toThrow('Invalid Studio collection');
  expect(()=>resolveStudioConfiguration(definition({...field,default:[field.default[0],{id:'two',values:{label:true}}]}))).toThrow('Invalid Studio collection default');
});

it('validates preview-owned collection member fields against the authored schema', () => {
  const field={kind:'collection',key:'items',label:'Items',minItems:1,maxItems:3,itemFields:[{kind:'boolean',key:'selected',label:'Selected',default:false}],default:[{id:'one',values:{selected:true}}],itemPreviewOwnedKeys:['selected']};
  const definition=field=>({fields:[field],sections:[{label:'Content',keys:['items']}],presets:[]});
  expect(resolveStudioConfiguration(definition(field)).fields[0]).toEqual(field);
  expect(()=>resolveStudioConfiguration(definition({...field,itemPreviewOwnedKeys:['missing']}))).toThrow('Invalid Studio preview-owned item fields');
});

it('accepts explicit Select and typography role hints without admitting empty custom Select values', () => {
  const field={kind:'choice',key:'variant',label:'Text style',default:'body-md',visual:'typography-role',options:[{value:'body-md',label:'Body medium'},{value:'heading-lg',label:'Heading large'}]};
  const definition=field=>({fields:[field],sections:[{label:'Appearance',keys:['variant']}],presets:[]});
  expect(resolveStudioConfiguration(definition(field)).fields[0]).toEqual(field);
  expect(resolveStudioConfiguration(definition({...field,editor:'select'})).fields[0].editor).toBe('select');
  expect(()=>resolveStudioConfiguration(definition({...field,visual:undefined,editor:'select',default:'',options:[{value:'',label:'Empty'}]}))).toThrow('Invalid Studio choice editor');
});

it('permits an intentionally empty bounded collection for removable tags', () => {
  const field={kind:'collection',key:'tags',label:'Tags',minItems:0,maxItems:8,itemLabelKey:'label',itemFields:[{kind:'text',key:'label',label:'Label',default:'Tag'}],default:[]};
  expect(resolveStudioConfiguration({fields:[field],sections:[{label:'Content',keys:['tags']}],presets:[{label:'Empty',values:{tags:[]}}]}).fields[0].default).toEqual([]);
});

it('reuses one size definition across plain, visual and inherited presentations', () => {
  const resolve = field=>resolveStudioConfiguration({fields:[field],sections:[{label:'Size',keys:['size']}],presets:[]}).fields[0];
  const plain=resolve({profile:'control-size'});
  const visual=resolve({profile:'control-size',visual:'control-size'});
  expect(visual).toEqual({...plain,visual:'control-size'});
  const inherited=resolve({profile:'control-size-inherit',visual:'control-size'});
  expect(inherited.options.slice(1)).toEqual(plain.options);
  expect(inherited.default).toBe('inherit');
  expect(()=>resolve({profile:'control-size',visual:'shape'})).toThrow('Invalid Studio visual choice');
  expect(()=>resolve({profile:'control-size',options:[]})).toThrow('Unexpected Studio profile override');
});

it('resolves shared root and member property profiles and prevents Tags and Media from redeclaring sizes', () => {
  const read = path=>JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;
  const badge=read('product/components/composition-primitives/badge/docs/studio.json');
  const chip=read('product/components/composition-primitives/chip/docs/studio.json');
  const group=read('product/components/composite-widgets/collection-selection/tag-group/docs/studio.json');
  const avatar=read('product/components/composition-primitives/avatar/docs/studio.json');
  for(const [config,reference] of [[badge,{contract:'geometry.badge-size'}],[group,{contract:'geometry.compact-chip-size'}],
      [chip,{contract:'geometry.compact-chip-size'}],[avatar,{contract:'geometry.identity-size'}]]) {
    expect(config.fields).toContainEqual({...reference,visual:'control-size'});
    expect(config.fields.some(field=>field.key==='size')).toBe(false);
    expect(resolveStudioConfiguration(config).fields.find(field=>field.key==='size')).toEqual(studioField('control-size'));
  }
  expect(chip.fields).toContainEqual({contract:'appearance.chip-tone'});
  expect(chip.fields).toContainEqual({contract:'appearance.chip-variant',visual:'pill-variant'});
  expect(chip.fields).toContainEqual({contract:'typography.chip-wrap'});
  expect(group.fields).toContainEqual({contract:'appearance.chip-tone'});
  expect(group.fields).toContainEqual({contract:'appearance.chip-variant',visual:'pill-variant'});
  expect(group.fields).toContainEqual({contract:'typography.chip-wrap'});
  for(const key of ['tone','variant','wrap']) {
    expect(resolveStudioConfiguration(chip).fields.find(field=>field.key===key)).toEqual(resolveStudioConfiguration(group).fields.find(field=>field.key===key));
  }
  const resolved=resolveStudioConfiguration(group);
  const tones=resolved.fields.find(field=>field.key==='tone').options;
  expect(resolved.fields.find(field=>field.key==='tags').itemFields.find(field=>field.key==='tone').options.slice(1)).toEqual(tones);
  expect(resolveStudioConfiguration(badge).fields.find(field=>field.key==='tone').options).toEqual(tones.slice(0,3));
});

it('all authored Studio configurations resolve and exact shared definitions are referenced, not copied', () => {
  const root = new URL('../../../product/',import.meta.url);
  const paths = readdirSync(root, { recursive: true })
    .map(path => path.replaceAll('\\', '/'))
    .filter(path => path.endsWith('/docs/studio.json') || path.endsWith('/studio/studio.json'));
  expect(paths.length).toBeGreaterThan(0);
  const signature = field=>JSON.stringify([field.kind,field.key,field.label,field.default,field.options?.map(option=>[option.value,option.label]),field.min,field.max,field.step,field.editor]);
  const profiles = studioFieldProfileNames().map(name=>[name,studioField(name)]);
  const matches = [], legacyReferences = [], duplicateLocal = new Map(), used = new Set();
  const sizes = studioField('control-size').options.map(option=>option.value);
  for (const path of paths) {
    const authored = JSON.parse(readFileSync(new URL(path,root),'utf8')).configuration;
    if (!authored) continue; // checked-in example-only Studio metadata
    const familyFile = new URL('../../studio/fields.json', new URL(path,root));
    const config = prepareStudioConfiguration(authored, existsSync(familyFile) ? readFamilyFields(familyFile, path) : {});
    expect(()=>resolveStudioConfiguration(config),path).not.toThrow();
    const inspect = (field,member=false) => {
      if (Object.hasOwn(field,'contract')) { used.add(propertyContractProfile(field.contract)); return; }
      if (field.profile) {
        legacyReferences.push(path+':'+field.profile+(member?' (member)':''));
        used.add(field.profile); return;
      }
      if (field.kind==='collection') { field.itemFields.forEach(item=>inspect(item,true)); return; }
      const location = path+':'+field.key+(member?' (member)':'');
      const existing = profiles.find(([,profile])=>!(member&&profile.visual)&&signature(profile)===signature(field));
      if (existing) matches.push(location+' -> '+existing[0]);
      if (field.kind==='choice'&&['size','fieldSize','tooltipSize'].includes(field.key)&&sizes.every(size=>field.options.some(option=>option.value===size))&&field.options.every(option=>[...sizes,'inherit','default'].includes(option.value))) matches.push(location+' -> shared size profile');
      const key=signature(field);
      const locations=duplicateLocal.get(key)??[];
      locations.push(location);
      duplicateLocal.set(key,locations);
    };
    config.fields.forEach(field=>inspect(field));
  }
  expect(legacyReferences).toEqual([]);
  expect(matches).toEqual([]);
  expect([...duplicateLocal.values()].filter(locations=>locations.length>1)).toEqual([]);
  // No unused profiles introduced just to disguise one-off field definitions.
  expect(studioFieldProfileNames().filter(name=>!used.has(name))).toEqual([]);
});

it('uses one size editor presentation for every supported size profile', () => {
  for (const name of ['control-size','control-size-inherit','control-size-default','field-size-inherit','tooltip-size']) {
    const field=studioField(name);
    expect(field.visual).toBe('control-size');
    for (const option of field.options) expect(studioSizePresentation(option.value)).toBeDefined();
    expect(field.options.filter(option=>['sm','md','lg'].includes(option.value))).toEqual(studioField('control-size').options);
  }
  expect(studioSizePresentation('inherit').short).toBe('Auto');
  expect(studioSizePresentation('default').short).toBe('Default');
  expect(studioSizePresentation('unknown')).toBeUndefined();
  expect(studioField('control-size').options.map(option=>option.value)).toEqual(['sm','md','lg']);
});

it('shares native image property definitions across Image and Avatar without inventing a public source mode prop', () => {
  const read=path=>JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;
  const image=resolveStudioConfiguration(prepareStudioConfiguration(read('product/components/media/image/studio/studio.json')));
  const avatar=resolveStudioConfiguration(read('product/components/composition-primitives/avatar/docs/studio.json'));
  for (const key of ['src','srcSet','sizes','loading','decoding']) expect(image.fields.find(field=>field.key===key)).toEqual(avatar.fields.find(field=>field.key===key));
  const source=fields=>fields.find(field=>field.key==='sourceMode');
  expect(source(image.fields).editor).toBe('select');
  expect(source(avatar.fields).editor).toBe('select');
  expect(source(avatar.fields).options.filter(option=>option.value!=='broken')).toEqual(source(image.fields).options);
  expect(image.fields.some(field=>['url','imageUrl','ratio','fit','position'].includes(field.key))).toBe(false);
});
