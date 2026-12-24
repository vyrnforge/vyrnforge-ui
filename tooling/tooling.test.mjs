import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discover } from './repository.mjs';
import { graph } from './graph.mjs';
import { entries, exportPlan, documentation, evidence } from './product.mjs';
import { stage, projection, cleanStage, verifyExports, syncExports } from './packaging.mjs';
import { generateTokens } from './tokens.mjs';
import { plan } from './quality.mjs';
import { inventory } from './insights.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-standard-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(relative, data) {
    const file = path.join(root, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  }
  function pkg(id, dependencies = {}, extra = {}) {
    const peer = { react: { react: '^19' }, vue: { vue: '^3' }, angular: { '@angular/core': '^21' } }[id];
    write('packages/' + id + '/package.json', {
      name: '@vyrnforge/' + id, type: 'module', dependencies, ...(peer ? { peerDependencies: peer } : {}), ...extra
    });
  }
  function unit(kind, id, publish = [], extra = {}) {
    const group = { component: 'components', capability: 'capabilities', pattern: 'patterns', catalog: 'catalogs', foundation: 'foundations' }[kind];
    const base = 'product/' + group + '/' + id;
    write(base + '/' + ({ component: 'component.json', pattern: 'pattern.json' }[kind] ?? 'unit.json'), { id, publish, ...extra });
    return base;
  }
  pkg('core'); pkg('web', { '@vyrnforge/core': 'workspace:*' });
  pkg('icons', { '@vyrnforge/core': 'workspace:*' });
  for (const port of ['elements','react','angular','vue']) pkg(port, { '@vyrnforge/core': 'workspace:*', '@vyrnforge/web': 'workspace:*' });
  write('apps/docs/project.json', { name: 'docs' });
  const focus = unit('capability','focus',['core']);
  write(focus + '/core/index.ts', 'export const focus = () => 1;');
  const button = unit('component','button',['web','react']);
  write(button + '/web/style.css', '.vf-button { color: red; }');
  write(button + '/react/index.ts', "import { focus } from '@vyrnforge/core/focus'; import '@vyrnforge/web/styles/button.css'; export const Button = focus;");
  write(button + '/vue/index.ts', "export const Button = 1;");
  write(button + '/docs/index.md', '# Button');
  write(button + '/examples/basic/example.json', { id: 'basic', title: 'Basic', frameworks: { react: 'react.tsx', vue: 'vue.ts' } });
  write(button + '/examples/basic/react.tsx', 'export {};');
  write(button + '/examples/basic/vue.ts', 'export {};');
  write(button + '/test/react/button.test.ts', 'export {};');
  write(focus + '/test/focus.test.ts', 'export {};');
  const dialog = unit('component','dialog',['react','vue']);
  write(dialog + '/react/index.ts', "import { Button } from '@vyrnforge/react/button'; export const Dialog = Button;");
  write(dialog + '/vue/index.ts', "export { default } from './Dialog.vue';");
  write(dialog + '/vue/Dialog.vue', '<script setup lang="ts">import { focus } from "@vyrnforge/core/focus"; const value = focus()</script><template>{{ value }}</template>');
  write(dialog + '/test/dialog.test.ts', 'export {};');
  const icons = unit('catalog','system-icons',['icons']);
  write(icons + '/icons/arrow-left.ts', 'export const arrowLeft = { viewBox: "0 0 24 24", paths: [] };');
  write(icons + '/icons/close.ts', 'export const close = { viewBox: "0 0 24 24", paths: [] };');
  write(icons + '/test/icons.test.ts', 'export {};');
  const tokens = unit('foundation','design-tokens',['web']);
  write(tokens + '/tokens.json', { tokens: { foreground: '#111', 'space-sm': '4px' }, themes: { dark: { foreground: '#fff' } } });
  write(tokens + '/test/tokens.test.ts', 'export {};');
  return { root, write, pkg, unit, button, dialog, focus, icons, tokens };
}

