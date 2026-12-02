import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { browserPortNames, publicPackageNames } from '../package-model.mjs';
import { browserBuildProjects } from './browser-build-projects.mjs';

test('a React browser scope builds only its port and shared fixture dependencies', () => {
  assert.deepEqual(browserBuildProjects([{ port: 'react', components: 'button' }]), [
    '@vyrnforge/core', '@vyrnforge/web', '@vyrnforge/icons', '@vyrnforge/react',
  ]);
});

test('mixed scopes are deduplicated and full assurance includes every public package', () => {
  assert.deepEqual(browserBuildProjects([{ port: 'vue' }, { port: 'angular' }, { port: 'vue' }]), [
    '@vyrnforge/core', '@vyrnforge/web', '@vyrnforge/icons', '@vyrnforge/angular', '@vyrnforge/vue',
  ]);
  assert.deepEqual(browserBuildProjects(browserPortNames.map((port) => ({ port }))),
    publicPackageNames.map((name) => '@vyrnforge/' + name));
});

test('empty or unsupported scopes fail closed', () => {
  for (const scopes of [null, [], [{ port: 'unsupported' }], [{}]]) {
    assert.throws(() => browserBuildProjects(scopes));
  }
});
