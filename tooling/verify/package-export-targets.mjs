// Traverse conditional and fallback package export targets; null blocks a target.
export function flattenExportTargets(value, targets = []) {
  if (typeof value === 'string') targets.push(value);
  else if (value && typeof value === 'object') {
    for (const nested of Object.values(value)) flattenExportTargets(nested, targets);
  }
  return targets;
}
