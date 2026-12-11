import assert from 'node:assert/strict';
import { test } from 'vitest';
import { gzipSync } from 'node:zlib';
import { classifyPackageFile, readPackageArchive, byteCounts } from './package-archive.mjs';
import { distributionTotals } from './distribution-collector.mjs';

function entry(name, data = '', type = '0') {
  const payload = Buffer.from(data);
  const header = Buffer.alloc(512);
  header.write(name);
  header.write('0000644\0', 100);
  header.write(payload.length.toString(8).padStart(11, '0') + '\0', 124);
  header.fill(32, 148, 156);
  header.write(type, 156);
  header.write('ustar\0', 257);
  header.write('00', 263);
  const checksum = header.reduce((a, b) => a + b, 0);
  header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148);
  return Buffer.concat([header, payload, Buffer.alloc((512 - payload.length % 512) % 512)]);
}
const tar = (...entries) => gzipSync(Buffer.concat([entry('package/package.json', '{}'), ...entries, Buffer.alloc(1024)]));
test('exclusive payload classification, compressed units and reconciliation', () => {
  const result = readPackageArchive(tar(entry('package/file.mjs', 'export {};'), entry('package/file.d.mts', 'type T = 1;'),
    entry('package/file.js.map', '{}'), entry('package/styles.css', 'p{}')));
  const records = [...result.files].map(([path, data]) => ({ path, category: classifyPackageFile(path), ...byteCounts(data) }));
  const totals = distributionTotals(records, result.archiveBytes);
  assert.equal(totals.payloadBytes, records.reduce((sum, file) => sum + file.bytes, 0));
  assert.equal(totals.payloadBytes + totals.archiveOverheadBytes, result.archiveBytes);
  assert.equal(classifyPackageFile('types.d.cts'), 'declarations');
  assert.equal(classifyPackageFile('types.d.ts'), 'declarations');
  assert.equal(classifyPackageFile('types.d.ts.map'), 'sourceMaps');
  assert.deepEqual(byteCounts(Buffer.from('abc')), byteCounts(Buffer.from('abc')));
  assert.throws(() => distributionTotals([...records, records[0]], result.archiveBytes));
});
test('reject duplicate, traversal, symlink, hardlink, malformed and truncated archives', () => {
  for (const value of [
    tar(entry('package/package.json')), tar(entry('package/../escape')), tar(entry('/package/x')),
    tar(entry('package/link', '', '2')), tar(entry('package/link', '', '1')),
    tar(entry('package/a'), entry('package/a/b')), tar(entry('package\\bad')),
    Buffer.from('not a gzip'),
  ]) assert.throws(() => readPackageArchive(value));
  const bad = entry('package/x');
  bad[0] = 1;
  assert.throws(() => readPackageArchive(tar(bad)));
  assert.throws(() => readPackageArchive(gzipSync(entry('package/package.json', '{}'))));
});
