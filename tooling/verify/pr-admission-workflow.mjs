import { strict as assert } from 'node:assert';

// Transitional policy, not a second scheduler. An old protected status can
// succeed only after the single admission job verifies the exact candidate.
// Keep these bridges until live branch protection is migrated and read back.
const legacyContexts = ['policy-integrity', 'applicable-change-evidence', 'candidate-integration-readiness'];

function jobBlocks(source) {
  // The repository's workflow contracts use block YAML job mappings. This is
  // intentionally bounded to the canonical two-space job declarations.
  const jobs = source.split(/^jobs:\s*$/m);
  assert.equal(jobs.length, 2, 'PR workflow must have exactly one jobs mapping');
  const blocks = new Map();
  const matches = [...jobs[1].matchAll(/^  ([a-z][a-z0-9-]*):\s*$/gm)];
  for (const [index, match] of matches.entries()) {
    const name = match[1];
    assert.ok(!blocks.has(name), 'duplicate PR job: ' + name);
    const end = matches[index + 1]?.index ?? jobs[1].length;
    const block = jobs[1].slice(match.index, end)
      .split('\n').filter(line => !/^\s*#/.test(line)).join('\n').trimEnd();
    blocks.set(name, block);
  }
  return blocks;
}

function requireText(block, text, message) {
  assert.ok(block.includes(text), message);
}

export function verifyPrAdmissionWorkflow(source) {
  const blocks = jobBlocks(source);
  assert.deepEqual([...blocks.keys()].sort(), ['targeted-validation', 'pr-admission', ...legacyContexts].sort(),
    'expected consolidated gate and temporary compatibility contexts');
  const admission = blocks.get('pr-admission');
  for (const [text, message] of [
    ['    name: pr-admission', 'stable required context'],
    ['    if: always()', 'admission must run after failed or skipped execution'],
    ['    needs: targeted-validation', 'admission must depend on selected execution'],
    ['    contents: read', 'candidate verification must be read-only'],
    ['    actions: read', 'artifact provenance must be readable'],
    ['    pull-requests: read', 'current PR identity must be readable'],
    ['          ref: ${{ github.sha }}', 'checkout exact candidate'],
    ['          persist-credentials: false', 'do not persist repository credentials'],
    ['          PLAN_ID: ${{ needs.targeted-validation.outputs.plan_artifact_id }}', 'require concrete plan artifact'],
    ['          SUMMARY_ID: ${{ needs.targeted-validation.outputs.summary_artifact_id }}', 'require concrete summary artifact'],
    ['"$PLAN_ID" != "$SUMMARY_ID"', 'require distinct immutable producer IDs'],
    ['artifact-ids: ${{ needs.targeted-validation.outputs.plan_artifact_id }}', 'download exact plan artifact'],
    ['artifact-ids: ${{ needs.targeted-validation.outputs.summary_artifact_id }}', 'download exact summary artifact'],
    ['TARGETED_RESULT: ${{ needs.targeted-validation.result }}', 'admission must consume actual producer conclusion'],
    ['test-results/admission-recomputed.json', 'independently recompute exact policy'],
    ['node tooling/validation/integration-receipt.mjs', 'verify policy, evidence and current integration candidate'],
    ['path: test-results/integration-receipt.json', 'retain exact candidate receipt'],
    ['if-no-files-found: error', 'missing receipt must fail'],
  ]) requireText(admission, text, message);
  assert.ok(!admission.includes('continue-on-error'), 'admission must not suppress failures');
  assert.ok(!admission.includes('needs.policy-integrity') && !admission.includes('needs.applicable-change-evidence'),
    'admission must independently verify evidence, not trust compatibility contexts');
  for (const name of legacyContexts) {
    const expected = [
      '  ' + name + ':',
      '    name: ' + name,
      '    if: always()',
      '    needs: pr-admission',
      '    runs-on: ubuntu-24.04',
      '    timeout-minutes: 2',
      '    steps:',
      '      - name: Require successful consolidated admission',
      '        env:',
      '          VF_ADMISSION_RESULT: ${{ needs.pr-admission.result }}',
      '        run: test "$VF_ADMISSION_RESULT" = success',
    ].join('\n');
    assert.equal(blocks.get(name), expected, name + ' must be an unconditional fail-closed status bridge only');
  }
}
