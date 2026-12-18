import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { browserPortNames } from '../policy.mjs';

const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');

export function runBrowserMatrix({
  ports = browserPortNames,
  chromium = false,
  specs = [],
  run = execFileSync,
  env = process.env,
  write = message => process.stdout.write(message),
} = {}) {
  for (const port of ports) {
    if (!browserPortNames.includes(port)) throw new Error('Unknown browser port: ' + port);
    write(`\n=== VyrnForge browser matrix: ${port} ===\n`);
    const args = [playwright, 'test', ...(chromium ? ['--project=chromium'] : [])];
    run(process.execPath, args, {
      stdio: 'inherit',
      env: {
        ...env,
        VF_COMPONENT_PORT: port,
        VF_COMPONENTS: [...new Set(specs.map(file => file.split('/test/browser/tests/')[0].split('/').at(-1)))].join(','),
        VF_COMPONENT_SPEC_FILES: JSON.stringify(specs.length ? specs : null),
        VF_BROWSER_FRESH_SERVER: 'true',
      },
    });
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const ports = [], specs = [];
  let chromium = false;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--chromium') chromium = true;
    else if (arg === '--spec' && args[index + 1]) specs.push(args[++index]);
    else ports.push(arg);
  }
  runBrowserMatrix({ chromium, ports: ports.length ? ports : browserPortNames, specs });
}
