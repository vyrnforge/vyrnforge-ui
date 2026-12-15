import { test } from 'vitest';
import assert from 'node:assert/strict';
import { loadComponentStandards, summarizeComponentStandards, unresolvedComponentStandard, validateComponentStandard } from './component-standards.mjs';

test('every public component is classified and composite widgets own their records', async () => {
  const { discovery, standards } = await loadComponentStandards();
  assert.equal(standards.length, discovery.components.length);
  assert.equal(new Set(standards.map((entry) => entry.component)).size, discovery.components.length);
  const summary = summarizeComponentStandards(standards);
  assert.equal(summary.mapped + summary.reviewRequired, summary.total);
  assert.ok(summary.mapped > 0);

  // Reuse the exact same inventory snapshot for the owner-specific checks.
  const composites = discovery.components.filter((entry) => entry.facets?.root?.startsWith('product/components/composite-widgets/'));
  assert.equal(composites.length, 35);
  for (const entry of composites) {
    const standard = standards.find((item) => item.component === entry.unitId);
    assert.equal(standard?.classificationSource, 'component-owned', entry.unitId);
  }
});

test('unmapped discovered components fail closed to review-required', () => {
  const standard = unresolvedComponentStandard('fixture');
  assert.equal(standard.reviewStatus, 'review-required');
  assert.equal(standard.classificationSource, 'derived-placeholder');
  assert.equal(standard.wcag.status, 'review-required');
});

test('mapped records cannot hide unresolved accessibility fields', () => {
  const standard = { schemaVersion:1, component:'fixture', reviewStatus:'mapped', nativeBaseline:{kind:'native',reference:'button'}, wcag:{target:'2.2 AA',status:'mapped',criteria:['2.1.1']}, aria:{status:'not-applicable',apgPattern:null}, interaction:{keyboard:'native',focus:'native',directionality:'native'}, ownership:{library:['review-required'],consumer:['provide an accessible name']}, forms:{status:'native'}, visualAccessibility:{status:'shared-foundation'}, ssrHydration:{status:'native'}, evidence:{browser:'required',assistiveTechnology:'not-applicable'}, profileVariability:[], notes:[] };
  assert.throws(() => validateComponentStandard(standard, 'fixture'), /cannot contain review-required/);
});
