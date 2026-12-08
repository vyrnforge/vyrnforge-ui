import assert from 'node:assert/strict';
import { test } from 'vitest';
import { publicPackageNames } from '../package-model.mjs';
import { selectVerificationPackages } from './package-scope.mjs';

test('explicit full assurance cannot inherit a narrowed or private package scope', () => {
  for (const environmentScope of ['react', 'unsupported', 'invalid']) {
    assert.deepEqual(selectVerificationPackages({ args: ['--all-public'], environmentScope }), [...publicPackageNames]);
  }
  assert.deepEqual(selectVerificationPackages({ args: [], environmentScope: '' }), [...publicPackageNames]);
});

test('explicit and environment selection share normalization and reject non-public packages', () => {
  assert.deepEqual(selectVerificationPackages({ args: ['--packages', 'vue, react,vue'], environmentScope: 'web' }), ['react', 'vue']);
  assert.throws(() => selectVerificationPackages({ args: [], environmentScope: 'unsupported' }), /Unknown/);
});

test('malformed scopes cannot become successful empty or accidental broad execution', () => {
  for (const args of [['--packages'], ['--packages', ''], ['--packages', '   '], ['--packages', '--local'], ['--packages', ' , '], ['--packages', 'web,'], ['--all-public', '--packages', 'web'], ['--packages', 'web', '--packages', 'react']]) {
    assert.throws(() => selectVerificationPackages({ args, environmentScope: 'web' }));
  }
});