test('reference owners connect a composite to Selection and keep draft examples private', async t => {
  const { root, write, unit } = fixture(t);
  const selection = unit('capability', 'selection', ['core']);
  write(selection + '/core/index.ts', 'export function select(values: string[], index: number) { return values[index] ?? null; }');
  write(selection + '/test/selection.test.ts', 'export {};');
  const icon = unit('foundation', 'icon', ['core']);
  write(icon + '/core/index.ts', 'export interface IconDefinition { path: string }');
  write(icon + '/test/icon.test.ts', 'export {};');
  write('product/catalogs/system-icons/icons/close.ts', "import type { IconDefinition } from '@vyrnforge/core/icon'; export const close: IconDefinition = { path: 'M0 0L1 1' };");
  const combobox = unit('component', 'combobox', ['react']);
  write(combobox + '/react/index.ts', "export { select } from '@vyrnforge/core/selection';");
  write(combobox + '/vue/index.ts', 'export const draft = true;');
  write(combobox + '/docs/index.md', '# Combobox');
  write(combobox + '/examples/basic/example.json', { id: 'basic', title: 'Basic', frameworks: { react: 'react.ts', vue: 'vue.ts' } });
  write(combobox + '/examples/basic/react.ts', 'export {};');
  write(combobox + '/examples/basic/vue.ts', 'export {};');
  write(combobox + '/test/combobox.test.ts', 'export {};');

  const repository = discover(root);
  const model = graph(repository);
  assert.deepEqual(model.dependenciesOf('component:combobox', { port: 'react' }), ['capability:selection']);
  assert.deepEqual(model.dependenciesOf('catalog:system-icons'), ['foundation:icon']);
  const docs = documentation(repository).find(page => page.id === 'component:combobox');
  assert.deepEqual(docs.examples[0].adaptations.map(adaptation => adaptation.port), ['react']);
  const staged = stage(repository, 'core');
  const { select } = await import(pathToFileURL(path.join(root, staged, 'src/capabilities/selection/index.ts')));
  assert.equal(select(['one', 'two'], 1), 'two');
  assert.equal(select(['one'], 1), null);
});

test('one discovery inventory contains seven distributions, five owners, and draft surfaces', t => {
  const { root } = fixture(t);
  const repo = discover(root);
  assert.equal(repo.packages.length, 7);
  assert.equal(repo.units.length, 5);
  assert.equal(repo.units.find(unit => unit.id === 'component:button').surfaces.find(surface => surface.package === 'vue').published, false);
  assert.equal(repo.units.find(unit => unit.id === 'foundation:design-tokens').surfaces[0].generated, 'tokens');
});

test('reject invented package roles, sibling port dependencies, mandatory icon dependency and missing framework peer', t => {
  const { root, pkg } = fixture(t);
  pkg('react', { '@vyrnforge/vue': 'workspace:*' });
  assert.throws(() => discover(root), /Forbidden internal dependency/);
  pkg('react', { '@vyrnforge/icons': 'workspace:*' });
  assert.throws(() => discover(root), /Forbidden internal dependency/);
  pkg('react', {}, { peerDependencies: {} });
  assert.throws(() => discover(root), /Missing framework runtime peer/);
  pkg('react');
  pkg('extra');
  assert.throws(() => discover(root), /Unapproved distribution/);
});

test('reject extra manifest metadata, invalid kind surfaces, missing publication and duplicate IDs', t => {
  const { root, write, unit, button } = fixture(t);
  unit('component','button',['web'], { legacy: true });
  assert.throws(() => discover(root), /Unknown product field/);
  unit('component','button',['core']);
  assert.throws(() => discover(root), /Invalid publication surface/);
  unit('component','button',['angular']);
  assert.throws(() => discover(root), /Published surface missing/);
  unit('component','button',['web','react']);
  write(button + '/core/index.ts', 'export {};');
  assert.throws(() => discover(root), /Forbidden product surface/);
  rmSync(path.join(root,button,'core'),{recursive:true});
  write('product/components/other/button/component.json', { id: 'button' });
  assert.throws(() => discover(root), /Duplicate product unit/);
});

