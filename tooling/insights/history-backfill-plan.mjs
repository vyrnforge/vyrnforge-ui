// Explicit bounded selection only. Older source revisions may not contain
// the Phase 04 collector entrypoint; compatibility must be reviewed before
// dispatch. This planner never executes or claims a measurement.
export function planHistoricalBackfill(checkpoints, { limit = 3 } = {}) {
  const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 3 ||
      !Array.isArray(checkpoints) || checkpoints.length === 0 || checkpoints.length > limit) {
    throw new Error('Backfill selection exceeds reviewed bound');
  }
  const seen = new Set();
  return checkpoints.map(row => {
    if (!row || Object.keys(row).sort().join(',') !== 'base,source' ||
        !oid(row.source) || !oid(row.base) || row.source === row.base || seen.has(row.source)) {
      throw new Error('Invalid or duplicate backfill checkpoint');
    }
    seen.add(row.source);
    return { source: row.source, base: row.base, status: 'notExecuted',
      compatibility: 'unreviewed', execution: 'manual-private-only' };
  });
}
