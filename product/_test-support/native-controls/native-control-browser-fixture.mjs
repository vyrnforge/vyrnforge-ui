import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { prepareStyles } from '../../../tooling/testing/browser-fixtures.mjs';
import { loadNativeControlContract } from './native-control-contract.mjs';

const supportedPorts = new Set(['web', 'react', 'angular', 'vue']);

function page(componentId, body, script = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="./${componentId}.css"><title>${componentId} fixture</title></head><body><main><h1>${componentId} fixture</h1>${body}</main>${script}</body></html>`;
}

async function writeClient(outDir, fileName, source, root) {
  await build({ stdin: { resolveDir: root, sourcefile: fileName, contents: source }, bundle: true, format: 'esm', platform: 'browser', outfile: path.join(outDir, fileName.replace(/\.ts$/, '.js')) });
}

async function writeSharedStyles({ componentId, contract, outDir, root }) {
  // Bundle the actual projected CSS dependency graph instead of concatenating
  // component files whose nested imports resolve relative to a different path.
  const styles = ['styles/tokens.css', 'styles/foundation.css', ...(contract.styleDependencies ?? []).map(id => 'components/' + id + '/' + id + '.css'), 'components/' + componentId + '/' + componentId + '.css'];
  await prepareStyles({ root, outDir, component: componentId, styles });
}

export async function buildNativeControlBrowserFixture(componentId, port) {
  if (!supportedPorts.has(port)) throw new Error(`Unsupported native-control browser port: ${port}`);
  const contract = await loadNativeControlContract(componentId);
  const root = process.cwd();
  const outDir = path.join(root, `dist/browser-fixtures/components/${componentId}`);
  await mkdir(outDir, { recursive: true });
  await writeSharedStyles({ componentId, contract, outDir, root });

  const adapter = await import(`./native-control-adapters/${port}.mjs`);
  await adapter.buildNativeControlPortFixture({
    componentId,
    contract,
    outDir,
    page,
    writeClient,
    writeFile,
    root,
  });

  // Preserve the explicit-size fixture, and render an actual omitted-size
  // specimen through the same public adapter when the owner supplies one.
  if (contract.scopedSize) {
    const scopedDir = path.join(outDir, 'scoped-size');
    const scopedContract = { ...contract, ...contract.scopedSize };
    await mkdir(scopedDir, { recursive: true });
    await writeSharedStyles({ componentId, contract: scopedContract, outDir: scopedDir, root });
    await adapter.buildNativeControlPortFixture({
      componentId, contract: scopedContract, outDir: scopedDir,
      page, writeClient, writeFile, root,
    });
  }
}
