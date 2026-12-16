import { test } from 'vitest';
import assert from 'node:assert/strict';
import { defaultsFor, normalizeConfiguration, changeConfiguration, jsxText, configurationGroups, visibleConfigurationGroups, numericFieldBounds, numericFieldStep, bindStudioConfiguration } from './playground-config.mjs';

const fields = [
  { key: 'enabled', kind: 'boolean', default: false, label: 'Enabled' },
  { key: 'mode', kind: 'choice', default: 'a', label: 'Mode', options: [{ value: 'a' }, { value: 'b' }],
    available: config => config.enabled },
  { key: 'amount', kind: 'number', default: 2, label: 'Amount', min: 1, max: 5 },
];
test('defaults and invalid values normalize before preview and source', () => {
  assert.deepEqual(defaultsFor(fields), { enabled: false, mode: 'a', amount: 2 });
  assert.deepEqual(normalizeConfiguration(fields, { enabled: false, mode: 'b', amount: 100 }),
    { enabled: false, mode: 'a', amount: 5 });
  assert.deepEqual(normalizeConfiguration(fields, { enabled: 'false', mode: 'c', amount: NaN }),
    defaultsFor(fields));
});
test('resetting a controlling field clears incompatible state', () => {
  const active = changeConfiguration(fields, defaultsFor(fields), { enabled: true, mode: 'b' });
  assert.equal(active.mode, 'b');
  assert.equal(changeConfiguration(fields, active, { enabled: false }).mode, 'a');
});
test('authored text becomes a literal JSX expression', () => {
  assert.equal(jsxText('<Tag>{test}'), '{"<Tag>{test}"}');
});

test('configuration categories never silently omit or duplicate fields', () => {
  assert.deepEqual(configurationGroups(fields, [{ label: 'State', keys: ['enabled','mode'] }]), [
    { id:'group-0', label:'State', keys:['enabled','mode'] },
    { id:'other', label:'Other', keys:['amount'] },
  ]);
  assert.throws(() => configurationGroups(fields, [{label:'A',keys:['enabled']},{label:'B',keys:['enabled']}]), /Invalid inspector field/);
  assert.throws(() => configurationGroups(fields, [{label:'A',keys:['missing']}]), /Invalid inspector field/);
});

test('dependent page bounds constrain both inspector and generated usage', () => {
  const fields = [
    { key: 'total', kind: 'choice', default: '10', label: 'Total', options: [{ value: '5' }, { value: '10' }] },
    { key: 'page', kind: 'number', default: 2, label: 'Page', min: 1, max: 10, maxFor: config => Number(config.total), step: 1 },
  ];
  assert.deepEqual(normalizeConfiguration(fields, { total: '5', page: 9 }), { total: '5', page: 5 });
  assert.equal(changeConfiguration(fields, { total: '10', page: 9 }, { total: '5' }).page, 5);
  assert.equal(normalizeConfiguration(fields, { total: '10', page: 2.7 }).page, 3);
});

