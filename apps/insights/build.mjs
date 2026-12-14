import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const output = new URL('../../dist/insights/', import.meta.url);
await mkdir(output, { recursive: true });
await build({
  entryPoints: [fileURLToPath(new URL('./src/app.tsx', import.meta.url))],
  outfile: fileURLToPath(new URL('app.js', output)),
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
  jsx: 'automatic', minify: true, define: { 'process.env.NODE_ENV': '"production"' },
});
await writeFile(new URL('index.html', output), '<!doctype html><html lang="en" data-vf-theme="system"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VyrnForge Insights</title><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
