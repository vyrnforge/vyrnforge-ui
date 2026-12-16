import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { browserPortNames } from '../package-model.mjs';

export function retainReport(port) {
  assert.ok(browserPortNames.includes(port), 'unknown browser port');
  const root = 'test-results/playwright-report/' + port;
  assert.ok(existsSync(root + '/index.html'), 'missing HTML report');
  const bytes = readFileSync(root + '/results.json');
  const report = JSON.parse(bytes);
  const { expected, unexpected, flaky, skipped } = report.stats ?? {};
  assert.ok([expected, unexpected, flaky, skipped].every(value => Number.isSafeInteger(value) && value >= 0), 'invalid Playwright counts');
  assert.equal(unexpected, 0, 'unexpected browser results');
  assert.ok(expected + flaky > 0, 'no executed applicable browser cases');
  const evidence = { expected, unexpected, flaky, skipped, sha256: createHash('sha256').update(bytes).digest('hex') };
  writeFileSync(root + '/evidence.json', JSON.stringify(evidence, null, 2) + '\n');
  return evidence;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) console.log(JSON.stringify(retainReport(process.argv[2])));
