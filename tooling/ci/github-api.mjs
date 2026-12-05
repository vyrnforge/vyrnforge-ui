/**
 * Retry transient GitHub REST failures without hiding permanent permission errors.
 * The caller owns request concurrency; this helper owns one request's backoff.
 */
export async function requestWithBackoff(url, {
  method = 'GET',
  headers = {},
  fetchImpl = fetch,
  wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); }),
  maxAttempts = 4
} = {}) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new Error('maxAttempts must be positive');

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, { method, headers });
    } catch (error) {
      if (attempt === maxAttempts - 1) throw error;
      await wait(1000 * (2 ** attempt));
      continue;
    }

    if (response.ok || attempt === maxAttempts - 1) return response;
    const body = response.status === 403 ? await response.clone().text() : '';
    const rateLimited = response.status === 429 ||
      (response.status === 403 && /secondary rate limit|rate limit exceeded|API rate limit exceeded/i.test(body));
    const transient = rateLimited || response.status >= 500;
    if (!transient) return response;

    const after = Number(response.headers.get('retry-after'));
    const retryAfterMs = Number.isFinite(after) && after > 0 ? after * 1000 : 0;
    const backoffMs = (rateLimited ? 15_000 : 1000) * (2 ** attempt);
    await wait(Math.min(120_000, Math.max(backoffMs, retryAfterMs)));
  }
  throw new Error('unreachable retry state');
}

/** Maps with bounded concurrency, retaining input order and rejecting on errors. */
export async function mapLimited(items, limit, callback) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('limit must be positive');
  const result = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      result[index] = await callback(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return result;
}

class InventoryChangedError extends Error {}

/** Read a bounded, complete REST inventory before a destructive operation. */
export async function listCompletePages(get, endpoint, { key = null, maxPages = 50, identity = item => item.id } = {}) {
  if (!Number.isSafeInteger(maxPages) || maxPages < 1) throw new Error('maxPages must be positive');
  const values = [];
  const seen = new Set();
  let total;
  for (let page = 1; page <= maxPages; page += 1) {
    const separator = endpoint.includes('?') ? '&' : '?';
    const data = await get(`${endpoint}${separator}per_page=100&page=${page}`);
    const items = key ? data?.[key] : data;
    if (!Array.isArray(items) || items.length > 100) throw new Error('Invalid GitHub inventory for ' + endpoint);
    if (key) {
      if (!Number.isSafeInteger(data.total_count) || data.total_count < 0) {
        throw new Error('Missing or invalid GitHub inventory count for ' + endpoint);
      }
      if (total !== undefined && total !== data.total_count) {
        throw new InventoryChangedError('Unstable GitHub inventory count for ' + endpoint);
      }
      total = data.total_count;
    }
    for (const item of items) {
      const id = item && identity(item);
      if ((typeof id !== 'string' && !Number.isSafeInteger(id)) || id === '') {
        throw new Error('Missing GitHub inventory identity for ' + endpoint);
      }
      if (seen.has(String(id))) throw new InventoryChangedError('Repeated GitHub inventory identity for ' + endpoint);
      seen.add(String(id));
      values.push(item);
    }
    if (total !== undefined && values.length > total) throw new InventoryChangedError('GitHub inventory exceeds declared count for ' + endpoint);
    if (items.length < 100 || (total !== undefined && values.length === total)) {
      if (total !== undefined && values.length !== total) throw new InventoryChangedError('Incomplete GitHub inventory for ' + endpoint);
      return values;
    }
  }
  throw new Error('GitHub API pagination incomplete for ' + endpoint);
}

/** Retry an unstable inventory from page one; never use a partial or deduplicated snapshot. */
export async function readStableInventory(get, endpoint, {
  maxAttempts = 3,
  wait = (milliseconds) => new Promise(resolve => { setTimeout(resolve, milliseconds); }),
  ...options
} = {}) {
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) throw new Error('maxAttempts must be positive');
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await listCompletePages(get, endpoint, options);
    } catch (error) {
      if (!(error instanceof InventoryChangedError) || attempt === maxAttempts) throw error;
      await wait(1000 * attempt);
    }
  }
  throw new Error('unreachable inventory retry state');
}
