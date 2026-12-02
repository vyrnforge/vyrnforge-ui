import assert from 'node:assert/strict';
import { test } from 'vitest';
import { publicPackageNames } from '../package-model.mjs';
import { selectVerificationPackages } from './package-scope.mjs';

test('explicit full assurance cannot inherit a narrowed or private package scope', () => {
  for (const environmentScope of ['react', 'graphics', 'invalid']) {
    assert.deepEqual(selectVerificationPackages({ args: ['--all-public'], environmentScope }), [...publicPackageNames]);
  }
  assert.deepEqual(selectVerificationPackages({ args: [], environmentScope: '' }), [...publicPackageNames]);
});

test('explicit and environment selection share normalization and private ownership rules', () => {
  assert.deepEqual(selectVerificationPackages({ args: ['--packages', 'vue, react,vue'], environmentScope: 'web' }), ['react', 'vue']);
  assert.deepEqual(selectVerificationPackages({ args: [], environmentScope: 'graphics,web', privatePackages: ['graphics'] }), ['graphics', 'web']);
  assert.throws(() => selectVerificationPackages({ args: [], environmentScope: 'graphics' }), /Unknown/);
});

test('malformed scopes cannot become successful empty or accidental broad execution', () => {
  for (const args of [['--packages'], ['--packages', '--local'], ['--packages', ' , '], ['--packages', 'web,'], ['--all-public', '--packages', 'web'], ['--packages', 'web', '--packages', 'react']]) {
    assert.throws(() => selectVerificationPackages({ args, environmentScope: 'web' }));
  }
});
