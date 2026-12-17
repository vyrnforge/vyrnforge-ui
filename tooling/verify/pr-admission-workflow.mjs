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
  for (const [text, message] of [
    ['hasExactPrHistory', 'bounded checkout must prove exact PR history'],
    ["steps.pr-history.outputs.exact != 'true'", 'unproven shallow history requires recovery'],
    ['fetch-depth: 0', 'recovery must fetch full history'],
    ["fast: ${{ github.event_name == 'pull_request' && steps.route.outputs.summary_colocated == 'true' && steps.route.outputs.independent_leaf_profile != 'null' && steps.route.outputs.independent_leaf_profile != '' }}", 'fast route must remain ordinary PR independent leaf only'],
    ['uses: ./.github/actions/scoped-evidence', 'co-located route must execute real evidence'],
    ["require_local: 'true'", 'co-located plan must independently prove local eligibility'],
    ['TARGETED_RESULT: ${{ steps.local-evidence.outcome }}', 'route must consume actual producer result'],
    ['PLAN_ID: ${{ steps.local-evidence.outputs.plan_artifact_id }}', 'route must consume exact immutable plan'],
    ['SUMMARY_ID: ${{ steps.local-evidence.outputs.summary_artifact_id }}', 'route must consume exact immutable summary'],
    ['test-results/admission-recomputed.json', 'route must independently recompute policy'],
    ['node tooling/validation/integration-receipt.mjs', 'route must prove policy, evidence, provenance and candidate'],
    ['receipt_id: ${{ steps.fast-receipt.outputs.artifact-id }}', 'route must expose immutable receipt'],
    ['path: test-results/integration-receipt.json', 'route must retain receipt'],
    ['if-no-files-found: error', 'route missing receipt must fail'],
  ]) requireText(route, text, message);
  const fastRouteCondition = "github.event_name == 'pull_request' && steps.route.outputs.summary_colocated == 'true' && steps.route.outputs.independent_leaf_profile != 'null' && steps.route.outputs.independent_leaf_profile != ''";
  const stepBlocks = block => block.split(/^      - /m).slice(1);
  for (const name of ['uses: ./.github/actions/scoped-evidence', 'name: Use exact runner-local producer files', 'name: Require current integration candidate and issue evidence receipt', 'uses: actions/upload-artifact@']) {
    const matches = stepBlocks(route).filter(step => step.startsWith(name));
    assert.equal(matches.length, 1, 'missing or duplicate co-located step: ' + name);
    requireText(matches[0], 'if: ' + fastRouteCondition, 'co-located step must require explicit independent leaf');
  }
  assert.ok(!route.includes('continue-on-error'), 'route must not suppress failures');
  for (const [text, message] of [
    ['    name: pr-admission', 'stable required context'],
    ['    if: always()', 'admission must run after failed or skipped execution'],
    ['    needs: [route, targeted-validation]', 'admission must depend on routing and applicable execution'],
    ['test "$ROUTE_RESULT" = success', 'route must succeed'],
    ['true:true:pull_request|false:*', 'only ordinary PR local route may use receipt gate'],
    ['artifact-ids: ${{ needs.route.outputs.receipt_id }}', 'gate must download exact route receipt'],
    ['"$RECEIPT_ID" != "$PLAN_ID" && "$RECEIPT_ID" != "$SUMMARY_ID" && "$PLAN_ID" != "$SUMMARY_ID"', 'receipt must have distinct producer identity'],
    ['.runId == $run and .attempt == ($attempt | tonumber)', 'gate must reject stale receipt attempts'],
    ['.candidate == $candidate and .prHead == $head', 'gate must require exact current candidate and PR head'],
    ['(.artifacts[0].id | tostring) == $plan and (.artifacts[1].id | tostring) == $summary', 'gate must require exact plan and summary artifact identities'],
    ['.state == "open" and .head.sha == $head and .base.ref == $ref', 'gate must recheck live PR identity'],
    ['test "$current" = "$(jq -er \'.base\' "$receipt")"', 'gate must recheck live base'],
    ["if: needs.route.outputs.fast != 'true'\\n        with:\\n          ref: ${{ github.sha }}".replaceAll('\\n', '\n'), 'fast gate must not repeat checkout'],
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
  const gateSteps = stepBlocks(admission);
  for (const name of ['name: Require exact co-located receipt artifact identity', 'name: Recheck receipt identity and current PR without another checkout']) {
    const step = gateSteps.find(value => value.startsWith(name));
    requireText(step ?? '', "if: needs.route.outputs.fast == 'true'", 'receipt gate must run for fast route');
  }
  for (const step of gateSteps.filter(value => value.startsWith('uses: actions/download-artifact@'))) {
    if (step.includes('needs.route.outputs.receipt_id')) requireText(step, "if: needs.route.outputs.fast == 'true'", 'fast receipt must be downloaded');
    else requireText(step, "if: needs.route.outputs.fast != 'true'", 'broad producer download must not run for fast route');
  }
  for (const name of ['uses: actions/checkout@', 'uses: ./.github/actions/scoped-evidence', 'uses: actions/setup-node@', 'name: Require current integration candidate and issue evidence receipt', 'uses: actions/upload-artifact@']) {
    const matches = gateSteps.filter(step => step.startsWith(name));
    assert.equal(matches.length, 1, 'missing or duplicate conservative gate step: ' + name);
    requireText(matches[0], "if: needs.route.outputs.fast != 'true'", 'fast gate must not repeat full admission');
  }
  assert.ok(!admission.includes('continue-on-error'), 'admission must not suppress failures');
  assert.ok(!admission.includes('needs.policy-integrity') && !admission.includes('needs.applicable-change-evidence'),
    'admission must independently verify evidence, not trust compatibility contexts');
}
