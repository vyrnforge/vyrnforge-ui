export function assertGeneratedOutputCurrent(actual, expected, target) {
  if (actual !== expected) {
    throw new Error(target + ' is stale; run pnpm generate:tokens');
  }
}
