import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareStyles } from '../../../../../../tooling/testing/browser-fixtures.mjs';

export const browserFixture = {
  component: 'progress',
  prepare: async ({ port }) => {
    if (port !== 'web') return false;
    const root = process.cwd();
    const outDir = path.join(root, 'dist/browser-fixtures/components/progress');
    await mkdir(outDir, { recursive: true });
    await prepareStyles({ root: root, outDir, component: 'progress', styles: ["components/progress/progress.css"] });
    const body = `<progress id="known" data-vf-progress aria-label="Upload" value="48" max="100"></progress>
        <progress id="unknown" data-vf-progress aria-label="Preparing"></progress>`;
    await writeFile(path.join(outDir, 'web.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Progress fixture</title><link rel="stylesheet" href="./progress.css"></head><body><main><h1>Progress</h1>' + body + '</main></body></html>');
    return true;
  },
};
