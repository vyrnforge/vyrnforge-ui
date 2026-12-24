import { it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { makePaginationPlayground } from '../../src/react/features/developer-studio/recipes/PaginationPlayground.tsx';
import { makeAppShellPlayground } from '../../src/react/features/developer-studio/recipes/AppShellPlayground.tsx';
import { build } from 'esbuild';
import ts from 'typescript';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeConfiguration, defaultsFor, configurationGroups, bindStudioConfiguration } from '../../playground-config.mjs';
import { checkboxPlayground, radioPlayground, switchPlayground, sliderPlayground, ratingPlayground, tooltipPlayground, avatarPlayground, badgePlayground, chipPlayground, dividerPlayground, listPlayground, loadingPlayground, backdropPlayground, textFieldPlayground, sideNavPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';

import { compactStudioUnits, reviewUnits } from '../../src/react/features/developer-studio/review-admission.mjs';
import { productStudioUnits } from '../../src/react/features/developer-studio/product-recipes.ts';
import { iconEntries } from '../../src/react/features/icons/catalog.ts';
import * as adapters from '../../src/react/features/developer-studio/recipes/index.ts';
import { collectStudioRecipes, hasStudioRecipe, resolveStudioAdapter } from '../../src/react/features/developer-studio/recipe-registry.ts';
import { compileFrameworkDocumentation } from '../../build-support/framework-documentation.mjs';
import { paginationDefaults, pageWindow, validPageDraft, resultPageCount } from '../../../../product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx';

const productRecipes = new Map();
let studioPages;
function productRecipe(unit) {
  if (!productRecipes.has(unit)) {
    studioPages ??= compileFrameworkDocumentation('react').studioPages;
    const { current } = studioPages.find(page => page.current.unit === unit);
    const adapter = resolveStudioAdapter(unit === 'component:icon' ? { ...current, recipeInput: iconEntries } : current);
    expect(adapter, unit).not.toBeNull();
    productRecipes.set(unit, adapter);
  }
  return productRecipes.get(unit);
}

it('discovers workspaces from recipes and example patterns independently of dedicated review URLs', () => {
  const page = (unit, examples = []) => ({ current: { unit, examples } });
  const pages = [page('component:new-control'), page('pattern:actions', [{ id: 'basic' }]), page('component:no-preview')];
  const units = compactStudioUnits(pages, unit => unit === 'component:new-control');
  expect([...units]).toEqual(['component:new-control', 'pattern:actions']);
  expect(reviewUnits.has('component:new-control')).toBe(false);
});

it('Discovers every executable recipe by its declared product identity', () => {
  const registry = collectStudioRecipes(adapters);
  for (const [name, adapter] of Object.entries(adapters).filter(([name]) => name.endsWith('Playground'))) {
    expect(registry[adapter.recipeUnit], name).toBe(adapter);
    expect(hasStudioRecipe(adapter.recipeUnit)).toBe(true);
    expect(resolveStudioAdapter({unit: adapter.recipeUnit})).toBe(adapter);
  }
  for (const [id, adapter] of Object.entries(adapters.additionalGuidePlaygrounds)) {
    expect(registry['component:' + id]).toBe(adapter);
  }
  expect(hasStudioRecipe('component:app-shell')).toBe(true);
  expect(hasStudioRecipe('component:pagination')).toBe(true);
  const model = compileFrameworkDocumentation('react');
  for (const unit of [...Object.keys(registry), ...productStudioUnits, 'component:app-shell', 'component:pagination']) {
    expect(model.studioPages.find(page => page.current.unit === unit)?.current.configuration, unit).toBeTruthy();
  }
  expect(resolveStudioAdapter({unit:'component:unknown'})).toBeNull();
  const sample = { recipeUnit:'component:new-control', Preview() {}, source() {} };
  expect(collectStudioRecipes({newControlPlayground:sample})['component:new-control']).toBe(sample);
  expect(()=>collectStudioRecipes({firstPlayground:sample,secondPlayground:sample})).toThrow('Duplicate Studio recipe');
  expect(()=>collectStudioRecipes({missingIdentityPlayground:{Preview(){},source(){}}})).toThrow('Invalid Studio recipe identity');
  expect(()=>collectStudioRecipes({brokenPlayground:{recipeUnit:'component:broken'}})).toThrow('Invalid executable Studio recipe');
});

it('Binds portable configuration and retains recipe-local constraints for named Studios', () => {
  const model = compileFrameworkDocumentation('react');
  for (const [name, adapter] of Object.entries(adapters).filter(([name]) => name.endsWith('Playground'))) {
    const page = model.studioPages.find(entry => entry.current.unit === adapter.recipeUnit);
    expect(page?.current.configuration, name).toBeTruthy();
    const resolved = resolveStudioAdapter(page.current);
    expect(resolved.fields, name).toEqual(adapter.fields);
    expect(resolved.sections, name).toEqual(adapter.sections);
    expect(resolved.presets, name).toEqual(adapter.presets);
    expect(resolved.Preview).toBe(adapter.Preview);
    expect(resolved.source).toBe(adapter.source);
  }
  const button = resolveStudioAdapter(model.studioPages.find(page => page.current.unit === 'component:button').current);
  const field = button.fields.find(entry => entry.key === 'fabVariant');
  expect(field.available({presentation:'button'})).toBe(false);
  expect(field.available({presentation:'fab'})).toBe(true);
});

it('All additional recipes consume the same portable configuration as the compiler', () => {
  const model = compileFrameworkDocumentation('react');
  for (const [id, adapter] of Object.entries(adapters.additionalGuidePlaygrounds)) {
    const page = model.studioPages.find(entry => entry.current.unit === 'component:' + id);
    expect(page?.current.configuration, id).toBeTruthy();
    const configuration = page.current.configuration;
    const bound = bindStudioConfiguration(configuration, adapter.configurationRules);
    expect({ fields: bound.fields, sections: bound.sections, presets: bound.presets }, id).toEqual({ fields: adapter.fields, sections: adapter.sections, presets: adapter.presets });
    const resolved = resolveStudioAdapter(page.current);
    expect(resolved.fields, id).toEqual(bound.fields);
    expect(resolved.Preview).toBe(adapter.Preview);
    expect(resolved.source).toBe(adapter.source);
    expect(defaultsFor(resolved.fields)).toEqual(defaultsFor(adapter.fields));
    for (const preset of configuration.presets) {
      const config = normalizeConfiguration(resolved.fields, { ...defaultsFor(resolved.fields), ...preset.values });
      expect(resolved.source(config)).toContain('@vyrnforge/react');
    }
  }
});

it('Accordion Studio binds collapsible only to single-open mode', () => {
  const model = compileFrameworkDocumentation('react');
  const adapter = resolveStudioAdapter(model.studioPages.find(page => page.current.unit === 'component:accordion').current);
  const field = adapter.fields.find(entry => entry.key === 'collapsible');
  expect(field.hideWhenUnavailable).toBe(true);
  expect(field.available({ mode: 'single' })).toBe(true);
  expect(field.available({ mode: 'multiple' })).toBe(false);
  const defaults = defaultsFor(adapter.fields);
  expect(adapter.source({ ...defaults, mode: 'single', collapsible: true })).toContain('collapsible');
  expect(adapter.source({ ...defaults, mode: 'multiple', collapsible: true })).not.toContain('collapsible');
});

it('Pagination Studio uses the example defaults and bounds very large page windows', async () => {
  const source = await readFile(new URL('../../../../product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx', import.meta.url), 'utf8');
  const adapter = makePaginationPlayground(source);
  expect(defaultsFor(adapter.fields)).toEqual(paginationDefaults);
  expect(pageWindow(120, 50, 1, true)).toEqual([1, 49, 50, 51, 120]);
  expect(adapter.presets).toHaveLength(5);
  expect(resultPageCount({ total: 120, itemCount: 101, pageSize: '25' })).toBe(5);
  expect(resultPageCount({ total: 120, itemCount: 0, pageSize: '25' })).toBe(1);
  for (const value of ['', '1', '120']) expect(validPageDraft(value, 120)).toBe(true);
  for (const value of ['0', '-1', '121', '1,2', '1.2', '1e2', 'abc']) expect(validPageDraft(value, 120)).toBe(false);
  expect(source).not.toContain('PopoverTrigger');
  expect(pageWindow(1000000, 500000, 2, false)).toEqual([1, 499998, 499999, 500000, 500001, 500002, 1000000]);
  expect(pageWindow(5, 3, 1, false)).toEqual([1, 2, 3, 4, 5]);
  expect(pageWindow(1, 1, 2, true)).toEqual([1]);
  expect(normalizeConfiguration(adapter.fields, { ...paginationDefaults, total: 10000, windowed: false }).windowed).toBe(true);
});

it('All existing Studio adapters have valid group and preset metadata without orphaned fields', () => {
  const entries = Object.entries(adapters).filter(([name]) => name.endsWith('Playground'));
  for (const unit of productStudioUnits) {
    entries.push([unit, productRecipe(unit)]);
  }
  expect(entries.length).toBeGreaterThan(0);
  for (const [name, adapter] of entries) {
    expect(adapter.studio, name).toBe(true);
    const groups = configurationGroups(adapter.fields, adapter.sections);
    expect(groups.flatMap(group => group.keys).sort()).toEqual(adapter.fields.map(field => field.key).sort());
    expect(groups.some(group => group.id === 'other')).toBe(false);
    expect(adapter.source(normalizeConfiguration(adapter.fields, defaultsFor(adapter.fields))), name).toContain('@vyrnforge/react');
    expect(Array.isArray(adapter.presets), name).toBe(true);
    expect(new Set(adapter.presets.map(preset => preset.label)).size).toBe(adapter.presets.length);
    for (const scenario of adapter.presets) {
      for (const key of Object.keys(scenario.values)) expect(adapter.fields.some(field => field.key === key)).toBe(true);
      const config = normalizeConfiguration(adapter.fields, { ...defaultsFor(adapter.fields), ...scenario.values });
      expect(adapter.source(config)).toContain('@vyrnforge/react');
    }
  }
});

it('Generated playground examples typecheck and bundle against installed public entrypoints', async () => {
  const root = fileURLToPath(new URL('../../../../', import.meta.url));
  const buttonPlayground = productRecipe('component:button');
  const textPlayground = productRecipe('component:text');
  const imagePlayground = productRecipe('component:image');
  const togglePlayground = productRecipe('component:toggle-button');
  const splitButtonPlayground = productRecipe('component:split-button');
  const workspaceSource = await readFile(path.join(root, 'product/components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx'), 'utf8');
  const workspaceCss = await readFile(path.join(root, 'product/components/application-structures/app-shell/examples/adaptive-workspace/example.css'), 'utf8');
  const appShell = makeAppShellPlayground({ source: workspaceSource, styleSource: workspaceCss });
  const pagination = makePaginationPlayground(await readFile(path.join(root, 'product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx'), 'utf8'));
  const scenarios = [
    [pagination, {}], ...pagination.presets.map(preset => [pagination, preset.values]),
    [pagination, { total: 1000000, page: 500000, windowed: false }],
    [pagination, { jump: 'static', appearance: 'outlined', navigation: 'text', firstLast: true }],
    [pagination, { total: 5, page: 2, windowed: false, presentation: 'numbered', boundaries: 'omit' }],
    [appShell, {}], [appShell, { navigation:'bottom',header:false,footer:false }], [appShell,{railSide:'end',railWidth:'18rem',gap:'1rem',mobileBelow:40,expandedFrom:60}], [appShell,{navigation:'none',scroll:'flow',headerLabel:'<Team>{x}'}],
    ...['tabsPlayground', 'menuPlayground', 'menubarPlayground', 'contextMenuPlayground'].flatMap(name => {
      const adapter = adapters[name];
      return [[adapter, {}], ...adapter.presets.map(preset => [adapter, preset.values])];
    }),
    [sideNavPlayground, {}], [sideNavPlayground, { variant: 'filled', size: 'lg', orientation: 'horizontal', current: 'settings' }], [sideNavPlayground, { collapsed: true, current: 'projects' }], [sideNavPlayground, { artwork: false }], [sideNavPlayground, { layout: 'bottom', current: 'settings' }],
    ...sideNavPlayground.presets.filter(preset => ['Grouped destinations', 'Expandable branch', 'Controlled branch'].includes(preset.label)).map(preset => [sideNavPlayground, preset.values]),
    [switchPlayground, {}], [switchPlayground, { size: "lg", shape: "rounded", variant: "outlined", artwork: "moon / sun", customGeometry: true, trackWidth: 60 }], [switchPlayground, { visibleLabel: false, artwork: "state labels", loading: true }],
    [ratingPlayground, {}], [ratingPlayground, { precision: '0.5', value: 3.5, artwork: 'heart', clearable: true, controlled: true }], [ratingPlayground, { readOnly: true, value: 4.5 }],
    [tooltipPlayground, {}], [tooltipPlayground, { placement: 'bottom-start', openDelay: '0' }], [sliderPlayground, {}], [sliderPlayground, { invalid: true }], [sliderPlayground, { invalid: true, controlled: true, label: '<Volume>{x}' }], [sliderPlayground, { size: 'lg', orientation: 'vertical', marks: 'labels', tooltipDisplay: 'always', tooltipArrow: true, tooltipPlacement: 'bottom', tooltipSize: 'lg', percent: true, controlled: true }],
    [adapters.autocompletePlayground, {}], [adapters.autocompletePlayground, { textAlign:'end', prefix:'Region:', suffix:'ISO', initial:'id', selectedArtwork:true, disabledOption:true }],
    [adapters.autocompletePlayground, { multiple:true, selectedArtwork:true, initial:'id' }],
    [adapters.dialogPlayground, {}], [adapters.dialogPlayground, { initialFocus:'content', preventIncidentalDismissal:true, longContent:true, backdropDismiss:true }],
    [adapters.drawerPlayground, { initialFocus:'content', preventIncidentalDismissal:true, header:false, footer:false }],
    [productRecipe('pattern:button-group'), {}], [productRecipe('pattern:button-group'), { artwork:'icon only', spacing:'separate' }],
    [productRecipe('component:toggle-group'), {}], [productRecipe('component:toggle-group'), { controlled:true, requiredSelection:true }],
    [productRecipe('component:toggle-group'), { controlled:true }], [productRecipe('component:toggle-group'), { controlled:true, type:'multiple', artwork:'icon' }],
    [splitButtonPlayground, {}], [splitButtonPlayground,{nativeType:'reset',artwork:'icon',trailing:true}],
    [splitButtonPlayground,{nativeType:'submit',artwork:'icon only'}],
    [productRecipe('pattern:button-group'), { orientation:'vertical', items:[{id:'edit',values:{label:'<Edit>{x}',kind:'button',icon:'edit',disabled:false}},{id:'mark',values:{label:'Mark',kind:'toggle',icon:'bookmark',disabled:false}}], groupName:'A "group"' }],
    [buttonPlayground, {}], [buttonPlayground, { variant: 'secondary', size: 'lg', loading: true, disabled: true, label: '<Save>{x}' }],
    [checkboxPlayground, { selection: 'mixed', required: true }], [checkboxPlayground, { presentation: 'standalone' }], [checkboxPlayground, { presentation: 'icon label' }], [checkboxPlayground, { presentation: 'label and description', selection: 'mixed' }], [radioPlayground, { selection: 'express' }], [radioPlayground, { size: 'lg', selection: 'none', orientation: 'horizontal', invalid: true, required: true }], [radioPlayground, { presentation: 'label and description', size: 'sm' }], [radioPlayground, { presentation: 'icon label' }],
    [avatarPlayground, { appearance: 'icon', decorative: true, size: 'lg', shape: 'square' }],
    [avatarPlayground, { appearance:'image',sourceMode:'custom',src:'/assets/avatar.webp',srcSet:'/assets/avatar.webp 1x, /assets/avatar-2x.webp 2x',loading:'lazy',decoding:'async' }], [avatarPlayground, { initials: 'VF' }], [avatarPlayground, { mode:'group',size:'lg',shape:'square',spacing:'md' }],
    [textPlayground,{tone:'onAccent',as:'figcaption'}], [textPlayground,{tone:'subtle',as:'abbr',abbreviationTitle:'Application programming interface'}], [textPlayground,{tone:'inherit',as:'time',dateTime:'2026-12-15'}],
    [imagePlayground, {}], [imagePlayground, {aspectRatio:'1 / 1',objectFit:'cover',objectPosition:'right',width:240}], [imagePlayground, {decorative:true,sourceMode:'custom',src:'/assets/sample.webp',srcSet:'/assets/sample.webp 320w, /assets/large.webp 640w',sizes:'320px',loading:'lazy',decoding:'async'}], [badgePlayground, { presentation: 'dot', tone: 'danger' }],
    [badgePlayground, { count: 127, max: 50, placement: 'top-start', showZero: true }],
    [chipPlayground, {}], [chipPlayground, { mode: 'action', leadingArtwork: 'avatar', size: 'sm' }],
    [chipPlayground, { mode: 'selectable', selected: true, leadingArtwork: 'icon', trailingArtwork: true, removable: true, customRemove: true }],
    [chipPlayground, { mode: 'link', trailingArtwork: true, removable: true, wrap: true }],
    [adapters.additionalGuidePlaygrounds['tag-group'], {}],
    [adapters.additionalGuidePlaygrounds['tag-group'], { removable:false, variant:'outlined', size:'lg', gap:'md', tags:[{id:'a',values:{label:'<Team>{x}',tone:'success'}},{id:'b',values:{label:'Review',tone:'inherit'}}] }],
    [adapters.additionalGuidePlaygrounds['tag-group'], { tags:[] }],
    [buttonPlayground, { iconOnly: true }], [buttonPlayground, {presentation:'fab',extended:true,ariaDisabled:true,placement:'bottom-end'}], [togglePlayground, { artwork: 'icon only', pressed: true }], [togglePlayground,{artwork:'icon',trailing:true,nativeType:'reset',ownership:'uncontrolled'}], [togglePlayground,{nativeType:'submit'}],
    [dividerPlayground, { orientation: 'vertical', textDirection: 'bottom-to-top', textAlign: 'end' }],
    [listPlayground, { as: 'ol', variant: 'divided', marker: 'auto', gutter: 'lg', dividerInset: 'gutter' }],
    [loadingPlayground, {}], [loadingPlayground, { presentation: 'progress', value: 72 }],
    [loadingPlayground, { presentation: 'placeholder', shape: 'circle' }], [loadingPlayground, { presentation: 'custom' }],
    [backdropPlayground, {}], [backdropPlayground, { hidden: true, opacity: 0.5 }],
    [productRecipe('component:input'), { type: 'email', required: true }],
    [productRecipe('component:input'), { fieldSize: 'lg', initial: 'A & B', invalid: true, label: 'Name <required>' }],
    [productRecipe('component:textarea'), { rows: '5', invalid: true }],
    [productRecipe('component:textarea'), { autosize: true, minRows: '2', maxRows: '8', fullWidth: true }],
    [textFieldPlayground, {}], [textFieldPlayground, { editingMode: 'autosize', fieldSize: 'lg', error: 'Try again' }],
    [textFieldPlayground, { leadingIcon: true, prefix: '$', variant: 'filled', fullWidth: true }],
    [textFieldPlayground, { variant: 'underlined', labelPlacement: 'floating' }],
    [textFieldPlayground, { variant: 'outlined', labelPlacement: 'outside' }],
  ];
  const generated = new Map(scenarios.map(([adapter, patch], index) => [
    path.join(root, 'apps/docs', 'generated-playground-' + index + '.tsx'),
    adapter.source(normalizeConfiguration(adapter.fields, { ...defaultsFor(adapter.fields), ...patch })),
  ]));
  const options = { noEmit: true, strict: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, esModuleInterop: true };
  const host = ts.createCompilerHost(options);
  const lookup = name => generated.get(path.normalize(name));
  const read = host.readFile.bind(host);
  const exists = host.fileExists.bind(host);
  const get = host.getSourceFile.bind(host);
  host.fileExists = name => lookup(name) !== undefined || exists(name);
  host.readFile = name => lookup(name) ?? read(name);
  host.getSourceFile = (name, version, ...args) => lookup(name) !== undefined
    ? ts.createSourceFile(name, lookup(name), version, true, ts.ScriptKind.TSX)
    : get(name, version, ...args);
  const program = ts.createProgram([...generated.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  expect(diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))).toEqual([]);
  // Prove the displayed imports alone resolve browser wrappers and extract canonical component CSS.
  for (const [name, source] of generated) {
    expect(source).not.toContain('@vyrnforge/web/styles');
    const output = await build({ stdin: { contents: source, sourcefile: name, resolveDir: root, loader: 'tsx' },
      bundle: true, write: false, metafile: true, platform: 'browser', format: 'esm', jsx: 'automatic',
      outdir: path.join(root, 'dist', 'playground-source-check'), logLevel: 'silent' });
    expect(output.outputFiles.some(file => file.path.endsWith('.js'))).toBe(true);
    const css = output.outputFiles.find(file => file.path.endsWith('.css'));
    expect(css?.text).toBeTruthy();
    const componentImports = [...source.matchAll(/(?:from|import) '@vyrnforge\/react\/([a-z-]+)'/g)].map(match => match[1]);
    expect(componentImports.length).toBeGreaterThan(0);
    for (const component of componentImports) {
      expect(Object.keys(output.metafile.inputs).some(input => input.endsWith('/components/' + component + '/browser.js'))).toBe(true);
      expect(Object.keys(output.metafile.inputs).some(input => input.endsWith('/components/' + component + '/' + component + '.css'))).toBe(true);
    }
    expect(css.text).not.toMatch(/@layer\s+vyrnforge\.reset\s*\{/);
  }
}, 90_000);


it('Button Group generates the same real composition without fixture bootstrap or invented APIs', () => {
  const recipe = productRecipe('pattern:button-group');
  const source = values => recipe.source(normalizeConfiguration(recipe.fields, values));
  expect(source({})).toContain('data-vf-button-group=""');
  expect(source({})).not.toContain('createRoot');
  expect(source({})).not.toContain('<ButtonGroup');
  expect(source({ orientation:'vertical' })).toContain('data-vf-button-group-orientation="vertical"');
  expect(source({ spacing:'separate' })).not.toContain('data-vf-button-group');
  const items = defaultsFor(recipe.fields).items;
  expect(source({ items:items.slice(0,2) })).not.toContain('ToggleButton');
  expect(source({ items:items.map(item => ({...item,values:{...item.values,kind:'toggle'}})) })).toContain('<ToggleButton');
  expect(source({ items:[items[1],items[0]] }).indexOf('>Copy</Button>')).toBeLessThan(source({ items:[items[1],items[0]] }).indexOf('>Edit</Button>'));
  expect(source({ artwork:'icon only' })).toContain('aria-label="Edit"');
});

it('ToggleGroup reconciles selection and resolves duplicate or blank item values in source', () => {
  const recipe=productRecipe('component:toggle-group');
  const items=defaultsFor(recipe.fields).items.map(item=>({...item,values:{...item.values,selected:true,value:'same'}}));
  const single=normalizeConfiguration(recipe.fields,{type:'single',items});
  expect(single.items.map(item=>item.values.selected)).toEqual([true,false,false]);
  const multiple=normalizeConfiguration(recipe.fields,{type:'multiple',items});
  const source=recipe.source(multiple);
  expect(source).toContain('defaultValue={["same","week","month"]}');
  const controlled=recipe.source(normalizeConfiguration(recipe.fields,{...multiple,controlled:true}));
  expect(controlled).toContain('useState<string[]>(["same","week","month"])');
  expect(controlled).toContain('value={value}');
  expect(controlled).toContain('onValueChange={setValue}');
  expect(controlled).not.toContain('defaultValue=');
  const noSelection=defaultsFor(recipe.fields).items.map((item,index)=>({...item,values:{...item.values,selected:false,ariaDisabled:index===0,disabled:index===2}}));
  const required=normalizeConfiguration(recipe.fields,{type:'single',controlled:true,requiredSelection:true,items:noSelection});
  expect(required.items.map(item=>item.values.selected)).toEqual([false,true,false]);
  const requiredCode=recipe.source(required);
  expect(requiredCode).toContain('useState<string>("week")');
  expect(requiredCode).toContain('onValueChange={next => { if (next) setValue(next); }}');
  expect(requiredCode).toContain('aria-disabled={true}');
  expect(requiredCode).not.toContain('requiredSelection=');
  expect(normalizeConfiguration(recipe.fields,{...required,controlled:false}).requiredSelection).toBe(false);
  expect(normalizeConfiguration(recipe.fields,{...required,type:'multiple'}).requiredSelection).toBe(false);
  expect(source).toContain('value="week"');
  expect(recipe.source(normalizeConfiguration(recipe.fields,{...multiple,items:multiple.items.slice(1)}))).toContain('defaultValue={["same","month"]}');
});

it('group Size uses the existing CSS scope rather than a fictitious typed prop', () => {
  for (const recipe of [productRecipe('component:toggle-group'), adapters.additionalGuidePlaygrounds['segmented-control']]) {
    const source = size => recipe.source(normalizeConfiguration(recipe.fields, {...defaultsFor(recipe.fields), size}));
    expect(source('inherit')).not.toContain('data-vf-control-size');
    for (const size of ['sm','md','lg']) expect(source(size)).toContain('data-vf-control-size="'+size+'"');
    expect(source('lg')).not.toMatch(/<(ToggleGroupRoot|SegmentedControlRoot)[^>]*\ssize=/);
  }
});

it('Button Group exposes action emphasis only where a real Button member consumes it', () => {
  const recipe = productRecipe('pattern:button-group');
  const variant = recipe.fields.find(field=>field.key==='variant');
  const defaults = defaultsFor(recipe.fields);
  const toggles = defaults.items.map(item=>({...item,values:{...item.values,kind:'toggle'}}));
  const allToggle = normalizeConfiguration(recipe.fields,{...defaults,items:toggles,variant:'ghost'});
  expect(variant.hideWhenUnavailable).toBe(true);
  expect(variant.available(allToggle)).toBe(false);
  expect(allToggle.variant).toBe('secondary');
  expect(recipe.source(allToggle)).not.toMatch(/<ToggleButton\b[^>]*\bvariant=/);
  const mixed = normalizeConfiguration(recipe.fields,{...defaults,items:[defaults.items[0],...toggles.slice(1)],variant:'ghost'});
  expect(variant.available(mixed)).toBe(true);
  expect(recipe.source(mixed)).toMatch(/<Button\b[^>]*\bvariant="ghost"/);
  expect(recipe.source(mixed)).not.toMatch(/<ToggleButton\b[^>]*\bvariant=/);
  const members=defaults.items.map((item,index)=>({...item,values:{...item.values,kind:index===1?'toggle':'button',loading:true,initialPressed:true}}));
  const state=normalizeConfiguration(recipe.fields,{...defaults,items:members});
  expect(state.items.map(item=>[item.values.loading,item.values.initialPressed])).toEqual([[true,false],[false,true],[true,false]]);
  const code=recipe.source(state);
  expect(code).toMatch(/<Button\b[^>]*\bloading/);
  expect(code).toMatch(/<ToggleButton\b[^>]*\bdefaultPressed/);
  expect(code).not.toMatch(/<ToggleButton\b[^>]*\bloading/);
  expect(code).not.toMatch(/<Button\b[^>]*\bdefaultPressed/);
});

it('uniform groups discard unauthored member sizes and generate only the group-selected size', () => {
  for (const [recipe, key, extra] of [
    [productRecipe('pattern:button-group'), 'items', {}],
    [productRecipe('component:toggle-group'), 'items', {}],
    [adapters.avatarPlayground, 'members', {mode:'group'}],
    [adapters.additionalGuidePlaygrounds['tag-group'], 'tags', {}],
  ]) {
    const defaults = defaultsFor(recipe.fields);
    const injected = defaults[key].map((item,index)=>({...item,values:{...item.values,size:index===0?'sm':'md'}}));
    const config = normalizeConfiguration(recipe.fields,{...defaults,...extra,[key]:injected,size:'lg'});
    const expected = normalizeConfiguration(recipe.fields,{...defaults,...extra,size:'lg'});
    expect(config[key]).toEqual(expected[key]);
    const source = recipe.source(config);
    expect(source).toBe(recipe.source(expected));
    if (recipe === productRecipe('component:toggle-group')) {
      expect(source).toContain('data-vf-control-size="lg"');
      expect(source).not.toContain('data-vf-size=');
    } else {
      expect(source).toContain('size="lg"');
    }
    if (recipe === productRecipe('pattern:button-group')) {
      expect([...source.matchAll(/<(?:Button|ToggleButton)\b[^>]*\bsize="lg"/g)]).toHaveLength(config[key].length);
    }
  }
});

it('Switch shared color choices generate the actual color prop, not tone or a fabricated variant', () => {
  for (const color of ['success','warning','info','danger']) {
    const source=switchPlayground.source(normalizeConfiguration(switchPlayground.fields,{color}));
    expect(source).toContain('color="'+color+'"');
    expect(source).not.toContain('tone=');
  }
  const defaults=switchPlayground.source(normalizeConfiguration(switchPlayground.fields,{color:'neutral'}));
  expect(defaults).not.toContain('color=');
});

it('Tabs direction belongs to preview environment rather than authored specimen configuration', () => {
  const recipe=adapters.tabsPlayground;
  expect(recipe.fields.some(field=>field.key==='direction')).toBe(false);
  expect(recipe.presets.some(preset=>Object.hasOwn(preset.values,'direction'))).toBe(false);
  const normal=normalizeConfiguration(recipe.fields,{});
  const stale=normalizeConfiguration(recipe.fields,{direction:'rtl'});
  expect(stale).toEqual(normal);
  expect(recipe.source(stale)).toBe(recipe.source(normal));
  expect(recipe.source(normal)).not.toMatch(/<TabsRoot\b[^>]*\bdir=/);
});

it('TextField editing modes are exclusive and emit only applicable public props', () => {
  const recipe=textFieldPlayground;
  expect(recipe.fields.filter(field=>['multiline','autosize','editingMode'].includes(field.key)).map(field=>field.key)).toEqual(['editingMode']);
  const patch={type:'password',rows:'5',minRows:'2',maxRows:'8',resize:'both'};
  const single=normalizeConfiguration(recipe.fields,{...patch,editingMode:'single'});
  const multiline=normalizeConfiguration(recipe.fields,{...patch,editingMode:'multiline'});
  const autosize=normalizeConfiguration(recipe.fields,{...patch,editingMode:'autosize'});
  const visible=config=>recipe.fields.filter(field=>!field.available||field.available(config)).map(field=>field.key);
  expect(visible(single)).toContain('type');
  expect(visible(single)).not.toContain('resize');
  expect(visible(multiline)).toContain('rows');
  expect(visible(multiline)).not.toContain('minRows');
  expect(visible(autosize)).toContain('minRows');
  expect(visible(autosize)).not.toContain('rows');
  const singleSource=recipe.source(single);
  expect(singleSource).toContain('type="password"');
  expect(singleSource).not.toMatch(/\b(?:multiline|autosize|rows|resize|minRows|maxRows)\b/);
  const fixedSource=recipe.source(multiline);
  expect(fixedSource).toContain('multiline');
  expect(fixedSource).toContain('rows={5}');
  expect(fixedSource).toContain('resize="both"');
  expect(fixedSource).not.toMatch(/\b(?:type|autosize|minRows|maxRows)=/);
  const autoSource=recipe.source(autosize);
  expect(autoSource).toContain('autosize');
  expect(autoSource).toContain('minRows={2}');
  expect(autoSource).toContain('maxRows={8}');
  expect(autoSource).not.toMatch(/\b(?:type|rows)=|\bmultiline\b/);
  expect(single.rows).toBe('3');
  expect(multiline.type).toBe('text');
  expect(autosize.rows).toBe('3');
});

it('Listbox and MultiSelect share specimen selection and option disable controls without conflating root disabled state', () => {
  const listbox = adapters.additionalGuidePlaygrounds.listbox;
  const multi = adapters.additionalGuidePlaygrounds['multi-select'];
  for (const key of ['selected', 'disableOption']) {
    expect(listbox.fields.find(field => field.key === key)).toEqual(multi.fields.find(field => field.key === key));
  }
  expect(listbox.fields.some(field => field.key === 'disabled')).toBe(false);
  expect(multi.fields.find(field => field.key === 'disabled')).toMatchObject({kind:'boolean',label:'Disabled',default:false});
  for (const mode of ['single','multiple']) {
    const config = normalizeConfiguration(listbox.fields,{...defaultsFor(listbox.fields),mode,selected:'React, Angular',disableOption:true});
    const preview = listbox.Preview({config,update(){}});
    expect(preview.props.value).toEqual(mode === 'single' ? 'React' : ['React','Angular']);
    expect(preview.props.disabled).toBeUndefined();
    expect(preview.props.children.find(option => option.props.value === 'Vue').props.disabled).toBe(true);
    expect(listbox.source(config)).toMatch(/<ListboxOption[^>]*value="Vue"[^>]*disabled/);
  }
  const config = normalizeConfiguration(multi.fields,{...defaultsFor(multi.fields),selected:'React, Angular',disableOption:true,disabled:false});
  const preview = multi.Preview({config,update(){}});
  expect(preview.props.value).toEqual(['React','Angular']);
  expect(preview.props.disabled).toBe(false);
  expect(preview.props.children[1].props.children.find(option => option.props.value === 'Vue').props.disabled).toBe(true);
  expect(multi.source(config)).toMatch(/<MultiSelectOption[^>]*value="Vue"[^>]*disabled/);
  expect(multi.source(config)).not.toMatch(/<MultiSelectRoot[^>]*disabled/);
  expect(multi.source({...config,disableOption:false,disabled:true})).toMatch(/<MultiSelectRoot[^>]*disabled/);
});

it('shares numeric bounds and exposes real RangeSlider bounds and endpoint names without invented size or any step', () => {
  const interval = adapters.additionalGuidePlaygrounds['range-slider'];
  for (const key of ['min','max']) expect(interval.fields.find(field=>field.key===key)).toEqual(sliderPlayground.fields.find(field=>field.key===key));
  expect(interval.fields.some(field=>field.key==='size'||field.key==='orientation')).toBe(false);
  expect(interval.fields.find(field=>field.key==='step').options.map(option=>option.value)).toEqual(['1','5','10']);
  const config=normalizeConfiguration(interval.fields,{...defaultsFor(interval.fields),min:-20,max:50,start:-10,end:30,startLabel:'Lower temperature',endLabel:'Upper temperature'});
  const preview=interval.Preview({config,update(){}});
  expect(preview.props).toMatchObject({min:-20,max:50,value:[-10,30],step:5,startLabel:'Lower temperature',endLabel:'Upper temperature'});
  const source=interval.source(config);
  for(const value of ['min={-20}','max={50}','defaultValue={[-10,30]}','step={5}','startLabel="Lower temperature"','endLabel="Upper temperature"']) expect(source).toContain(value);
  const names=interval.Preview({config:{...config,startLabel:'Range',endLabel:'Range'},update(){}}).props;
  expect(names.startLabel).not.toBe(names.endLabel);
});

it('Dialog and Drawer share real focus and dismiss-request composition without new runtime props', () => {
  const adaptersUnderTest=[adapters.dialogPlayground,adapters.drawerPlayground];
  for(const key of ['initialFocus','preventIncidentalDismissal']) {
    expect(adaptersUnderTest[0].fields.find(field=>field.key===key)).toEqual(adaptersUnderTest[1].fields.find(field=>field.key===key));
    expect(adapters.alertDialogPlayground.fields.some(field=>field.key===key)).toBe(false);
  }
  for (const adapter of adaptersUnderTest) {
    const source=values=>adapter.source(normalizeConfiguration(adapter.fields,{...defaultsFor(adapter.fields),...values}));
    expect(source({})).not.toMatch(/initialFocusRef|onDismissRequest/);
    const active=source({initialFocus:'content',preventIncidentalDismissal:true});
    expect(active).toContain('initialFocusRef={contentRef}');
    expect(active).toContain('ref={contentRef} tabIndex={-1}');
    expect(active).toContain("request.reason !== 'close-control'");
    expect(active).toContain('request.preventDefault()');
  }
});

it('Slider generated validation includes the associated visible message only when invalid', () => {
  const source = values => sliderPlayground.source(normalizeConfiguration(sliderPlayground.fields, {...defaultsFor(sliderPlayground.fields), ...values}));
  for (const controlled of [false,true]) {
    const invalid=source({invalid:true,controlled});
    expect(invalid).toContain('aria-invalid="true"');
    expect(invalid).toContain('aria-describedby={errorId}');
    expect(invalid).toContain('const errorId = useId();');
    expect(invalid).toContain('id={errorId}');
    expect(invalid).toContain('Choose a permitted value.');
  }
  expect(source({invalid:false})).not.toMatch(/aria-invalid|aria-describedby|errorId|Choose a permitted value/);
});

it('hides inactive tooltip and read-only rating properties and resets them before generating usage', () => {
  const tooltipKeys=['tooltipPlacement','tooltipSize','tooltipArrow','percent'];
  const selected={...defaultsFor(sliderPlayground.fields),tooltipDisplay:'always',tooltipPlacement:'bottom',tooltipSize:'lg',tooltipArrow:true,percent:true};
  const enabled=normalizeConfiguration(sliderPlayground.fields,selected);
  const off=normalizeConfiguration(sliderPlayground.fields,{...selected,tooltipDisplay:'off'});
  for(const key of tooltipKeys){
    const field=sliderPlayground.fields.find(f=>f.key===key);
    expect(field.hideWhenUnavailable).toBe(true);
    expect(field.available(enabled)).toBe(true);
    expect(field.available(off)).toBe(false);
    expect(off[key]).toEqual(field.default);
  }
  expect(sliderPlayground.source(off)).not.toMatch(/\btooltip(?:=|\s)/);
  expect(sliderPlayground.source(enabled)).toContain('arrow: true');
  const rating=normalizeConfiguration(ratingPlayground.fields,{...defaultsFor(ratingPlayground.fields),readOnly:true,precision:'0.5',disabled:true,clearable:true,controlled:true,value:4.5});
  for(const key of ['precision','disabled','clearable','controlled']){
    const field=ratingPlayground.fields.find(f=>f.key===key);
    expect(field.hideWhenUnavailable).toBe(true);
    expect(field.available(rating)).toBe(false);
    expect(rating[key]).toEqual(field.default);
  }
  expect(ratingPlayground.source(rating)).toContain('value={4.5}');
  expect(ratingPlayground.source(rating)).not.toMatch(/\b(?:precision|disabled|clearable|onValueChange)(?:=|\s)/);
});

it('shows OTP group and marker properties only for the applicable managed slot layout', () => {
  const otp=adapters.additionalGuidePlaygrounds['otp-field'];
  const defaults=defaultsFor(otp.fields);
  const fields=Object.fromEntries(otp.fields.map(f=>[f.key,f]));
  const grouped=normalizeConfiguration(otp.fields,{...defaults,layout:'grouped',groups:'2,2,2'});
  expect(fields.groups.available(grouped)).toBe(true);
  expect(otp.source(grouped)).toContain('data-vf-otp-field-groups="2,2,2"');
  const continuous=normalizeConfiguration(otp.fields,{...grouped,layout:'continuous'});
  expect(fields.groups.available(continuous)).toBe(false);
  expect(fields.marker.available(continuous)).toBe(false);
  expect(otp.source(continuous)).toContain('data-vf-otp-field-layout="continuous"');
  expect(otp.source(continuous)).not.toMatch(/data-vf-otp-field-(groups|marker)=/);
  const unstyled=normalizeConfiguration(otp.fields,{...grouped,variant:'unstyled'});
  expect(fields.layout.available(unstyled)).toBe(false);
  expect(fields.groups.available(unstyled)).toBe(false);
  expect(fields.marker.available(unstyled)).toBe(false);
  expect(otp.source(unstyled)).not.toMatch(/data-vf-otp-field-(layout|groups|marker)=/);
});

it('binds SearchField read-only to the native input and omits a mutating clear action', () => {
  const search=adapters.additionalGuidePlaygrounds['search-field'];
  const config=normalizeConfiguration(search.fields,{...defaultsFor(search.fields),readOnly:true});
  const preview=search.Preview({config,update(){}});
  expect(preview.props.children[0].props.readOnly).toBe(true);
  expect(preview.props.children[1]).toBeNull();
  expect(preview.props.readOnly).toBeUndefined();
  expect(search.source(config)).toContain('readOnly');
  expect(search.source(config)).not.toContain('SearchFieldClear');
  expect(search.fields.find(f=>f.key==='clear').available(config)).toBe(false);
  const editable={...config,readOnly:false};
  expect(search.source(editable)).toContain('SearchFieldClear');
});
