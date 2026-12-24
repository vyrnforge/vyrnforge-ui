import assert from 'node:assert/strict';
import { test } from 'vitest';
import { aggregateImports } from '../../build/projected.mjs';

test('aggregate styles retain indirect and ordered imports and add newly published members once', () => {
  const imports = new Map([
    ['styles.css', ['base.css']],
    ['base.css', ['controls/text.css']],
    ['controls/text.css', []],
    ['controls/new.css', ['controls/text.css']],
  ]);
  const styles = ['controls/text.css', 'controls/new.css', 'controls/new.css'];
  assert.deepEqual(aggregateImports(imports, 'styles.css', styles), ["@import './controls/new.css';"]);
  assert.throws(() => aggregateImports(imports, 'styles.css', ['missing.css']), /Missing projected stylesheet/);
});