test('collection normalization preserves stable identities, order and scalar defaults', () => {
  const fields = [{kind:'collection',key:'items',label:'Items',minItems:2,maxItems:3,itemFields:[{kind:'text',key:'label',label:'Label',default:'New'},{kind:'boolean',key:'disabled',label:'Disabled',default:false}],default:[{id:'one',values:{label:'One',disabled:false}},{id:'two',values:{label:'Two',disabled:false}}]}];
  const initial = defaultsFor(fields);
  const updated = changeConfiguration(fields,initial,{items:[initial.items[1],{id:'one',values:{label:'Renamed',disabled:'wrong',extra:true}}]});
  assert.deepEqual(updated.items,[{id:'two',values:{label:'Two',disabled:false}},{id:'one',values:{label:'Renamed',disabled:false}}]);
  assert.deepEqual(initial.items,fields[0].default);
  assert.notEqual(initial.items,fields[0].default);
  assert.deepEqual(normalizeConfiguration(fields,{items:[initial.items[0],initial.items[0]]}),initial);
  assert.deepEqual(normalizeConfiguration(fields,{items:[initial.items[0]]}),initial);
  assert.deepEqual(normalizeConfiguration(fields,{items:[...initial.items,{id:'three',values:{}},{id:'four',values:{}}]}),initial);
  const portable = {fields};
  const rules = {items:{itemRules:{disabled:{available:item=>item.label!=='One',hideWhenUnavailable:true}}}};
  const bound = bindStudioConfiguration(portable,rules);
  const rebound = bindStudioConfiguration(JSON.parse(JSON.stringify(portable)),bound.configurationRules);
  assert.deepEqual(rebound.fields,bound.fields);
  assert.equal(portable.fields[0].itemFields[1].available,undefined);
  assert.equal(bound.fields[0].itemFields[1].hideWhenUnavailable,true);
  const changed = normalizeConfiguration(rebound.fields,{items:initial.items.map(item=>({...item,values:{...item.values,disabled:true}}))});
  assert.deepEqual(changed.items.map(item=>item.values.disabled),[false,true]);
  assert.throws(()=>bindStudioConfiguration(portable,{items:{itemRules:{missing:{available:()=>true}}}}),/Invalid Studio field rule: missing/);
  assert.throws(()=>bindStudioConfiguration(portable,{items:{itemRules:{label:{itemRules:{missing:{}}}}}}),/Invalid Studio field rule: label/);
});

test('recipe-local collection reconciliation sees normalized scalar mode and retains identity', () => {
  const fields=[{kind:'choice',key:'mode',label:'Mode',default:'single',options:[{value:'single'},{value:'multiple'}]},
    {kind:'collection',key:'items',label:'Items',minItems:1,maxItems:4,itemFields:[{kind:'boolean',key:'selected',label:'Selected',default:false}],default:[{id:'one',values:{selected:true}},{id:'two',values:{selected:true}}],normalizeItems:(items,config)=>config.mode==='multiple'?items:items.map((item,index)=>({...item,values:{selected:index===0&&item.values.selected}}))}];
  assert.deepEqual(normalizeConfiguration(fields,{}).items.map(item=>item.values.selected),[true,false]);
  assert.deepEqual(normalizeConfiguration(fields,{mode:'multiple'}).items.map(item=>item.values.selected),[true,true]);
});

test('dependent numeric lower and upper bounds are shared with editor and resolve in declared order', () => {
  const fields = [
    {key:'min',kind:'number',label:'Minimum',default:10,min:0,max:100},
    {key:'max',kind:'number',label:'Maximum',default:90,min:0,max:100,minFor:config=>Number(config.min)},
    {key:'size',kind:'number',label:'Size',default:50,min:0,max:100,step:1,minFor:config=>Number(config.min),maxFor:config=>Number(config.max)},
  ];
  const low = normalizeConfiguration(fields,{min:30,max:70,size:5});
  assert.deepEqual(low,{min:30,max:70,size:30});
  assert.deepEqual(numericFieldBounds(fields[2],low),{min:30,max:70});
  assert.deepEqual(changeConfiguration(fields,low,{size:99}),{min:30,max:70,size:70});
  assert.deepEqual(changeConfiguration(fields,low,{min:80}),{min:80,max:80,size:80});
  assert.deepEqual(numericFieldBounds({min:10,maxFor:()=>5},{}),{min:10,max:10});
  assert.throws(()=>bindStudioConfiguration({fields:[{key:'x',kind:'text'}]},{x:{minFor:()=>1}}),/Invalid Studio field rule/);
});

