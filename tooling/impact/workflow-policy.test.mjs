import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { createSemanticImpact } from './plan.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';

// These cases classify a stable repository snapshot. Filesystem discovery is
// independently tested; do not reconstruct the same graph for every scenario.
const discovery = impactProductView();
const planFor = (paths, options = {}) => createSemanticImpact(paths, { discovery, ...options });

test('known shared validation workflows broaden deliberately without unknown fallback', () => {
  for (const file of [
    '.github/workflows/_targeted-validation.yml',
    '.github/workflows/_browser-validation.yml',
    '.github/workflows/_broad-validation.yml',
    '.github/workflows/main.yml',
    '.github/workflows/scheduled.yml',
    '.github/workflows/release.yml',
  ]) {
    const impact = planFor([file]);
    assert.equal(impact.repositoryWide, true, file);
    assert.deepEqual(impact.unknownPaths, [], file);
    assert.equal(impact.selectors.browserRequired, true, file);
    assert.equal(impact.selectors.packageArtifactsRequired, true, file);
    assert.equal(impact.selectors.docsRequired, true, file);
    assert.equal(impact.selectors.releaseRequired, true, file);
  }
});

test('admission and reporting changes require architecture evidence without unrelated product lanes', () => {
  for (const file of [".github/workflows/ci.yml","tooling/validation/admission.mjs","tooling/validation/integration-receipt.mjs","tooling/validation/summarize.mjs"]) {
    const impact = planFor([file]);
    assert.equal(impact.repositoryWide, false, file);
    assert.deepEqual(impact.unknownPaths, [], file);
    assert.ok(impact.semanticEvidence.includes('architecture'), file);
    assert.equal(impact.toolingTestFiles, null, file);
    for (const key of ['componentsRequired', 'browserRequired', 'packageArtifactsRequired', 'docsRequired', 'releaseRequired']) {
      assert.equal(impact.selectors[key], false, file + ': ' + key);
    }
  }
});
