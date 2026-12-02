import { describe, expect, it, vi, beforeEach } from 'vitest';

const oracle = vi.hoisted(() => ({
  include: vi.fn(),
  analyze: vi.fn(),
  disableRules: vi.fn(),
  withTags: vi.fn(),
  attached: vi.fn(),
  assertViolations: vi.fn(),
}));
vi.mock('@axe-core/playwright', () => ({
  default: class {
    include(selector) { oracle.include(selector); return this; }
    disableRules(rules) { oracle.disableRules(rules); return this; }
    withTags(tags) { oracle.withTags(tags); return this; }
    analyze() { return oracle.analyze(); }
  },
}));
vi.mock('@playwright/test', () => ({
  expect: () => ({ toBeAttached: oracle.attached, toEqual: oracle.assertViolations }),
}));

import { expectNoAxeViolations } from './accessibility.mjs';

beforeEach(() => {
  vi.resetAllMocks();
  oracle.analyze.mockResolvedValue({ violations: [] });
});

describe('shared structural accessibility oracle', () => {
  it('checks each distinct CSS scope exists and includes it independently in one scan', async () => {
    const page = { locator: vi.fn((selector) => ({ first: () => selector })) };
    await expectNoAxeViolations(page, { include: ['#first', '#second', '#first'], tags: ['wcag2a'] });
    expect(page.locator.mock.calls).toEqual([['#first'], ['#second']]);
    expect(oracle.attached).toHaveBeenCalledTimes(2);
    expect(oracle.include.mock.calls).toEqual([['#first'], ['#second']]);
    expect(oracle.withTags).toHaveBeenCalledWith(['wcag2a']);
    expect(oracle.analyze).toHaveBeenCalledTimes(1);
    expect(oracle.assertViolations).toHaveBeenCalledWith([]);
  });

  it('rejects invalid or absent scope instead of reporting an empty successful scan', async () => {
    await expect(expectNoAxeViolations({}, { include: [] })).rejects.toThrow(/nonempty CSS scope/);
    await expect(expectNoAxeViolations({}, { include: [''] })).rejects.toThrow(/nonempty CSS scope/);
    oracle.attached.mockRejectedValueOnce(new Error('missing scope'));
    const page = { locator: () => ({ first: () => ({}) }) };
    await expect(expectNoAxeViolations(page, { include: '#missing' })).rejects.toThrow('missing scope');
    expect(oracle.analyze).not.toHaveBeenCalled();
  });
});
