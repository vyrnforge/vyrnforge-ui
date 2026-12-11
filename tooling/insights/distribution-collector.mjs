import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { byteCounts, classifyPackageFile, readPackageArchive, sha256 } from './package-archive.mjs';
import { canonicalJson } from './contract.mjs';

export const packageCategories = Object.freeze(['javascript', 'css', 'declarations', 'sourceMaps', 'assets', 'other']);
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function distributionTotals(records, archiveBytes) {
  const byCategory = Object.fromEntries(packageCategories.map(category => [category, 0]));
  const seen = new Set();
  for (const record of records) {
    if (seen.has(record.path) || record.category !== classifyPackageFile(record.path) ||
        !packageCategories.includes(record.category) ||
        ![record.bytes, record.gzipBytes, record.brotliBytes].every(n => Number.isSafeInteger(n) && n >= 0) ||
        !/^[a-f0-9]{64}$/u.test(record.sha256)) throw new Error('Invalid distribution record');
    seen.add(record.path);
    byCategory[record.category] += record.bytes;
  }
  const payloadBytes = Object.values(byCategory).reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(payloadBytes) || !Number.isSafeInteger(archiveBytes) ||
      payloadBytes > archiveBytes) throw new Error('Distribution payload does not reconcile');
  return { fileCount: records.length, payloadBytes, archiveOverheadBytes: archiveBytes - payloadBytes, byCategory };
}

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

export function validateDistribution(payload) {
  const totals = distributionTotals(payload.records, payload.archiveBytes);
  for (const [key, value] of Object.entries(totals)) {
    if (canonicalJson(value) !== canonicalJson(payload[key])) throw new Error('Distribution totals mismatch');
  }
  const manifest = payload.records.find(record => record.path === 'package.json');
  if (!manifest || manifest.sha256 !== payload.manifestSha256 ||
      !/^[a-f0-9]{64}$/u.test(payload.tarballSha256) ||
      !Number.isSafeInteger(payload.tarballBytes) || payload.tarballBytes <= 0 ||
      new Set(payload.publicEntrypoints).size !== payload.publicEntrypoints.length) throw new Error('Invalid distribution provenance');
  return payload;
}