test('public export derivation handles CSS-only Web, draft exclusion, tokens and granular icons', t => {
  const { root } = fixture(t);
  const result = entries(discover(root)).map(entry => entry.specifier);
  assert.ok(result.includes('@vyrnforge/web/styles/button.css'));
  assert.ok(!result.includes('@vyrnforge/web/button'));
  assert.ok(!result.includes('@vyrnforge/vue/button'));
  assert.ok(result.includes('@vyrnforge/icons/system-icons/arrow-left'));
  assert.ok(result.includes('@vyrnforge/web/styles/design-tokens.css'));
  assert.ok(result.includes('@vyrnforge/web/design-tokens'));
});

test('explicit export sync and breaking removal guard', t => {
  const { root, write, button } = fixture(t);
  assert.equal(exportPlan(discover(root),'react').added.length,2);
  syncExports(discover(root),'react');
  assert.equal(exportPlan(discover(root),'react').added.length,0);
  write(button + '/component.json',{id:'button',publish:['web']});
  assert.throws(() => syncExports(discover(root),'react'),/Existing public exports/);
});

test('public export collision and missing entrypoints fail closed', t => {
  const { root, unit, write } = fixture(t);
  const same = unit('pattern','button',['react']);
  write(same + '/react/index.ts','export {};');
  assert.throws(() => entries(discover(root)),/Public export collision/);
  rmSync(path.join(root,same),{recursive:true});
  rmSync(path.join(root,'product/components/dialog/react/index.ts'));
  assert.throws(() => entries(discover(root)),/Published entrypoint missing/);
});

test('AST resolves actual TS/CSS/Vue imports and keeps React/Vue edges distinct', t => {
  const { root } = fixture(t);
  const model = graph(discover(root));
  assert.deepEqual(model.issues, []);
  assert.deepEqual(model.unresolved, []);
  assert.equal(model.complete,true);
  assert.deepEqual(model.dependenciesOf('component:dialog',{port:'react'}),['component:button']);
  assert.deepEqual(model.dependenciesOf('component:dialog',{port:'vue'}),['capability:focus']);
  assert.deepEqual(model.dependentsOf('component:button',{port:'vue'}),[]);
  assert.deepEqual(model.dependentsOf('component:button',{port:'react'}),['component:dialog']);
  assert.ok(model.edges.some(edge => edge.from==='component:button' && edge.to==='component:button' && edge.toPort==='web'));
});

test('actual source rejects forbidden sibling, optional catalog and undeclared production dependency', t => {
  const { root, button, write } = fixture(t);
  write(button + '/react/index.ts',"import '@vyrnforge/vue/dialog'; import '@vyrnforge/icons/system-icons/close'; import 'other-lib';");
  const issues = graph(discover(root)).issues.map(issue=>issue.message);
  assert.ok(issues.some(message=>message.includes('react -> vue')));
  assert.ok(issues.some(message=>message.includes('react -> icons')));
  assert.ok(issues.some(message=>message.includes('other-lib')));
});

test('DOM sentinel, cross-owner relative source and dynamic import are not silently accepted', t => {
  const { root, focus, button, dialog, write } = fixture(t);
  write(focus + '/core/index.ts','export const focus = () => document.body;');
  write(button + '/react/index.ts',"export * from '../../dialog/react/index.js';");
  write(dialog + '/react/index.ts','export const value = import(someVariable);');
  const model=graph(discover(root));
  assert.ok(model.issues.some(item=>item.message.includes('Browser identifier')));
  assert.ok(model.issues.some(item=>item.message.includes('Cross-owner relative')));
  assert.ok(model.unresolved.some(item=>item.message.includes('Non-literal')));
  assert.equal(plan(discover(root),[dialog+'/react/index.ts']).mode,'full');
});