test('visible groups preserve authored order and omit empty or externally owned properties', () => {
  const fields = [
    {key:'mode',kind:'choice',label:'Mode',default:'basic'},
    {key:'alpha',kind:'text',label:'Alpha',default:''},
    {key:'beta',kind:'text',label:'Beta',default:''},
    {key:'advanced',kind:'boolean',label:'Advanced',default:false},
  ];
  const sections=[{label:'Mode',keys:['mode']},{label:'Content',keys:['beta','alpha']},{label:'Advanced',keys:['advanced']}];
  const groups=visibleConfigurationGroups(fields,sections,[fields[1],fields[2]]);
  assert.deepEqual(groups.map(group=>[group.label,group.keys]),[['Content',['beta','alpha']]]);
  assert.deepEqual(groups[0].items,[fields[2],fields[1]]);
  assert.deepEqual(visibleConfigurationGroups(fields,sections,[]),[]);
  assert.throws(()=>visibleConfigurationGroups(fields,[{label:'Invalid',keys:['missing']}],[]),/Invalid inspector field/);
});


test('explicit integer fields normalize before dependent bounds and inside collection members', () => {
  const fields = [
    {key:'count',kind:'number',label:'Count',default:4,min:0,max:999,step:1},
    {key:'current',kind:'number',label:'Current',default:1,min:0,maxFor:config=>Number(config.count),step:1},
    {key:'opacity',kind:'number',label:'Opacity',default:1,min:0,max:1,step:0.1},
    {key:'unconstrained',kind:'number',label:'Value',default:0},
    {key:'items',kind:'collection',label:'Items',minItems:1,maxItems:2,itemFields:[{key:'quantity',kind:'number',label:'Quantity',default:1,min:1,max:9,step:1}],default:[{id:'one',values:{quantity:1}}]},
  ];
  const next = normalizeConfiguration(fields,{count:3.6,current:8.9,opacity:0.4,unconstrained:2.75,items:[{id:'one',values:{quantity:2.7}}]});
  assert.deepEqual(next,{count:4,current:4,opacity:0.4,unconstrained:2.75,items:[{id:'one',values:{quantity:3}}]});
  assert.equal(changeConfiguration(fields,next,{count:-0.6}).count,0);
  assert.equal(changeConfiguration(fields,next,{count:1000.4}).count,999);
});

test('opt-in numeric policy follows normalized controlling fields without changing static step hints', () => {
  const configuration = bindStudioConfiguration({ fields: [
    { key: 'display', kind: 'boolean', label: 'Display', default: false },
    { key: 'precision', kind: 'choice', label: 'Precision', default: '1', options: [{value:'1'},{value:'0.5'}] },
    { key: 'score', kind: 'number', label: 'Score', default: 3, min: 0, max: 5, step: 0.5 },
    { key: 'opacity', kind: 'number', label: 'Opacity', default: 1, min: 0, max: 1, step: 0.1 },
  ] }, {
    precision: { available: c => !c.display },
    score: {
      stepFor: c => c.display ? 'any' : Number(c.precision),
      normalizeNumber: (value, c) => c.display ? value : Math.round(value / Number(c.precision)) * Number(c.precision),
    },
  });
  const fields = configuration.fields;
  const score = fields.find(field => field.key === 'score');
  const half = normalizeConfiguration(fields, { precision: '0.5', score: 3.25, opacity: 0.35 });
  assert.equal(half.score, 3.5);
  assert.equal(half.opacity, 0.35);
  assert.equal(numericFieldStep(score, half), 0.5);
  const display = changeConfiguration(fields, half, { display: true, score: 4.25 });
  assert.equal(display.precision, '1');
  assert.equal(display.score, 4.25);
  assert.equal(numericFieldStep(score, display), 'any');
  assert.equal(changeConfiguration(fields, display, { display: false }).score, 4);
  assert.throws(() => bindStudioConfiguration(configuration, { precision: { stepFor: () => 1 } }), /Invalid Studio field rule/);
  assert.throws(() => bindStudioConfiguration(configuration, { precision: { normalizeNumber: value => value } }), /Invalid Studio field rule/);
});

// Isolated queue pilot b: existing assertions unchanged; do not promote to main.
