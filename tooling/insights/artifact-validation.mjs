import { isDeepStrictEqual } from 'node:util';
import { classifyPackageFile } from './package-archive.mjs';

export const packageCategories = Object.freeze(['javascript', 'css', 'declarations', 'sourceMaps', 'assets', 'other']);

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

export function validateDistribution(payload) {
  const totals = distributionTotals(payload.records, payload.archiveBytes);
  for (const [key, value] of Object.entries(totals)) {
    if (!isDeepStrictEqual(value, payload[key])) throw new Error('Distribution totals mismatch');
  }
  const manifest = payload.records.find(record => record.path === 'package.json');
  if (!manifest || manifest.sha256 !== payload.manifestSha256 ||
      !/^[a-f0-9]{64}$/u.test(payload.tarballSha256) ||
      !Number.isSafeInteger(payload.tarballBytes) || payload.tarballBytes <= 0 ||
      new Set(payload.publicEntrypoints).size !== payload.publicEntrypoints.length) throw new Error('Invalid distribution provenance');
  return payload;
}

export function bundleTotals(files, inputs) {
  const inputPaths = new Set(inputs.map(input => input.path));
  if (inputPaths.size !== inputs.length || inputs.some(input => !Number.isSafeInteger(input.bytes) || input.bytes < 0)) {
    throw new Error('Invalid bundle input evidence');
  }
  const seen = new Set();
  const totals = Object.fromEntries(['javascript', 'css', 'assets', 'other'].map(kind =>
    [kind, { bytes: 0, gzipBytes: 0, brotliBytes: 0 }]));
  for (const file of files) {
    if (seen.has(file.path) || !totals[file.category] || file.category !== classifyPackageFile(file.path) ||
        !/^[a-f0-9]{64}$/u.test(file.sha256) ||
        ![file.bytes, file.gzipBytes, file.brotliBytes].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new Error('Invalid bundle output');
    }
    seen.add(file.path);
    const retained = new Set();
    for (const input of file.retainedInputs) {
      if (!inputPaths.has(input.path) || retained.has(input.path) || !Number.isSafeInteger(input.bytesInOutput) ||
          input.bytesInOutput < 0) throw new Error('Invalid retained input');
      retained.add(input.path);
    }
    if (file.retainedInputs.reduce((sum, input) => sum + input.bytesInOutput, 0) > file.bytes) {
      throw new Error('Retained input contributions exceed emitted output');
    }
    for (const key of ['bytes', 'gzipBytes', 'brotliBytes']) totals[file.category][key] += file[key];
  }
  if (Object.values(totals).some(values => Object.values(values).some(value => !Number.isSafeInteger(value)))) throw new Error('Bundle total overflow');
  return totals;
}

const metric = (name, unit, value, status = 'measured') => ({ name, unit, status, value: status === 'measured' ? value : null });
export const unavailableMetrics = (kind, status) => (kind === 'distribution' ? distributionMetrics(null) : bundleMetrics(null))
  .map(item => ({ ...item, status, value: null }));

export function distributionMetrics(data) {
  return [
    metric('tarballBytes', 'bytes', data?.tarballBytes),
    metric('unpackedPayloadBytes', 'bytes', data?.payloadBytes),
    metric('uncompressedArchiveOverheadBytes', 'bytes', data?.archiveOverheadBytes),
    metric('fileCount', 'files', data?.fileCount),
    metric('publicEntrypointCount', 'entrypoints', data?.publicEntrypoints.length),
    ...['javascript', 'css', 'declarations', 'sourceMaps', 'assets', 'other'].map(category =>
      metric(category + 'Bytes', 'bytes', data?.byCategory[category])),
  ];
}

export function bundleMetrics(data) {
  return ['javascript', 'css', 'assets', 'other'].flatMap(category =>
    ['bytes', 'gzipBytes', 'brotliBytes'].map(key => metric(category + key[0].toUpperCase() + key.slice(1),
      'bytes', data?.totals[category][key])));
}


const validPath = value => typeof value === 'string' && value.length > 0 && !value.includes('\\') &&
  !value.includes('\0') && value.split('/').every(part => part && part !== '.' && part !== '..');
const validDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const stringSet = value => Array.isArray(value) && value.every(item => typeof item === 'string' && item.length > 0) &&
  new Set(value).size === value.length;
const dependencyMap = value => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.entries(value).every(([key, range]) => key.length > 0 && typeof range === 'string' && range.length > 0);

export function validateArtifactPayload(kind, data, status, metrics) {
  const observed = status === 'measured' || status === 'partial';
  if (observed) {
    if (kind === 'distribution') {
      validateDistribution(data);
      if (typeof data.name !== 'string' || typeof data.version !== 'string' ||
          !stringSet(data.publicEntrypoints) || data.records.some(file => !validPath(file.path) || !validDigest(file.sha256)) ||
          !count(data.archiveBytes) || data.archiveBytes % 512 !== 0 || data.archiveOverheadBytes < 1024 ||
          ![data.dependencies, data.optionalDependencies, data.peerDependencies].every(dependencyMap) ||
          data.shippedMinification !== 'unestablished' ||
          data.compressionUnit !== 'individual regular file; not a combined transfer') throw new Error('Invalid distribution payload');
    } else {
      if (!Array.isArray(data.files) || !data.files.length || !Array.isArray(data.inputs) ||
          data.inputs.some(input => !validPath(input.path) || !validDigest(input.sha256)) ||
          data.files.some(file => !validPath(file.path) || !stringSet(file.externalImports) || !stringSet(file.exports)) ||
          !isDeepStrictEqual(bundleTotals(data.files, data.inputs), data.totals)) {
        throw new Error('Invalid bundle payload');
      }
    }
  }
  const expected = observed ? (kind === 'distribution' ? distributionMetrics(data) : bundleMetrics(data))
    : unavailableMetrics(kind, status);
  if (metrics.length !== expected.length) throw new Error('Missing artifact metrics');
  for (const item of expected) {
    const actual = metrics.find(metric => metric.name === item.name);
    if (!actual || actual.unit !== item.unit ||
        (status === 'partial' && actual.status !== 'measured' ? actual.value !== null : !isDeepStrictEqual(actual, item))) {
      throw new Error('Artifact metrics do not reconcile');
    }
  }
}
