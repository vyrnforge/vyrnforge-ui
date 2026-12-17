import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { verifyPrAdmissionWorkflow } from './pr-admission-workflow.mjs';

const workflow = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');

test('single PR admission has no legacy protected contexts', () => {
  assert.doesNotThrow(() => verifyPrAdmissionWorkflow(workflow));
});

test('missing candidate evidence, stale-plan protection or receipt fails the policy check', () => {
  for (const text of [
    'node tooling/validation/integration-receipt.mjs',
    'test-results/admission-recomputed.json',
    "TARGETED_RESULT: ${{ needs.route.outputs.local == 'true' && steps.local-evidence.outcome || needs.targeted-validation.result }}",
    'true:skipped|false:success',
    'test "$ROUTE_RESULT" = success',
    "require_local: 'true'",
    "if: needs.route.outputs.local == 'false'",
    '"$PLAN_ID" != "$SUMMARY_ID"',
    'path: test-results/integration-receipt.json',
    'artifact-ids: ${{ needs.route.outputs.receipt_id }}',
    '.runId == $run and .attempt == ($attempt | tonumber)',
    '.candidate == $candidate and .prHead == $head',
    '.state == "open" and .head.sha == $head and .base.ref == $ref',
    'test "$current" = "$(jq -er \'.base\' "$receipt")"',
    "if: needs.route.outputs.fast == 'true'",
  ]) {
    assert.ok(workflow.includes(text));
    assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(text, 'removed')));
  }
});

test('legacy or extra gate jobs cannot be reintroduced', () => {
  for (const name of ['policy-integrity', 'applicable-change-evidence', 'candidate-integration-readiness', 'alternate-gate']) {
    assert.throws(() => verifyPrAdmissionWorkflow(workflow + '\n  ' + name + ':\n    needs: pr-admission\n'));
  }
});

test('admission cannot suppress failures or rely on bridge outcomes', () => {
  assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(
    '    needs: [route, targeted-validation]', '    needs: [route, targeted-validation]\n    continue-on-error: true',
  )));
  assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(
    '    needs: [route, targeted-validation]', '    needs: [route, targeted-validation]\n    env:\n      OLD_RESULT: ${{ needs.policy-integrity.result }}',
  )));
});

test('fast path cannot bypass the actual producer, exact receipt, or conservative fallback', () => {
  const edits = [
    ["        if: github.event_name == 'pull_request' && steps.route.outputs.summary_colocated == 'true' && steps.route.outputs.independent_leaf_profile != 'null' && steps.route.outputs.independent_leaf_profile != ''", "        if: true"],
    ["        if: needs.route.outputs.fast != 'true'\n        with:\n          ref: ${{ github.sha }}", "        if: false\n        with:\n          ref: ${{ github.sha }}"],
    ['true:true:pull_request|false:*', 'true:*:*|false:*'],
  ];
  for (const [before, after] of edits) {
    assert.ok(workflow.includes(before), before);
    assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(before, after)));
  }
});
