import assert from 'node:assert/strict';
import { test } from 'vitest';
import { browserPortNames } from '../package-model.mjs';
import { runBrowserMatrix } from './run-browser-matrix.mjs';

test('full browser matrix ignores inherited component and exact-spec selection and requires fresh fixtures', () => {
  const calls = [];
  runBrowserMatrix({
    run: (_command, args, options) => calls.push({ args, env: options.env }),
    env: { VF_COMPONENT_PORT: 'react', VF_COMPONENTS: 'button', VF_COMPONENT_SPEC_FILES: '["old.spec.mjs"]', OTHER: 'retained' },
    write: () => {},
  });
  assert.deepEqual(calls.map(({ env }) => env.VF_COMPONENT_PORT), browserPortNames);
  for (const { args, env } of calls) {
    assert.deepEqual(args, ['exec', 'playwright', 'test']);
    assert.equal(env.VF_COMPONENTS, '');
    assert.equal(env.VF_COMPONENT_SPEC_FILES, 'null');
    assert.equal(env.VF_BROWSER_FRESH_SERVER, 'true');
    assert.equal(env.OTHER, 'retained');
  }
});
