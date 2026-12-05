import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareStyles } from '../../../../../../tooling/testing/browser-fixtures.mjs';

export const browserFixture = {
  component: 'skeleton',
  prepare: async ({ port }) => {
    if (port !== 'web') return false;
    const root = process.cwd();
    const outDir = path.join(root, 'dist/browser-fixtures/components/skeleton');
    await mkdir(outDir, { recursive: true });
    await prepareStyles({ root: root, outDir, component: 'skeleton', styles: ["components/skeleton/skeleton.css"] });
    const body = `<div id="line" data-vf-skeleton data-vf-skeleton-shape="line" aria-hidden="true"></div>
        <div id="block" data-vf-skeleton data-vf-skeleton-shape="block" aria-hidden="true"></div>
        <div id="circle" data-vf-skeleton data-vf-skeleton-shape="circle" aria-hidden="true"></div>`;
    await writeFile(path.join(outDir, 'web.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Skeleton fixture</title><link rel="stylesheet" href="./skeleton.css"></head><body><main><h1>Skeleton</h1>' + body + '</main></body></html>');
    return true;
  },
};
