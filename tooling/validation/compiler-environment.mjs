import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function compilerEnvironment(env = process.env) {
  const packageManager = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).packageManager;
  assert.match(packageManager, /^pnpm@\d+\.\d+\.\d+$/);
  assert.equal(env.ImageOS, 'ubuntu24');
  assert.match(env.ImageVersion ?? '', /^\d+\.\d+\.\d+$/);
  return { imageOS: env.ImageOS, imageVersion: env.ImageVersion, platform: process.platform, arch: process.arch, node: process.version, packageManager };
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const identity = compilerEnvironment();
  if (process.argv.includes('--actual')) assert.equal('pnpm@' + execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim(), identity.packageManager);
  console.log(JSON.stringify(identity));
}