test('published code cannot consume a draft and runtime cycle is detected', t => {
  const { root, button, dialog, write } = fixture(t);
  write(dialog+'/vue/Dialog.vue','<script setup>import { Button } from "@vyrnforge/vue/button"</script>');
  assert.ok(graph(discover(root)).issues.some(item=>item.message.includes('draft surface')));
  write(dialog+'/vue/Dialog.vue','<script setup>const value=1</script>');
  write(button+'/react/index.ts',"import { Dialog } from '@vyrnforge/react/dialog'; export const Button=Dialog;");
  assert.ok(graph(discover(root)).issues.some(item=>item.message.includes('Runtime product import cycle')));
});

test('stages only published surfaces by default, draft staging explicit and original sources immutable', t => {
  const { root } = fixture(t);
  const repo=discover(root);
  assert.equal(projection(repo,'vue').surfaces.length,1);
  assert.equal(projection(repo,'vue',{drafts:true}).surfaces.length,2);
  const location=stage(repo,'react');
  assert.ok(existsSync(path.join(root,location,'src/components/button/index.ts')));
  assert.ok(!existsSync(path.join(root,'packages/react/src/components/button/index.ts')));
  assert.equal(JSON.parse(readFileSync(path.join(root,location,'package.json'))).exports['./button'].import,'./dist/components/button/index.js');
  cleanStage(repo,'react');
  assert.ok(!existsSync(path.join(root,location)));
});

