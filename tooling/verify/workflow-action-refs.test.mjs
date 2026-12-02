import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { requireImmutableExternalActionRefs, verifyWorkflowActionRefs } from './workflow-action-refs.mjs';

const sha = '0123456789abcdef0123456789abcdef01234567';
test('action pin oracle checks common step and reusable-job syntax with comments and quotes', () => {
  const check = (value) => requireImmutableExternalActionRefs(value, 'fixture.yml');
  for (const value of [
    '      - uses: actions/checkout@' + sha + ' # v7',
    '        uses: "actions/checkout@' + sha + '"',
    "    'uses': 'owner/repo/nested/action@" + sha + "' # note",
    '    uses: owner/repo/.github/workflows/check.yml@' + sha,
    '    uses: ./.github/actions/setup',
    '    uses: ./.github/workflows/check.yml',
    '      # - uses: actions/checkout@main',
  ]) assert.doesNotThrow(() => check(value), value);
  for (const value of [
    '      - uses: actions/checkout@v7',
    '        uses: "actions/checkout@main"',
    "    'uses': 'owner/repo/action@short'",
    '    uses: owner/repo/.github/workflows/check.yml@main',
    '    uses: actions/checkout@' + sha.slice(1),
    '    uses: >',
    '    uses: ' + '$' + '{{ inputs.action }}',
    '    uses: docker://image:latest',
    '    uses: actions/checkout@' + sha + ' unexpected',
  ]) assert.throws(() => check(value), /workflow contract: fixture\.yml line 1:/, value);
});

test('action pin oracle checks newly added workflows and nested local action manifests', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'vf-workflow-action-refs-'));
  try {
    await mkdir(path.join(root, '.github/workflows'), { recursive: true });
    await mkdir(path.join(root, '.github/actions/new/nested'), { recursive: true });
    const workflow = path.join(root, '.github/workflows/new.yaml');
    const action = path.join(root, '.github/actions/new/nested/action.yml');
    await writeFile(workflow, '      - uses: actions/checkout@main\n');
    await writeFile(action, '      - uses: actions/setup-node@' + sha + '\n');
    await assert.rejects(verifyWorkflowActionRefs(root), /new\.yaml.*full commit SHA/);
    await writeFile(workflow, '      - uses: actions/checkout@' + sha + '\n');
    await writeFile(action, '      - uses: actions/setup-node@v7\n');
    await assert.rejects(verifyWorkflowActionRefs(root), /action\.yml.*full commit SHA/);
    await writeFile(action, '      - uses: actions/setup-node@' + sha + '\n');
    assert.deepEqual(await verifyWorkflowActionRefs(root), [action, workflow].sort());
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// QA probe: existing tooling-test-only change must not select product evidence.
