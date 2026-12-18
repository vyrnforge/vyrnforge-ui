import { defineConfig, devices } from '@playwright/test';
import { docsBrowserFilters } from './run-browser.mjs';

const filters = docsBrowserFilters(JSON.parse(process.env.VF_DOCS_BROWSER_FILES ?? 'null'));
const baseURL = 'http://127.0.0.1:' + (process.env.VYRNFORGE_DOCS_PORT || 4173);
// Configure the actual collection boundary; positional CLI arguments can be
// swallowed by the variadic project parser or by npx's argument forwarding.

export default defineConfig({
  testDir: './test/browser',
  testMatch: filters.length ? filters.map((filter) => new RegExp(filter)) : '**/*.spec.mjs',
  outputDir: '../../test-results/docs-playwright-results',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  // Full PR/Main Chromium: same-suite 2 vs 4 worker benchmark, #2128.
  workers: process.env.CI && process.env.VF_DOCS_CI_WORKERS === '4' ? 4 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI
    ? [
        ['line'],
        ['html', { outputFolder: '../../test-results/docs-playwright-report', open: 'never' }],
        ...(process.env.VF_DOCS_SHARD ? [['json', { outputFile: '../../test-results/docs-playwright-report/results.json' }]] : []),
      ]
    : 'line',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node serve.mjs',
    url: baseURL + '/next/native-web/',
    reuseExistingServer: !process.env.CI && process.env.VF_BROWSER_FRESH_SERVER !== 'true',
    timeout: 15_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
