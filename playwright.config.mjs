import { defineConfig, devices } from '@playwright/test';
import { browserOwners as discoverBrowserOwners } from './tooling/testing/browser-owners.mjs';
import { otherPortSpecGlobs } from './tooling/testing/browser-spec-scope.mjs';
import { productBrowserSpecFilters } from './tooling/testing/browser-file-selection.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';
const baseURL = 'http://127.0.0.1:' + (process.env.VF_BROWSER_FIXTURE_PORT || 4173);
const selectedComponents = new Set(
  (process.env.VF_COMPONENTS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
);
const browserDeviceNames = {
  chromium: 'Desktop Chrome',
  firefox: 'Desktop Firefox',
  webkit: 'Desktop Safari',
};

const graph = discoverBrowserOwners();
const browserOwners = [...graph.components, ...graph.patterns];
const patternHasPort = (owner) => owner.exampleReferences?.some((ref) => ref.evidence.port === port);
const unsupportedComponentSpecs = browserOwners
  .filter((owner) => !owner.surfaces[port] && !patternHasPort(owner))
  .map((owner) => `**/${owner.unitId}/test/browser/tests/**/*.spec.mjs`);
const unselectedComponentSpecs =
  selectedComponents.size > 0
    ? browserOwners
        .filter((owner) => !selectedComponents.has(owner.unitId))
        .map((owner) => `**/${owner.unitId}/test/browser/tests/**/*.spec.mjs`)
    : [];

const selectedSpecFilters = productBrowserSpecFilters(JSON.parse(process.env.VF_COMPONENT_SPEC_FILES || 'null'), {
  port,
  selectedComponents,
});

export default defineConfig({
  testDir: './product',
  testMatch: selectedSpecFilters.length ? selectedSpecFilters : '*/test/browser/tests/**/*.spec.mjs',
  testIgnore: [...new Set([...unsupportedComponentSpecs, ...unselectedComponentSpecs, ...otherPortSpecGlobs(port)])],
  outputDir: `test-results/playwright-results/${port}`,
  snapshotPathTemplate: `{testDir}/{testFileDir}/__screenshots__/{arg}-{projectName}{ext}`,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [
        ['line'],
        ['html', { outputFolder: `test-results/playwright-report/${port}`, open: 'never' }],
        ['json', { outputFile: `test-results/playwright-report/${port}/results.json` }],
      ]
    : 'line',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node tooling/testing/browser-server.mjs --prepare',
    url: baseURL,
    reuseExistingServer: !process.env.CI && process.env.VF_BROWSER_FRESH_SERVER !== 'true',
    timeout: 60_000,
  },
  projects: Object.entries(browserDeviceNames).map(([name, deviceName]) => ({
    name,
    use: { ...devices[deviceName], colorScheme: 'light' },
  })),
});