test('icon barrel and token projection generated inside stage only', t => {
  const { root, icons } = fixture(t), repo=discover(root);
  const iconStage=stage(repo,'icons');
  const barrel=readFileSync(path.join(root,iconStage,'src/catalogs/system-icons/index.ts'),'utf8');
  assert.match(barrel,/export \{ arrowLeft \} from '.\/arrow-left.js'/);
  assert.ok(!existsSync(path.join(root,icons,'icons/index.ts')));
  const webStage=stage(repo,'web');
  const css=readFileSync(path.join(root,webStage,'src/foundations/design-tokens/style.css'),'utf8');
  assert.match(css,/--vf-foreground: #fff/);
  assert.equal(generateTokens(root).length,2);
  assert.equal(generateTokens(root,{check:true}).length,2);
});

test('projection shell collision rolls back',t=>{
  const {root,write}=fixture(t);
  write('packages/react/src/components/button/index.ts','collision');
  assert.throws(()=>stage(discover(root),'react'),/conflicts with product source/);
  assert.ok(!existsSync(path.join(root,'.tooling/stage/react')));
});

test('custom native output mapping supported without per-component registry',t=>{
  const {root,pkg}=fixture(t);
  pkg('react',{'@vyrnforge/core':'workspace:*','@vyrnforge/web':'workspace:*'}, {tooling:{projection:{component:'{id}/src'},output:{js:'dist/{id}/{asset}.mjs',types:'dist/{id}/{asset}.d.ts'}}});
  const repo=discover(root);
  assert.equal(projection(repo,'react').surfaces[0].destination,'button/src');
  assert.equal(exportPlan(repo,'react').exports['./button'].import,'./dist/button/index.mjs');
});

test('built consumer export target verification',t=>{
  const {root,write}=fixture(t);
  syncExports(discover(root),'react');
  assert.throws(()=>verifyExports(discover(root),'react'),/Missing built export/);
  for(const id of ['button','dialog']){
    write('packages/react/dist/components/'+id+'/index.js','export {};');
    write('packages/react/dist/components/'+id+'/index.d.ts','export {};');
  }
  assert.equal(verifyExports(discover(root),'react'),4);
});

test('docs and examples discovered without public draft exposure, evidence discovered',t=>{
  const {root}=fixture(t),repo=discover(root);
  const button=documentation(repo).find(item=>item.id==='component:button');
  assert.deepEqual(button.surfaces,['react','web']);
  assert.deepEqual(button.examples[0].adaptations.map(item=>item.port),['react']);
  assert.deepEqual(documentation(repo,{drafts:true})[0].examples[0].adaptations.map(item=>item.port),['react','vue']);
  assert.equal(evidence(repo).find(item=>item.id==='component:button').tests.length,1);
});

test('React-only change stays React scoped; shared Core fans to consuming packages; policy change broadens',t=>{
  const {root,button,focus}=fixture(t);
  const repo=discover(root);
  const react=plan(repo,[button+'/react/index.ts']);
  assert.equal(react.mode,'affected-projects');
  assert.deepEqual(react.affectedPackages,['react']);
  assert.deepEqual(react.affectedApps,['docs']);
  assert.deepEqual(plan(repo,[focus+'/core/index.ts']).affectedPackages,['angular','core','elements','icons','react','vue','web']);
  assert.equal(plan(repo,['tooling/policy.mjs']).mode,'full');
});

test('physical inventory and CLI JSON smoke check',t=>{
  const {root}=fixture(t);
  assert.ok(inventory(discover(root)).find(item=>item.id==='component:button').bytes>0);
  const cli=fileURLToPath(new URL('./cli.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[cli,'exports','--root',root,'--package','react'],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).added.length,2);
});

test('AST ignores import-like comments and string literals, scans actual type references', t=>{
  const {root,button,write}=fixture(t);
  write(button+'/react/index.ts', "// import '@vyrnforge/vue/dialog';\nconst text = \"import '@vyrnforge/icons/system-icons/close'\";\nexport type Focus = typeof import('@vyrnforge/core/focus');");
  const model=graph(discover(root));
  assert.deepEqual(model.issues,[]);
  assert.ok(model.edges.some(edge=>edge.from==='component:button'&&edge.to==='capability:focus'&&edge.type==='type'));
});

test('duplicate output mapping is rejected, no overwrite of another export', t=>{
  const {root,pkg}=fixture(t);
  pkg('react',{}, {tooling:{output:{js:'dist/one.js',types:'dist/one.d.ts'}}});
  assert.throws(()=>entries(discover(root)),/Public output collision/);
});

test('unpublished docs, unknown relationship and unaccepted evidence are visible', t=>{
  const {root,unit,write}=fixture(t);
  const draft=unit('component','draft',[]);
  write(draft+'/docs/index.md','# Draft');
  assert.ok(!documentation(discover(root)).some(item=>item.id==='component:draft'));
  assert.ok(documentation(discover(root),{drafts:true}).some(item=>item.id==='component:draft'));
  unit('component','draft',[],{dependsOn:['component:missing']});
  assert.throws(()=>discover(root),/Unknown or self product relationship/);
});

test('unsupported syntax forces conservative planning without pretending graph proof', t=>{
  const {root,button,write}=fixture(t);
  write(button+'/react/style.scss','@use "unknown";');
  const result=plan(discover(root),[button+'/react/style.scss']);
  assert.equal(result.mode,'full');
  assert.equal(result.graphComplete,false);
  assert.ok(result.unresolved.some(item=>item.message==='Unsupported source language'));
});

test('CLI verify detects export drift then succeeds after explicit synchronization', t => {
  const { root } = fixture(t);
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
  const run = () => spawnSync(process.execPath, [cli,'verify','--root',root],{encoding:'utf8'});
  const before = run();
  assert.equal(before.status,1);
  assert.ok(JSON.parse(before.stdout).exportDrift.length);
  for (const pkg of discover(root).packages) syncExports(discover(root),pkg.id);
  const after = run();
  assert.equal(after.status,0,after.stderr || after.stdout);
  assert.equal(JSON.parse(after.stdout).complete,true);
});

test('shared owner and infrastructure evidence follows both scoped and full native build plans', t => {
  const {root,button,write}=fixture(t);
  write('vitest.config.mjs','export default {};');
  const repo=discover(root);
  for (const changes of [[button+'/react/index.ts'], []]) {
    const commands=plan(repo,changes).commands;
    const native=commands.findIndex(args=>args.includes('nx'));
    const shared=commands.findIndex(args=>args.join(' ')==='run test:shared');
    assert.ok(native>=0 && shared>native);
  }
});

test('explicit Web CSS recipes are documented without inventing a port or exposing a draft', t => {
  const {root,button,write}=fixture(t);
  write(button+'/examples/basic/angular.ts','export {};');
  const example={id:'basic',title:'Basic',frameworks:{
    angular:{source:'angular.ts',webCssRecipe:true},
  }};
  write(button+'/examples/basic/example.json', example);
  const repo=discover(root);
  const page=documentation(repo).find(item=>item.id==='component:button');
  assert.equal(page.examples[0].adaptations[0].webCssRecipe,true);
  assert.ok(!entries(repo).some(item=>item.specifier==='@vyrnforge/angular/button'));
  write(button+'/examples/basic/example.json',{...example,frameworks:{vue:{source:'vue.ts',webCssRecipe:true}}});
  assert.throws(()=>discover(root),/Invalid Web CSS-only example recipe/);
});

test('admission uses owner evidence and repository-wide smoke instead of full browser matrix', t => {
  const {root,button,write}=fixture(t);
  write('playwright.config.mjs','export default {};');
  const file=button+'/test/browser/tests/button.spec.mjs';
  write(file,'export {};');
  const repo=discover(root);
  const focused=plan(repo,[button+'/react/index.ts'],{admission:true});
  assert.deepEqual(focused.browserSpecFiles.react,[file]);
  assert.equal(focused.browserSpecFiles.web,undefined);
  const broad=plan(repo,['tooling/policy.mjs'],{admission:true});
  assert.equal(broad.mode,'full');
  assert.deepEqual(broad.browserSpecFiles.react,[file]);
  assert.equal(plan(repo,['tooling/policy.mjs']).browserSpecFiles,null);
});

test('routine leaf changes retain native and product tests and scoped browser evidence without rebuilding docs', t => {
  const {root,button,focus,write}=fixture(t);
  write('playwright.config.mjs','export default {};');
  write('vitest.config.mjs','export default {};');
  write('apps/docs/run-browser.mjs','export {};');
  write(button+'/test/browser/tests/button.spec.mjs','export {};');
  const repo=discover(root);
  const routine=plan(repo,[button+'/react/index.ts'],{admission:true});
  assert.equal(routine.routine,true);
  assert.deepEqual(routine.affectedApps,[]);
  assert.deepEqual(routine.affectedPackages,['react']);
  assert.ok(routine.commands.some(args=>args.includes('--projects=@vyrnforge/react')));
  assert.ok(routine.commands.some(args=>args.join(' ')==='exec vitest run --project product'));
  assert.ok(routine.commands.some(args=>args.includes('run-browser-matrix.mjs') || args.includes('tooling/testing/run-browser-matrix.mjs')));
  assert.ok(!routine.commands.some(args=>args.includes('apps/docs/run-browser.mjs')));
  for (const changes of [[focus+'/core/index.ts'],[button+'/web/style.css'],[button+'/component.json'],[button+'/react/index.ts',button+'/docs/index.md'],[button+'/react/deleted.ts'],['tooling/quality.mjs']]) {
    const wide=plan(repo,changes,{admission:true});
    assert.equal(wide.routine,false,changes.join(','));
    assert.ok(wide.affectedApps.includes('docs'));
  }
  assert.equal(plan(repo,[button+'/react/index.ts']).routine,false);
});

test('routine lane does not hide downstream distribution dependency', t => {
  const {root,button,pkg}=fixture(t);
  pkg('vue',{'@vyrnforge/core':'workspace:*','@vyrnforge/web':'workspace:*'}, {devDependencies:{'@vyrnforge/react':'workspace:*'}});
  const result=plan(discover(root),[button+'/react/index.ts'],{admission:true});
  assert.equal(result.routine,false);
  assert.ok(result.affectedPackages.includes('vue'));
  assert.ok(result.affectedApps.includes('docs'));
});

test('v2 admission distinguishes root guidance, structural changes and proven catalog artwork', t => {
  const {root,write,icons,button}=fixture(t);
  write('README.md','# Readme');
  write('AGENTS.md','# Policy');
  const icon=icons+'/icons/arrow-left.ts';
  const source="import { catalogIcon } from './_shared.js'; export const arrowLeftIcon = catalogIcon('arrow-left', ['M0 0L1 1'], ['M0 0L1 1Z']);";
  write(icons+'/icons/_shared.ts','export function catalogIcon() {}');
  write(icon,source);
  const repo=discover(root);
  assert.equal(plan(repo,['README.md'],{admission:true}).lane,'lightweight');
  assert.equal(plan(repo,['AGENTS.md'],{admission:true}).lane,'extended');
  const art=plan(repo,[icon],{admission:true,readBase:()=>source});
  assert.equal(art.artwork,true);
  assert.deepEqual(art.affectedPackages,['icons']);
  assert.deepEqual(art.affectedApps,[]);
  assert.ok(art.commands.some(args=>args.includes('--projects=@vyrnforge/icons')));
  assert.ok(art.commands.some(args=>args.includes('verify-exports')));
  assert.equal(plan(repo,[icon],{admission:true}).artwork,false);
  const structural=plan(repo,[button+'/component.json'],{admission:true});
  assert.equal(structural.packed,true);
  assert.equal(structural.mode,'full');
  assert.ok(structural.commands.some(args=>args.includes('test:consumer')));
});

test('owner without a browser witness falls back to the whole affected port', t => {
  const {root,button,write}=fixture(t);
  write('playwright.config.mjs','export default {};');
  const result=plan(discover(root),[button+'/react/index.ts'],{admission:true});
  assert.deepEqual(result.browserFallbackPorts,['react']);
  assert.equal(result.lane,'extended');
  assert.ok(result.commands.some(args=>args.join(' ')==='exec node tooling/testing/run-browser-matrix.mjs --chromium react'));
});

test('manifest dependency deltas trigger early audit; formatting retains packed evidence', t => {
  const {root,write}=fixture(t);
  const file='packages/icons/package.json';
  const before=readFileSync(path.join(root,file),'utf8');
  const same=JSON.stringify(JSON.parse(before),null,2);
  write(file,same);
  const cosmetic=plan(discover(root),[file],{admission:true,readBase:()=>before});
  assert.equal(cosmetic.packed,true);
  assert.equal(cosmetic.audit,false);
  write(file,{...JSON.parse(before),dependencies:{...JSON.parse(before).dependencies,extra:'1.0.0'}});
  const changed=plan(discover(root),[file],{admission:true,readBase:()=>before});
  assert.equal(changed.audit,true);
  assert.deepEqual(changed.baseline[0],['audit','--audit-level','high']);
  assert.equal(changed.packed,true);
});

test('a component cannot hide a family manifest below its ownership boundary', t => {
  const { root, write } = fixture(t);
  const file = 'product/components/button/controls/family.json';
  write(file, { schemaVersion: 1, id: 'controls', name: 'Controls', defaultComponent: 'save' });
  assert.throws(() => discover(root), { message: 'Nested family inside component:button: ' + file });
});

test('family internals project into the consuming port and stay private', t => {
  const { root, write } = fixture(t);
  const family = 'product/components/actions';
  write(family + '/family.json', { schemaVersion: 1, id: 'actions', name: 'Actions', defaultComponent: 'save' });
  write(family + '/shared/react/context.ts', 'export const context = 1;');
  write(family + '/shared/react/other.ts', 'export const other = 1;');
  write(family + '/shared/react/context.test.ts', "import 'vitest';");
  write(family + '/shared/vue/context.ts', 'export const context = 2;');
  write(family + '/studio/fields.json', {});
  for (const member of ['save', 'cancel']) {
    const unit = family + '/' + member;
    write(unit + '/component.json', { id: member, publish: ['react'] });
    write(unit + '/react/index.ts', "export { value } from '../shared/value.js';");
    write(unit + '/shared/value.ts', "export { context as value } from '../../shared/react/context.js';");
    write(unit + '/studio/react.tsx', 'export default {};');
  }
  const repo = discover(root);
  assert.equal(repo.units.filter(unit => unit.family?.id === 'actions').length, 2);
  assert.equal(graph(repo).complete, true);
  const impact = plan(repo, [family + '/shared/react/context.ts']);
  assert.ok(impact.affectedPackages.includes('react'));
  assert.ok(impact.affectedApps.includes('docs'));
  const staged = path.join(root, stage(repo, 'react'));
  const base = path.join(staged, 'src/_families/actions');
  assert.ok(existsSync(path.join(base, 'shared/react/context.ts')));
  for (const file of ['shared/vue', 'shared/react/other.ts', 'shared/react/context.test.ts', 'save/studio']) {
    assert.ok(!existsSync(path.join(base, file)));
  }
  const manifest = JSON.parse(readFileSync(path.join(staged, 'package.json'), 'utf8'));
  assert.ok(!Object.keys(manifest.exports).some(key => key.includes('_families')));
  write(family + '/save/react/index.ts', "export * from '../../cancel/react/index.js';");
  assert.ok(graph(discover(root)).issues.some(issue => issue.message.includes('Cross-owner')));
});

test('CSS-only members follow nested family imports without projecting unused helpers', t => {
  const { root, write } = fixture(t);
  const family = 'product/components/controls';
  write(family + '/family.json', { schemaVersion: 1, id: 'controls', name: 'Controls', defaultComponent: 'save' });
  write(family + '/shared/web/base.css', "@import url('../tokens/space.css');");
  write(family + '/shared/tokens/space.css', ':root { --space: 1rem; }');
  write(family + '/shared/web/unused.css', '.unused {}');
  for (const id of ['save', 'cancel', 'plain']) {
    write(family + '/' + id + '/component.json', { id, publish: ['web'] });
    write(family + '/' + id + '/web/style.css', id === 'plain'
      ? "/* @import '../../shared/web/base.css'; */"
      : "@import '../../shared/web/base.css';");
  }
  const repo = discover(root);
  assert.equal(graph(repo).complete, true);
  const src = path.join(root, stage(repo, 'web'), 'src');
  for (const id of ['save', 'cancel']) {
    const wrapper = readFileSync(path.join(src, 'components', id, 'style.css'), 'utf8');
    assert.ok(wrapper.includes('_families/controls/' + id + '/web/style.css'));
  }
  const base = path.join(src, '_families/controls');
  assert.ok(existsSync(path.join(base, 'shared/web/base.css')));
  assert.ok(existsSync(path.join(base, 'shared/tokens/space.css')));
  assert.ok(!existsSync(path.join(base, 'shared/web/unused.css')));
  assert.ok(!existsSync(path.join(base, 'plain')));
  assert.ok(existsSync(path.join(src, 'components/plain/style.css')));
});

test('duplicate family IDs identify both grouping paths before staging', t => {
  const { root, write } = fixture(t);
  for (const group of ['first', 'second']) {
    const family = 'product/components/' + group + '/actions';
    write(family + '/family.json', { schemaVersion: 1, id: 'actions', name: 'Actions', defaultComponent: group });
    write(family + '/' + group + '/component.json', { id: group, publish: ['react'] });
    write(family + '/' + group + '/react/index.ts', 'export {};');
  }
  assert.throws(() => discover(root), /Duplicate family ID actions: .*first\/actions and .*second\/actions/);
});
