import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJson } from './contract.mjs';
import { openOwnerHistoryBundle } from './history-synthetic-git.mjs';

// Explicit local owner operation only. No metrics in stdout, no remote access,
// no credential ingestion, no overwrite, no export in CI.
export function runOwnerHistoryCli(args, env = process.env) {
  let reader;
  try {
    if (env.CI || env.GITHUB_ACTIONS || process.platform !== 'linux') throw new Error('Local owner operation required');
    const [command, file, anchor, output, ...rest] = args;
    if (!['verify', 'lookup', 'read'].includes(command) || !path.isAbsolute(file ?? '') ||
        !path.isAbsolute(output ?? '')) throw new Error('Explicit bundle and new output required');
    reader = openOwnerHistoryBundle(file, anchor);
    let result;
    if (command === 'verify' && rest.length === 0) result = { at: reader.at, verified: reader.verify() };
    else if (command === 'lookup' && (rest.length === 3 || rest.length === 4)) {
      const [type, value, limit, after = null] = rest;
      if (!/^[1-9][0-9]*$/u.test(limit)) throw new Error('Invalid page limit');
      result = reader.lookup(type, value, { limit: Number(limit), after });
    } else if (command === 'read' && rest.length === 1) {
      const snapshot = reader.readSnapshot(rest[0]);
      if (!snapshot) throw new Error('Attempt not found');
      result = { at: reader.at, snapshot };
    } else throw new Error('Invalid owner operation');
    writeFileSync(output, canonicalJson(result) + '\n', { flag: 'wx', mode: 0o600 });
    return 0;
  } catch {
    console.error('Offline owner history operation failed or was refused.');
    return 1;
  } finally { reader?.close(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runOwnerHistoryCli(process.argv.slice(2));
}
