import assert from 'node:assert/strict';
import { test } from 'vitest';
import { parseArtifactArgs } from './artifact-cli.mjs';

test('artifact CLI requires explicit restricted output or silent verification', () => {
  assert.equal(parseArtifactArgs(['packages', '--verify-only'], {}).kind, 'packages');
  assert.deepEqual(parseArtifactArgs(['packages', '--packages', 'web,core', '--verify-only'], {}).packages, ['core', 'web']);
  assert.equal(parseArtifactArgs(['bundles', '--all-components', '--verify-only'], {}).allComponents, true);
  assert.deepEqual(parseArtifactArgs(['bundles', '--components', 'tabs,button', '--verify-only'], {}).components, ['button', 'tabs']);
  for (const args of [
    ['packages'], ['packages', '--output', 'x', '--verify-only'],
    ['packages', '--packages', 'invalid', '--verify-only'], ['bundles', '--packages', 'web', '--verify-only'],
    ['bundles', '--all-components', '--all-components', '--verify-only'],
    ['bundles', '--components', 'button,button', '--verify-only'],
    ['bundles', '--components', 'button', '--all-components', '--verify-only'],
  ]) assert.throws(() => parseArtifactArgs(args, {}));
  assert.throws(() => parseArtifactArgs(['bundles', '--output', '/private/report.json'], { CI: 'true' }));
});
