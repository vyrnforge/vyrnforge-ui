import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { browserPortNames } from '../package-model.mjs';

export const modes = new Set(['local', 'pr', 'merge-group', 'main', 'scheduled', 'release']);
export const broadModes = new Set(['scheduled', 'release']);
export const broadInfrastructure = new Set([
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'nx.json',
  'tsconfig.base.json',
  'eslint.config.mjs',
  'stylelint.config.mjs',
  'playwright.config.mjs',
  'vitest.config.mjs',
  'prettier.config.mjs',
  'tooling/package-model.mjs',
  '.node-version',
  '.nvmrc',
]);
export const broadWorkflowPaths = new Set([
  '.github/workflows/_targeted-validation.yml',
  '.github/workflows/_browser-validation.yml',
  '.github/workflows/_broad-validation.yml',
  '.github/workflows/main.yml',
  '.github/workflows/scheduled.yml',
  '.github/workflows/release.yml',
  'tooling/validation/main-reuse.mjs',
]);
// Admission/reporting changes do not modify product runtime inputs. Their
// executable contract suite is mandatory; execution producers remain broad.
export const narrowWorkflowEvidence = new Map([
  ['.github/workflows/ci.yml', []],
  ['tooling/validation/admission.mjs', []],
  ['tooling/validation/integration-receipt.mjs', []],
  ['tooling/validation/summarize.mjs', []],
  ['.github/workflows/docs-pages.yml', ['docs']],
  ['.github/workflows/actions-retention.yml', []],
]);
export const publicSurfaceBasenames = new Set([
  'package.json',
  'project.json',
  'tsconfig.json',
  'tsconfig.lib.json',
  'ng-package.json',
]);
export const evidenceOrder = ['architecture', 'impact', 'release', 'package-artifacts', 'docs', 'browser', 'visual'];
export const logicalScopeOrder = [
  'architecture',
  'pure-core',
  'port-integration',
  'type-level',
  'component-contract',
  'cross-port-conformance',
  'browser-behavior',
  'visual-regression',
  'csr-ssr-hydration',
  'package-public-entrypoint',
  'consumer-validation',
  'docs-validation',
  'release-intent',
  'impact-engine',
];
export const preferredPortOrder = browserPortNames;

const docsProject = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../apps/docs/project.json', import.meta.url)), 'utf8'),
);
export const docsPackageDependencies = new Set(
  (docsProject.implicitDependencies ?? [])
    .map((dependency) => /^@vyrnforge\/([^/]+)$/.exec(dependency)?.[1])
    .filter(Boolean),
);
