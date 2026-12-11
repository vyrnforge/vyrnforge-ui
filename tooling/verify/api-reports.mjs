import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { CompilerState, Extractor, ExtractorConfig } from '@microsoft/api-extractor';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectVerificationPackages } from './package-scope.mjs';
import { obsoleteSubpathReports, publicDeclarationEntrypoints } from './public-declaration-entrypoints.mjs';
import { equivalentVueDefaultPropOrder } from './vue-api-report-order.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const localBuild = process.argv.includes('--local');
const tempRootIndex = process.argv.indexOf('--report-temp-root');
const reportTempRoot = tempRootIndex < 0 ? null : process.argv[tempRootIndex + 1];
if (tempRootIndex !== process.argv.lastIndexOf('--report-temp-root') ||
    tempRootIndex >= 0 && (!reportTempRoot || !path.isAbsolute(reportTempRoot) || localBuild)) {
  throw new Error('API report temporary root must be absolute and used only for verification');
}

let failed = false;
for (const name of selectVerificationPackages({ label: 'API report' })) {
  const packageRoot = path.join(root, 'packages', name);
  const manifest = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  const reportTempFolder = reportTempRoot ? path.join(reportTempRoot, name) : path.join(packageRoot, 'temp');
  const entries = publicDeclarationEntrypoints(manifest);
  const started = performance.now();
  const configs = entries.map(({ target, report }) => ExtractorConfig.prepare({
    configObject: {
      projectFolder: packageRoot,
      mainEntryPointFilePath: `<projectFolder>/${target.slice(2)}`,
      compiler: { tsconfigFilePath: '<projectFolder>/tsconfig.json' },
      apiReport: {
        enabled: true,
        reportFolder: '<projectFolder>/etc',
        reportTempFolder,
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
  for (const report of obsoleteSubpathReports(name, entries, readdirSync(reportFolder))) {
    console.error(`Obsolete public subpath report for ${manifest.name}: ${report}; review removal or rename explicitly`);
    failed = true;
  }
  for (const [index, config] of configs.entries()) {
    const { subpath, report } = entries[index];
    const result = Extractor.invoke(config, {
      compilerState,
      localBuild,
      showVerboseMessages: false,
    });

    let reportChanged = !localBuild && result.apiReportChanged;
    const acceptedReport = path.join(reportFolder, report);
    const generatedReport = path.join(reportTempFolder, report);
    if (reportChanged && name === 'vue' && existsSync(acceptedReport) && existsSync(generatedReport) &&
      equivalentVueDefaultPropOrder(readFileSync(acceptedReport, 'utf8'), readFileSync(generatedReport, 'utf8'))) {
      console.log(`API report ${manifest.name} ${subpath}: generated primitive Defaults property order only; semantic contract unchanged`);
      reportChanged = false;
    }

    if (reportChanged) {
      if (!existsSync(acceptedReport) && existsSync(generatedReport)) {
        // Missing baselines are diagnostic output only; validation never accepts them.
        console.error(`Missing accepted API report ${report}; generated report follows:\n${readFileSync(generatedReport, 'utf8')}`);
      }
      const diff = existsSync(acceptedReport) ? spawnSync(
        'git',
        ['diff', '--no-index', '--no-color', '--', acceptedReport, generatedReport],
        { encoding: 'utf8' },
      ) : null;
      const output = diff ? [diff.stdout, diff.stderr].filter(Boolean).join('') : '';
      if (output) {
        console.error(`\nAPI report diff for ${manifest.name} ${subpath}:\n${output}`);
      }
    }

    // API Extractor reports `succeeded: false` when warnings are emitted. Warnings
    // remain visible for follow-up cleanup, but the contract gate should fail only
    // for extraction errors or an unaccepted API report change.
    failed ||= result.errorCount > 0 || reportChanged;
  }
  console.log(`API reports for ${manifest.name}: ${entries.length} entrypoints in ${Math.round(performance.now() - started)}ms`);
}

if (failed) process.exitCode = 1;
