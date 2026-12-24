import { registryPath, studioRegistrySource } from './studio-discovery.mjs';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

// Static SSR only: Node cannot directly execute JSX. Compile only the new
// documentation source tree, preserving normal Node package resolution and React identity.
export function registerReactSource() {
  const sourceRoot = new URL('../src/', import.meta.url).href;
  const repository = new URL('../../../', import.meta.url);
  const registry = new URL(registryPath, repository).href;
  const authoring = new URL('tooling/studio/', repository).href;
  const product = new URL('product/', repository).href;
  return registerHooks({
    load(url, context, nextLoad) {
      if (url === registry) return { format: 'module', source: studioRegistrySource(), shortCircuit: true };
      const studio = url.startsWith(product) && url.includes('/studio/');
      if (!(studio || url.startsWith(authoring) || url.startsWith(sourceRoot)) || !/\.tsx?$/.test(url)) return nextLoad(url, context);
      const sourcefile = fileURLToPath(url);
      const source = readFileSync(sourcefile, 'utf8');
      const result = transformSync(source, {
        loader: url.endsWith('.tsx') ? 'tsx' : 'ts', jsx: 'automatic',
        format: 'esm', target: 'node24', sourcefile, sourcemap: 'inline',
      });
      return { format: 'module', source: result.code, shortCircuit: true };
    },
  });
}
