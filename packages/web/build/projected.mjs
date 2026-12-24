import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { files } from '../../../tooling/repository.mjs';
import { entries } from '../../../tooling/product.mjs';
import { rewriteCssImports } from '../../../tooling/imports.mjs';
import { verifyPublicCssVariableReferences } from './verify-css-token-references.mjs';

// Preserve the authored cascade, including indirect imports. Complete the
// aggregate only with published component and pattern styles it does not load.
export function aggregateImports(imports, aggregate, styles) {
  const included = new Set();
  function include(file) {
    if (included.has(file)) return;
    if (!imports.has(file)) throw new Error('Missing projected stylesheet: ' + file);
    included.add(file);
    for (const dependency of imports.get(file)) include(dependency);
  }
  include(aggregate);
  const additions = [];
  for (const file of styles) {
    if (included.has(file)) continue;
    include(file);
    const relative = path.relative(path.dirname(aggregate), file).split(path.sep).join('/');
    additions.push("@import './" + relative + "';");
  }
  return additions;
}

export async function build({ repository, pkg, staged, compile }) {
  compile();
  await verifyPublicCssVariableReferences({ cssRoot: path.join(staged, 'src') });
  const imports = new Map();
  for (const file of files(staged, 'src').filter(file => file.endsWith('.css'))) {
    const target = path.join(staged, 'dist', file.slice('src/'.length));
    await mkdir(path.dirname(target), { recursive: true });
    const css = await readFile(path.join(staged, file), 'utf8');
    const dependencies = new Set();
    imports.set(target, dependencies);
    const rewritten = rewriteCssImports(repository.root, css, specifier => {
      if (!specifier.startsWith('@vyrnforge/web/') && !specifier.startsWith('#styles/')) {
        if (!specifier.includes(':')) dependencies.add(path.join(path.dirname(target), specifier));
        return null;
      }
      const imported = specifier.startsWith('#styles/')
        ? './dist/styles/' + specifier.slice('#styles/'.length)
        : pkg.manifest.exports['./' + specifier.slice('@vyrnforge/web/'.length)];
      if (typeof imported !== 'string') throw new Error(file + ' imports unknown stylesheet ' + specifier);
      dependencies.add(path.join(staged, imported));
      const relative = path.relative(path.dirname(target), path.join(staged, imported)).split(path.sep).join('/');
      return relative.startsWith('.') ? relative : './' + relative;
    });
    await writeFile(target, rewritten);
  }
  const aggregate = path.join(staged, pkg.manifest.exports['./styles.css']);
  const styles = entries(repository)
    .filter(entry => entry.package === 'web' && /^(component|pattern):/.test(entry.unit) &&
      typeof entry.target === 'string' && entry.target.endsWith('.css'))
    .map(entry => path.join(staged, entry.target));
  const additions = aggregateImports(imports, aggregate, styles);
  if (additions.length) {
    await writeFile(aggregate, '\n' + additions.join('\n') + '\n', { flag: 'a' });
  }
}
