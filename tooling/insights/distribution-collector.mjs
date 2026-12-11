import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { byteCounts, classifyPackageFile, readPackageArchive, sha256 } from './package-archive.mjs';
import { distributionTotals } from './artifact-validation.mjs';
export { distributionTotals, validateDistribution } from './artifact-validation.mjs';
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function collectDistribution(tarball, installedRoot, expectedName, expectedVersion) {
  const archive = readPackageArchive(tarball);
  const manifestBytes = archive.files.get('package.json');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  if (manifest.name !== expectedName || manifest.version !== expectedVersion || manifest.private === true) {
    throw new Error('Packed manifest identity mismatch');
  }
  if (manifest.exports && Object.keys(manifest.exports).some(key => key.includes('*'))) {
    throw new Error('Wildcard public entrypoints require a separate inventory policy');
  }
  const root = realpathSync(installedRoot);
  const records = [...archive.files].sort(([a], [b]) => sort(a, b)).map(([file, bytes]) => {
    const target = path.join(root, file);
    if (!lstatSync(target).isFile() || realpathSync(target) !== target || !readFileSync(target).equals(bytes)) {
      throw new Error('Installed payload does not match exact packed artifact');
    }
    return { path: file, category: classifyPackageFile(file), ...byteCounts(bytes) };
  });
  return {
    name: manifest.name, version: manifest.version, manifestSha256: sha256(manifestBytes),
    tarballSha256: archive.tarballSha256, tarballBytes: archive.tarballBytes, archiveBytes: archive.archiveBytes,
    ...distributionTotals(records, archive.archiveBytes),
    publicEntrypoints: Object.keys(manifest.exports ?? {}).sort(),
    dependencies: manifest.dependencies ?? {}, optionalDependencies: manifest.optionalDependencies ?? {},
    peerDependencies: manifest.peerDependencies ?? {}, peerDependenciesMeta: manifest.peerDependenciesMeta ?? {},
    sideEffects: manifest.sideEffects ?? null, records,
    compressionUnit: 'individual regular file; not a combined transfer',
    shippedMinification: 'unestablished',
  };
}

