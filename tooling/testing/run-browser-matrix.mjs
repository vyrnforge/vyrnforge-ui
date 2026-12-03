import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { browserPortNames } from '../package-model.mjs';

export function runBrowserMatrix({ run = execFileSync, env = process.env, write = (message) => process.stdout.write(message) } = {}) {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  for (const port of browserPortNames) {
    write(`\n=== VyrnForge browser matrix: ${port} ===\n`);
    run(pnpm, ['exec', 'playwright', 'test'], {
      stdio: 'inherit',
      env: {
        ...env,
        VF_COMPONENT_PORT: port,
        VF_COMPONENTS: '',
        VF_COMPONENT_SPEC_FILES: 'null',
        VF_BROWSER_FRESH_SERVER: 'true',
      },
    });
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) runBrowserMatrix();
