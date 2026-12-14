import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHistorySnapshot } from '../../tooling/insights/history-snapshot.mjs';
import { createSyntheticHistoryStore, openSyntheticHistoryBundle } from '../../tooling/insights/history-synthetic-git.mjs';
import { createInsightsHistorySession } from './history-session.mjs';
import { createInsightsServer } from './local-server.mjs';
import { repository, capture, fixture } from './synthetic-fixture.mjs';

test('synthetic integrated workspace: selection, drilldown, keyboard, theme, mobile and accessibility', async () => {
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'vf-insights-browser-')));
  const store = createSyntheticHistoryStore();
  let server, browser, session;
  try {
    const snapshot = createHistorySnapshot('source', fixture(), capture);
    const { at } = store.write(snapshot);
    const bundle = path.join(directory, 'synthetic.bundle');
    store.exportSyntheticBundle(bundle);
    session = createInsightsHistorySession(openSyntheticHistoryBundle(bundle, at), repository);
    const assets = Object.fromEntries([['html','index.html'], ['js','app.js'], ['css','app.css']].map(([key,file]) =>
      [key, readFileSync(new URL('../../dist/insights/' + file, import.meta.url))]));
    const local = createInsightsServer(session, assets);
    server = local.server;
    const port = await local.listen();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + port + '/');
    await page.getByLabel('Local access code').fill(local.code);
    await page.getByRole('button', { name: 'Open workspace' }).click();
    await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
    await page.getByLabel('Stored attempt (not ordered by freshness)').selectOption(snapshot.attemptId);
    await expect(page.getByText('Admitted lexical SLOC', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Component Explorer', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Component Explorer', exact: true })).toBeVisible();
    await page.getByLabel('Stored attempt (not ordered by freshness)').selectOption(snapshot.attemptId);
    await page.getByRole('button', { name: 'Inspect component:synthetic' }).click();
    await expect(page.getByRole('heading', { name: 'Selected component — known admitted files' })).toBeVisible();
    await page.getByLabel('Theme', { exact: true }).selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
    await page.getByLabel('Theme', { exact: true }).selectOption('light');
    await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'light');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('heading', { name: 'Component Explorer', exact: true })).toBeVisible();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    const result = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(result.violations.map(v => v.id), []);
    await page.getByRole('button', { name: 'Lock', exact: true }).click();
    await expect(page.getByLabel('Local access code')).toHaveValue('');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    if (server?.listening) await new Promise(resolve => { server.close(resolve); });
    else session?.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
