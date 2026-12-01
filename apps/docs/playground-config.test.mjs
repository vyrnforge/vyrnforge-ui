import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nativeCatalog, nativeThemeDefinitions } from './native-theme-authoring.mjs';
import { catalog, themeDefinitions } from './react-theme-authoring.mjs';
import { defaultDraft, validateDraft } from './theme-studio-model.mjs';
import { appShellStudioModel, sideNavStudioModel } from './navigation-playground-model.mjs';
import { nativeAppShellSource, nativeSideNavSource, renderNativeNavigationStudio } from './native-navigation-studio.mjs';
import { defaultsFor, normalizeConfiguration, changeConfiguration, jsxText, configurationGroups } from './playground-config.mjs';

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

test('navigation models share defaults, groups and valid scenario values across renderers', () => {
  for (const model of [appShellStudioModel,sideNavStudioModel]) {
    const groups = configurationGroups(model.fields,model.sections);
    assert.equal(groups.flatMap(group => group.keys).length,model.fields.length);
    for (const preset of model.presets) {
      const values = normalizeConfiguration(model.fields,{...defaultsFor(model.fields),...preset.values});
      for (const [key,value] of Object.entries(preset.values)) assert.equal(values[key],value);
    }
  }
  const collapsed = changeConfiguration(sideNavStudioModel.fields,defaultsFor(sideNavStudioModel.fields),{collapsed:true});
  assert.match(nativeSideNavSource(collapsed), /data-vf-collapsed="true"/);
  const bottom = changeConfiguration(sideNavStudioModel.fields,collapsed,{layout:'bottom',current:'settings'});
  const source = nativeSideNavSource(bottom);
  assert.match(source,/data-vf-layout="bottom"/);
  assert.match(source,/href="\/settings" aria-current="page"/);
  assert.doesNotMatch(source,/data-vf-collapsed|data-vf-orientation/);
});

test('Native AppShell generated source uses the actual shared workspace stylesheet and safely serializes authored labels', async () => {
  const dir = new URL('../../product/components/application-structures/app-shell/examples/adaptive-workspace/',import.meta.url);
  const authored = await readFile(new URL('native-web.html',dir),'utf8');
  const css = await readFile(new URL('example.css',dir),'utf8');
  assert.equal(authored.match(/<style>([\s\S]*?)<\/style>/)[1].trim(),css.trim());
  const config = changeConfiguration(appShellStudioModel.fields,defaultsFor(appShellStudioModel.fields),{navigation:'drawer',railSide:'end',headerLabel:'</script><Team>',gap:'0.5rem'});
  const generated = nativeAppShellSource(authored,config);
  const script = generated.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const literal = script.match(/const workspaceDefaults = (\{[\s\S]*?\n  \});/)[1];
  assert.deepEqual(JSON.parse(literal),config);
  assert.equal(generated.match(/<\/script>/g).length,1);
  assert.doesNotMatch(generated,/vf-docs-studio-config/);
  const studio = renderNativeNavigationStudio({id:'app-shell',authoredSource:authored,styleHref:'../../../assets/vyrnforge-web/styles.css',moduleHref:'../../../assets/native-navigation-studio.mjs'});
  assert.match(studio,/data-native-navigation-studio="app-shell"/);
  assert.match(studio,/data-vf-docs-playground-canvas-size="wide"/);
  assert.match(studio,/vf-docs-studio-config/);
});

test('saved theme draft variables are identical between Native and typed React authoring', () => {
  assert.deepEqual(Object.keys(nativeCatalog).sort(),Object.keys(catalog).sort());
  for (const id of Object.keys(catalog)) {
    assert.equal(Boolean(nativeCatalog[id].color),Boolean(catalog[id].color),id);
    assert.equal(nativeCatalog[id].valueType,catalog[id].valueType,id);
  }
  const draft = validateDraft({...defaultDraft(),preset:'teal',radius:16,overrides:{light:{'navigation-item-height':'52px','color-accent-background':'#345678'},dark:{'navigation-item-radius':'12px'}}},catalog);
  const native = nativeThemeDefinitions(draft);
  const react = themeDefinitions(draft);
  for (const mode of ['light','dark']) assert.deepEqual(native[mode],react[mode].theme);
});
