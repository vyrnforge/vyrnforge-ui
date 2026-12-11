import { writeFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJson } from './contract.mjs';
import { measureRepository } from './source-collector.mjs';
import { serializeSourceReport } from './source-report.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function parseSourceArgs(args, env = process.env) {
  let output = null;
  let summary = false;
  let verifyOnly = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output' && output === null && args[i + 1] && !args[i + 1].startsWith('--')) output = args[++i];
    else if (args[i] === '--summary' && !summary) summary = true;
    else if (args[i] === '--verify-only' && !verifyOnly) verifyOnly = true;
    else throw new Error('Invalid source CLI options');
  }
  if (verifyOnly ? output !== null || summary : !output) throw new Error('Select restricted output or silent verification');
  if ((env.CI || env.GITHUB_ACTIONS) && !verifyOnly) throw new Error('Actual analytics output is disabled in CI');
  return { output, summary, verifyOnly };
}

export function writeRestrictedReport(output, content, repositoryRoot = root) {
  const resolved = path.resolve(output);
  const parent = realpathSync(path.dirname(resolved));
  const repo = realpathSync(repositoryRoot);
  const relative = path.relative(repo, parent);
  if (relative === '' || !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep)) {
    throw new Error('Output must be outside the repository');
  }
  // Exclusive creation: no existing file, tracked path, or symlink is overwritten.
  writeFileSync(path.join(parent, path.basename(resolved)), content, { flag: 'wx', mode: 0o600 });
}

function semantic(report) {
  const { measuredAt: _measuredAt, ...measurement } = report.measurement;
  return canonicalJson({ ...report, measurement });
}

export function runSourceCli(args) {
  try {
    const options = parseSourceArgs(args);
    const report = measureRepository();
    if (options.verifyOnly) {
      const repeated = measureRepository();
      if (semantic(report) !== semantic(repeated)) throw new Error('Repeated source measurement differs');
    } else {
      writeRestrictedReport(options.output, serializeSourceReport(report));
      if (options.summary) {
        const runtime = report.views.includedRuntime;
        console.log('Source measurement: ' + report.measurement.status);
        console.log('Included runtime covered SLOC: ' + (runtime.coveredSloc ?? 'unavailable'));
        console.log('Runtime line coverage: ' + runtime.lineStatus);
      }
    }
    return report.measurement.status === 'measured' ? 0 : 2;
  } catch {
    // Public CI and failures never emit source excerpts, paths or metrics.
    console.error('Source measurement failed or was refused.');
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runSourceCli(process.argv.slice(2));
}
