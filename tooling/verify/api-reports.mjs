import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { CompilerState, Extractor, ExtractorConfig } from '@microsoft/api-extractor';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectVerificationPackages } from './package-scope.mjs';
import { publicDeclarationEntrypoints } from './public-declaration-entrypoints.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const localBuild = process.argv.includes('--local');

let failed = false;
for (const name of selectVerificationPackages({ label: 'API report' })) {
  const packageRoot = path.join(root, 'packages', name);
  const manifest = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  if (typeof manifest.types !== 'string') {
    throw new Error(`${manifest.name} must declare its public type entrypoint before API extraction`);
  }
  // Core is the bounded rollout pilot; other packages retain their root gate
  // until actual generated reports and measured costs are reviewed in #1892.
  const entries = name === 'core'
    ? publicDeclarationEntrypoints(manifest)
    : [{ subpath: '.', target: manifest.types, report: `${name}.api.md` }];
  const started = performance.now();
  const configs = entries.map(({ target, report }) => ExtractorConfig.prepare({
    configObject: {
      projectFolder: packageRoot,
      mainEntryPointFilePath: `<projectFolder>/${target.slice(2)}`,
      compiler: { tsconfigFilePath: '<projectFolder>/tsconfig.json' },
      apiReport: {
        enabled: true,
        reportFolder: '<projectFolder>/etc',
        reportTempFolder: '<projectFolder>/temp',
        reportFileName: report,
      },
      docModel: { enabled: false },
      dtsRollup: { enabled: false },
      messages: {
        compilerMessageReporting: { default: { logLevel: 'warning' } },
        extractorMessageReporting: {
          default: { logLevel: 'warning' },
          'ae-missing-release-tag': { logLevel: 'none' },
        },
        tsdocMessageReporting: { default: { logLevel: 'none' } },
      },
    },
    configObjectFullPath: path.join(packageRoot, 'api-extractor.json'),
    packageJsonFullPath: path.join(packageRoot, 'package.json'),
  }));
  const compilerState = CompilerState.create(configs[0], {
    additionalEntryPoints: configs.slice(1).map((config) => config.mainEntryPointFilePath),
  });
  const reportFolder = path.join(packageRoot, 'etc');
  if (name === 'core') {
    const expected = new Set(entries.map((entry) => entry.report));
    for (const report of readdirSync(reportFolder).filter((file) => file.startsWith(`${name}.subpath.`) && file.endsWith('.api.md'))) {
      if (!expected.has(report)) {
        console.error(`Obsolete public subpath report for ${manifest.name}: ${report}; review removal or rename explicitly`);
        failed = true;
      }
    }
  }
  for (const [index, config] of configs.entries()) {
    const { subpath, report } = entries[index];
    const result = Extractor.invoke(config, {
      compilerState,
      localBuild,
      showVerboseMessages: false,
    });

    if (!localBuild && result.apiReportChanged) {
      const acceptedReport = path.join(reportFolder, report);
      const generatedReport = path.join(packageRoot, 'temp', report);
      if (!existsSync(acceptedReport) && existsSync(generatedReport)) {
        // Review the actual emitted baseline in the draft pilot's CI log.
        console.error(`Missing accepted API report ${report}; generated report follows:\n${readFileSync(generatedReport, 'utf8')}`);
      }
      const diff = spawnSync(
        'git',
        ['diff', '--no-index', '--no-color', '--', acceptedReport, generatedReport],
        { encoding: 'utf8' },
      );
      const output = [diff.stdout, diff.stderr].filter(Boolean).join('');
      if (output) {
        console.error(`\nAPI report diff for ${manifest.name} ${subpath}:\n${output}`);
      }
    }

    // API Extractor reports `succeeded: false` when warnings are emitted. Warnings
    // remain visible for follow-up cleanup, but the contract gate should fail only
    // for extraction errors or an unaccepted API report change.
    failed ||= result.errorCount > 0 || (!localBuild && result.apiReportChanged);
  }
  console.log(`API reports for ${manifest.name}: ${entries.length} entrypoints in ${Math.round(performance.now() - started)}ms`);
}

if (failed) process.exitCode = 1;
