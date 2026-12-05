import { describe, expect, test } from 'vitest';
import { listCompletePages, readStableInventory, mapLimited, requestWithBackoff } from './github-api.mjs';

function response(status, message = '', headers = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (name) => headers[name] ?? null },
    clone: () => ({ text: async () => message })
  };
}

describe('GitHub API retry and concurrency', () => {
  test('retries secondary 403 rate limits with backoff', async () => {
    const attempts = [];
    const waits = [];
    const result = await requestWithBackoff('/repo', {
      fetchImpl: async () => { attempts.push(true); return attempts.length === 1 ? response(403, 'You have exceeded a secondary rate limit') : response(200); },
      wait: async (ms) => waits.push(ms)
    });
    expect(result.status).toBe(200);
    expect(attempts).toHaveLength(2);
    expect(waits).toEqual([15000]);
  });

  test('respects Retry-After and retries 429', async () => {
    let calls = 0;
    const waits = [];
    await requestWithBackoff('/repo', {
      fetchImpl: async () => ++calls === 1 ? response(429, '', { 'retry-after': '42' }) : response(204),
      wait: async (ms) => waits.push(ms)
    });
    expect(calls).toBe(2);
    expect(waits).toEqual([42000]);
  });

  test('does not retry authorization failures or missing resources', async () => {
    for (const status of [403, 404]) {
      let calls = 0;
      const value = await requestWithBackoff('/repo', {
        fetchImpl: async () => { calls++; return response(status, 'Resource not accessible by integration'); },
        wait: async () => { throw new Error('unexpected retry'); }
      });
      expect(value.status).toBe(status);
      expect(calls).toBe(1);
    }
  });

  test('retries 5xx but caps attempts', async () => {
    let calls = 0;
    const waits = [];
    const value = await requestWithBackoff('/repo', {
      fetchImpl: async () => { calls++; return response(503); },
      maxAttempts: 3,
      wait: async (ms) => waits.push(ms)
    });
    expect(value.status).toBe(503);
    expect(calls).toBe(3);
    expect(waits).toEqual([1000, 2000]);
  });

  test('bounds simultaneous work and retains result order', async () => {
    let active = 0;
    let peak = 0;
    const mapped = await mapLimited([1, 2, 3, 4, 5], 2, async (number) => {
      active++;
      peak = Math.max(active, peak);
      await Promise.resolve();
      active--;
      return number * 2;
    });
    expect(mapped).toEqual([2, 4, 6, 8, 10]);
    expect(peak).toBeLessThanOrEqual(2);
  });
});


describe('complete destructive-operation inventories', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({ id: i + 1 }));
  test('collects all keyed records and verifies declared total', async () => {
    const pages = [{ total_count: 101, workflow_runs: items }, { total_count: 101, workflow_runs: [{ id: 101 }] }];
    expect(await listCompletePages(async () => pages.shift(), '/actions/runs', { key: 'workflow_runs' })).toHaveLength(101);
  });
  test('rejects missing, short, changing and duplicate keyed inventories', async () => {
    for (const pages of [
      [{ total_count: 0 }],
      [{ total_count: 2, workflow_runs: [{ id: 1 }] }],
      [{ total_count: 101, workflow_runs: items }, { total_count: 102, workflow_runs: [{ id: 101 }] }],
      [{ total_count: 101, workflow_runs: items }, { total_count: 101, workflow_runs: [{ id: 1 }] }],
    ]) {
      await expect(listCompletePages(async () => pages.shift(), '/actions/runs', { key: 'workflow_runs' })).rejects.toThrow();
    }
  });
  test('array endpoints use stable identity and reject a truncated page budget', async () => {
    expect(await listCompletePages(async () => [{ name: 'main' }], '/branches', { identity: item => item.name })).toEqual([{ name: 'main' }]);
    await expect(listCompletePages(async () => items, '/issues', { maxPages: 1 })).rejects.toThrow(/pagination incomplete/);
    await expect(listCompletePages(async () => [{ id: 1 }, { id: 1 }], '/issues')).rejects.toThrow(/Repeated/);
  });
});

describe('bounded recovery from concurrent pagination changes', () => {
  const first = Array.from({ length: 100 }, (_, i) => ({ id: i + 1 }));
  test('restarts from page one rather than merging an unstable issue inventory', async () => {
    const pages = [first, [{ id: 100 }], first, [{ id: 101 }]];
    const requested = [];
    const waits = [];
    const result = await readStableInventory(async endpoint => { requested.push(endpoint); return pages.shift(); }, '/issues?state=all', { wait: async ms => waits.push(ms) });
    expect(requested.map(value => Number(new URLSearchParams(value.split('?')[1]).get('page')))).toEqual([1, 2, 1, 2]);
    expect(result.map(item => item.id)).toEqual(Array.from({ length: 101 }, (_, i) => i + 1));
    expect(waits).toEqual([1000]);
  });

  test('retries count changes but fails closed on persistent duplicates and malformed data', async () => {
    const pages = [{ total_count: 101, workflow_runs: first }, { total_count: 102, workflow_runs: [{ id: 101 }] }, { total_count: 1, workflow_runs: [{ id: 102 }] }];
    expect(await readStableInventory(async () => pages.shift(), '/actions/runs', { key: 'workflow_runs', wait: async () => {} })).toEqual([{ id: 102 }]);
    let calls = 0;
    await expect(readStableInventory(async () => { calls++; return [{ id: 1 }, { id: 1 }]; }, '/issues', { maxAttempts: 2, wait: async () => {} })).rejects.toThrow(/Repeated/);
    expect(calls).toBe(2);
    calls = 0;
    await expect(readStableInventory(async () => { calls++; return [{}]; }, '/issues', { wait: async () => {} })).rejects.toThrow(/Missing/);
    expect(calls).toBe(1);
  });
});
