import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectChangeReport, serializeChangeReport } from './change-report.mjs';
import { parseSourceArgs, writeRestrictedReport } from './source-cli.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function parseChangeArgs(args, env = process.env) {
  const values = {};
  const restricted = [];
  const keys = { '--base': 'base', '--head': 'head', '--mode': 'mode',
    '--base-source': 'baseSource', '--head-source': 'headSource',
    '--base-artifacts': 'baseArtifacts', '--head-artifacts': 'headArtifacts' };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (Object.hasOwn(keys, flag)) {
      const name = keys[flag], value = args[++i];
      if (Object.hasOwn(values, name) || !value || value.startsWith('--')) throw new Error('Invalid change options');
      values[name] = value;
    } else {
      restricted.push(flag);
      if (flag === '--output') restricted.push(args[++i]);
    }
  }
  if (!values.base || !values.head) throw new Error('Explicit base and head required');
  const mode = values.mode === 'merge-base' ? 'mergeBase' : values.mode ?? 'revision';
  if (!['revision', 'mergeBase', 'release'].includes(mode)) throw new Error('Invalid change mode');
  return { ...values, mode, ...parseSourceArgs(restricted, env) };
}

export function runChangeCli(args) {
  try {
    const options = parseChangeArgs(args);
    const inputs = Object.fromEntries(['baseSource', 'headSource', 'baseArtifacts', 'headArtifacts']
      .map(name => [name, options[name] ? JSON.parse(readFileSync(options[name], 'utf8')) : null]));
    const request = { base: options.base, head: options.head, mode: options.mode, ...inputs, root,
      measuredAt: new Date().toISOString() };
    const report = collectChangeReport(request);
    const serialized = serializeChangeReport(report);
    if (options.verifyOnly) {
      const repeated = collectChangeReport(request);
      if (serialized !== serializeChangeReport(repeated)) throw new Error('Repeated comparison differs');
    } else {
      writeRestrictedReport(options.output, serialized, root);
      if (options.summary) console.log('Change measurement: ' + report.measurement.status);
    }
    return report.measurement.status === 'measured' ? 0 : 2;
  } catch {
    console.error('Change measurement failed or was refused.');
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runChangeCli(process.argv.slice(2));
}
