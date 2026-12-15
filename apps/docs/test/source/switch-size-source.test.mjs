import { expect, it } from 'vitest';
import { defaultsFor, normalizeConfiguration } from '../../playground-config.mjs';
import { switchPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';

it('keeps all explicit Switch size selections in generated usage, including medium', () => {
  const fields = switchPlayground.fields;
  const defaults = defaultsFor(fields);
  expect(defaults.size).toBe('md');
  for (const size of ['sm', 'md', 'lg']) {
    const config = normalizeConfiguration(fields, { ...defaults, size });
    expect(config.size).toBe(size);
    expect(switchPlayground.source(config)).toContain('size="' + size + '"');
  }
});
