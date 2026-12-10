import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { packageProjectionPlan } from '../product/package-projection.mjs';

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

// Preserve the package shell checks and add the actual public projection sources.
export async function projectedSourceFiles(root, name, graph) {
  const directories = [
    path.join(root, 'packages', name, 'src'),
    ...packageProjectionPlan(root, name, graph).flatMap((entry) => entry.sourcePaths.map((source) => path.resolve(root, source))),
  ];
  const files = new Set();
  for (const directory of new Set(directories)) {
    for (const file of await walk(directory)) files.add(file);
  }
  return [...files].sort();
}

export function assertFrameworkSource(file, source) {
  if (file.endsWith('.css')) {
    throw new Error(`${file} defines port-local CSS; canonical component styling belongs to @vyrnforge/web`);
  }
  if (/\bimport\s+['"][^'"]+\.css['"]/.test(source)) {
    throw new Error(`${file} imports CSS directly; public CSS consumption must remain explicit`);
  }
  if (/\bcustomElements\.define\s*\(/.test(source) && !file.includes(`${path.sep}register${path.sep}`)) {
    throw new Error(`${file} registers a Custom Element outside an explicit register/* entrypoint`);
  }
}

export function assertPackageSource({ file, source, name, allowed, packageName }) {
  const imports = [...source.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"](@vyrnforge\/[a-z0-9-]+)/g)]
    .map((match) => match[1]);
  for (const dependency of imports) {
    if (!allowed.has(dependency) && dependency !== packageName) {
      throw new Error(`${file} imports undeclared internal package ${dependency}`);
    }
  }
  if (name === 'core' && /\b(?:window|document|HTMLElement|Element|CustomEvent|customElements)\b/.test(source)) {
    throw new Error(`${file} references a DOM/browser global; @vyrnforge/core must remain DOM-free`);
  }
}
