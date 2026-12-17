import { strict as assert } from 'node:assert';

// Permanent protected PR context; reject reintroduction of legacy status jobs.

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
  assert.deepEqual([...blocks.keys()].sort(), ['route', 'targeted-validation', 'pr-admission'].sort(),
    'expected only selected execution and consolidated admission');
  const route = blocks.get('route');
  requireText(route, 'node tooling/impact/plan.mjs', 'routing must use canonical semantic impact');
  requireText(route, 'local: ${{ steps.route.outputs.summary_colocated }}', 'routing must use explicit local eligibility');
  requireText(blocks.get('targeted-validation'), "if: needs.route.outputs.local == 'false'", 'parallel fallback must require broad topology');
  const admission = blocks.get('pr-admission');
  for (const block of [route, admission]) {
    requireText(block, 'hasExactPrHistory', 'bounded checkout must prove exact PR history');
    requireText(block, "steps.pr-history.outputs.exact != 'true'", 'unproven shallow history requires recovery');
    requireText(block, 'fetch-depth: 0', 'recovery must fetch full history');
  }
  requireText(admission, "github.event_name == 'pull_request' && needs.route.outputs.independent_leaf == 'true' && 2 || 0", 'only independent PR leaves may use bounded evidence checkout');
  for (const [text, message] of [
    ['    name: pr-admission', 'stable required context'],
    ['    if: always()', 'admission must run after failed or skipped execution'],
    ['    needs: [route, targeted-validation]', 'admission must depend on routing and applicable execution'],
    ['test "$ROUTE_RESULT" = success', 'route must succeed'],
    ['true:skipped|false:success', 'require exact route and producer disposition'],
    ['uses: ./.github/actions/scoped-evidence', 'runner-local evidence must use shared executor'],
    ["require_local: 'true'", 'rerouted local execution must independently prove eligibility'],
    ['cp test-results/semantic-impact.json test-results/admission-plan/semantic-impact.json', 'retain local producer plan'],
    ['cp test-results/validation-summary/validation-summary.json test-results/admission-summary/validation-summary.json', 'retain local producer summary'],
    ['    contents: read', 'candidate verification must be read-only'],
    ['    actions: read', 'artifact provenance must be readable'],
    ['    pull-requests: read', 'current PR identity must be readable'],
    ['          ref: ${{ github.sha }}', 'checkout exact candidate'],
    ['          persist-credentials: false', 'do not persist repository credentials'],
    ["          PLAN_ID: ${{ needs.route.outputs.local == 'true' && steps.local-evidence.outputs.plan_artifact_id || needs.targeted-validation.outputs.plan_artifact_id }}", 'require concrete plan artifact'],
    ["          SUMMARY_ID: ${{ needs.route.outputs.local == 'true' && steps.local-evidence.outputs.summary_artifact_id || needs.targeted-validation.outputs.summary_artifact_id }}", 'require concrete summary artifact'],
    ['"$PLAN_ID" != "$SUMMARY_ID"', 'require distinct immutable producer IDs'],
    ['artifact-ids: ${{ needs.targeted-validation.outputs.plan_artifact_id }}', 'download exact plan artifact'],
    ['artifact-ids: ${{ needs.targeted-validation.outputs.summary_artifact_id }}', 'download exact summary artifact'],
    ["TARGETED_RESULT: ${{ needs.route.outputs.local == 'true' && steps.local-evidence.outcome || needs.targeted-validation.result }}", 'admission must consume actual producer conclusion'],
    ['test-results/admission-recomputed.json', 'independently recompute exact policy'],
    ['node tooling/validation/integration-receipt.mjs', 'verify policy, evidence and current integration candidate'],
    ['path: test-results/integration-receipt.json', 'retain exact candidate receipt'],
    ['if-no-files-found: error', 'missing receipt must fail'],
  ]) requireText(admission, text, message);
  assert.ok(!admission.includes('continue-on-error'), 'admission must not suppress failures');
  assert.ok(!admission.includes('needs.policy-integrity') && !admission.includes('needs.applicable-change-evidence'),
    'admission must independently verify evidence, not trust compatibility contexts');
}
