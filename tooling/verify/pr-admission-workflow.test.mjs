import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { verifyPrAdmissionWorkflow } from './pr-admission-workflow.mjs';

const workflow = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');

test('single PR admission preserves all three temporary protected contexts', () => {
  assert.doesNotThrow(() => verifyPrAdmissionWorkflow(workflow));
});

test('missing candidate evidence, stale-plan protection or receipt fails the policy check', () => {
  for (const text of [
    'node tooling/validation/integration-receipt.mjs',
    'test-results/admission-recomputed.json',
    'TARGETED_RESULT: ${{ needs.targeted-validation.result }}',
    '"$PLAN_ID" != "$SUMMARY_ID"',
    'path: test-results/integration-receipt.json',
  ]) {
    assert.ok(workflow.includes(text));
    assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(text, 'removed')));
  }
});

test('legacy status bridges reject omitted admission dependency, skipped or synthetic success', () => {
  for (const text of [
    '    needs: pr-admission',
    '    if: always()\n    needs: pr-admission',
    '        run: test "$VF_ADMISSION_RESULT" = success',
    '          VF_ADMISSION_RESULT: ${{ needs.pr-admission.result }}',
  ]) {
    assert.ok(workflow.includes(text));
    assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(text, '        run: echo success')));
  }
  assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace('  policy-integrity:\n', '  removed-policy:\n')));
});

test('admission cannot suppress failures or rely on bridge outcomes', () => {
  assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(
    '    needs: targeted-validation', '    needs: targeted-validation\n    continue-on-error: true',
  )));
  assert.throws(() => verifyPrAdmissionWorkflow(workflow.replace(
    '    needs: targeted-validation', '    needs: targeted-validation\n    env:\n      OLD_RESULT: ${{ needs.policy-integrity.result }}',
  )));
});

test('intentional diagnostic failure — never merge', () => {
  assert.fail('Verify single admission and all legacy protection bridges reject failed evidence');
});
