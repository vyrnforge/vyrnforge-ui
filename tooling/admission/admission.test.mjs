import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { isLiteralIcon, iconArtworkOnly, lightweightMarkdown, checkMarkdownReferences, requiresPackedConsumer, requiresDependencyAudit } from './policy.mjs';
import { validationStages, executeStages } from './execution.mjs';

const file = 'product/catalogs/system-icons/icons/arrow-left.ts';
const source = "import { catalogIcon } from './_shared.js';\nexport const arrowLeftIcon = /* @__PURE__ */ catalogIcon('arrow-left', ['M2 4v15'], ['M1 2L5 6Z']);";
test('artwork requires the existing strict literal factory shape in both revisions', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-ci-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
  writeFileSync(path.join(root, file), source.replace('M2 4v15', 'M3 4v15'));
  assert.equal(isLiteralIcon(file, source), true);
  assert.equal(iconArtworkOnly(root, [file], () => source), true);
  for (const bad of [source + 'alert(1)', source.replace('arrowLeftIcon', 'newIcon'),
    source.replace("'M2 4v15'", 'getPath()'), source.replace("'arrow-left'", "'anything'"),
    source.replace('M2 4v15', 'https://example.com'), undefined]) {
    assert.equal(isLiteralIcon(file, bad), false);
    assert.equal(iconArtworkOnly(root, [file], () => bad), false);
  }
  assert.equal(iconArtworkOnly(root, [file, 'package.json'], () => source), false);
});

test('root Markdown allowlist and references reject policy files and missing relative targets', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-ci-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  writeFileSync(path.join(root, 'exists.md'), '# exists');
  writeFileSync(path.join(root, 'README.md'), '[Good](exists.md#anchor)\n[External](https://example.com)\n[Bad](missing.md)\n```md\n[Ignored](example.md)\n```');
  assert.equal(lightweightMarkdown('README.md'), true);
  assert.equal(lightweightMarkdown('AGENTS.md'), false);
  assert.equal(lightweightMarkdown('documentation/QUALITY.md'), false);
  assert.deepEqual(checkMarkdownReferences(root, ['README.md']), [{file:'README.md',line:3,target:'missing.md'}]);
  assert.equal(requiresPackedConsumer('product/components/button/component.json'), true);
  assert.equal(requiresPackedConsumer('product/components/button/react/index.ts'), false);
  assert.equal(requiresDependencyAudit('pnpm-lock.yaml'), true);
});

test('native build barrier precedes independent evidence, product ports remain serial', async () => {
  const build = ['exec','nx','run-many','-t','build'];
  const react = ['exec','node','tooling/testing/run-browser-matrix.mjs','--chromium','react'];
  const web = ['exec','node','tooling/testing/run-browser-matrix.mjs','--chromium','web'];
  const product = ['exec','vitest','run','--project','product'];
  const docs = ['exec','node','apps/docs/run-browser.mjs','chromium'];
  const stages = validationStages([build, product, react, web, docs], [], {parallel:true});
  assert.deepEqual(stages.map(s => s.lanes), [[[build]],[[react,web],[product,docs]]]);
  const calls = [];
  let built = false;
  await executeStages(stages, async (args, runtime) => {
    if (args === build) { built = true; return; }
    assert.equal(built, true);
    if (args === docs) assert.equal(runtime.env.VYRNFORGE_DOCS_PORT, '4183');
    calls.push(args);
  });
  assert.ok(calls.indexOf(react) < calls.indexOf(web));
  assert.ok(calls.indexOf(product) < calls.indexOf(docs));
});

test('failure settles concurrent evidence and blocks subsequent stages', async () => {
  const report = [], calls = [];
  await assert.rejects(executeStages([
    {name:'parallel',lanes:[[ ['fail'], ['not-run'] ], [['other']]]},
    {name:'blocked',lanes:[[['blocked']]]},
  ], async args => {
    calls.push(args[0]);
    if (args[0] === 'fail') throw new Error('failed witness');
    await new Promise(resolve => setTimeout(resolve, 10));
  }, {report}), /failed witness/);
  assert.deepEqual(calls.sort(), ['fail','other']);
  assert.deepEqual(report.map(row=>row.status).sort(), ['failed','passed']);
});

test('dependency audit detects changed declarations but not manifest formatting or metadata', () => {
  const before = JSON.stringify({name:'icons', dependencies:{a:'1',b:'2'}});
  const after = JSON.stringify({name:'icons', version:'1.0.1', dependencies:{b:'2',a:'1'}}, null, 2);
  assert.equal(requiresDependencyAudit('packages/icons/package.json', {before,after}), false);
  assert.equal(requiresDependencyAudit('package.json', {before, after:after.replace('"2"', '"3"')}), true);
  assert.equal(requiresDependencyAudit('apps/docs/package.json', {before,after:undefined}), true);
  assert.equal(requiresDependencyAudit('pnpm-workspace.yaml'), true);
  assert.equal(requiresDependencyAudit('README.md'), false);
});
test('packed consumer finishes before parallel browser evidence', () => {
  const pack = ['run','test:consumer'], browser = ['exec','node','tooling/testing/run-browser-matrix.mjs','--chromium','web'];
  assert.deepEqual(validationStages([pack,browser],[],{parallel:true}).map(s=>s.name), ['packed-consumer','built-evidence']);
});
