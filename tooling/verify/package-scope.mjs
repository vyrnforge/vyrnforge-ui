import { publicPackageNames } from '../package-model.mjs';

// Packed verification and API reports share selection syntax. Private
// candidate roots are admitted only by the verifier that owns them.
export function selectVerificationPackages({
  args = process.argv.slice(2),
  environmentScope = process.env.VF_PACKAGE_SCOPE,
  privatePackages = [],
  label = 'package',
} = {}) {
  const index = args.indexOf('--packages');
  const all = args.includes('--all-public');
  if (index !== args.lastIndexOf('--packages') || (all && index !== -1)) {
    throw new Error(`Conflicting ${label} package scope options`);
  }
  if (all) return [...publicPackageNames];
  if (index !== -1 && (args[index + 1] === undefined || args[index + 1].startsWith('--'))) {
    throw new Error(`Missing ${label} --packages value`);
  }
  const raw = index === -1 ? environmentScope ?? '' : args[index + 1];
  if (!raw.trim()) return [...publicPackageNames];
  const names = raw.split(',').map((name) => name.trim());
  if (names.some((name) => !name)) throw new Error(`Invalid empty ${label} package scope entry`);
  const allowed = new Set([...publicPackageNames, ...privatePackages]);
  const unknown = names.filter((name) => !allowed.has(name));
  if (unknown.length) throw new Error(`Unknown ${label} scope: ${unknown.join(', ')}`);
  return [...new Set(names)].sort();
}
