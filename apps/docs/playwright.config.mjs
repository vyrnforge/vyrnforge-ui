import { defineConfig, devices } from '@playwright/test';
import { docsBrowserFilters } from './run-browser.mjs';

const filters = docsBrowserFilters(JSON.parse(process.env.VF_DOCS_BROWSER_FILES ?? 'null'));
// Configure the actual collection boundary; positional CLI arguments can be
// swallowed by the variadic project parser or by npx's argument forwarding.

export default defineConfig({
  testDir: './test/browser',
  testMatch: filters.length ? filters.map((filter) => new RegExp(filter)) : '**/*.spec.mjs',
  outputDir: '../../test-results/docs-playwright-results',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  workers: process.env.VF_DOCS_BENCHMARK_WORKERS ? Number(process.env.VF_DOCS_BENCHMARK_WORKERS) : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['line'], ['html', { outputFolder: '../../test-results/docs-playwright-report', open: 'never' }], ['json', { outputFile: '../../test-results/docs-playwright-results.json' }]] : 'line',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:4173/next/native-web/',
    reuseExistingServer: !process.env.CI && process.env.VF_BROWSER_FRESH_SERVER !== 'true',
    timeout: 15_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
