import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { files } from '../../../tooling/repository.mjs';
import { rewriteCssImports } from '../../../tooling/imports.mjs';
import { verifyPublicCssVariableReferences } from './verify-css-token-references.mjs';

export async function build({ repository, pkg, staged, compile }) {
  compile();
  await verifyPublicCssVariableReferences({ cssRoot: path.join(staged, 'src') });
  for (const file of files(staged, 'src').filter(file => file.endsWith('.css'))) {
    const target = path.join(staged, 'dist', file.slice('src/'.length));
    await mkdir(path.dirname(target), { recursive: true });
    const css = await readFile(path.join(staged, file), 'utf8');
    const rewritten = rewriteCssImports(repository.root, css, specifier => {
      if (!specifier.startsWith('@vyrnforge/web/') && !specifier.startsWith('#styles/')) return null;
      const imported = specifier.startsWith('#styles/')
        ? './dist/styles/' + specifier.slice('#styles/'.length)
        : pkg.manifest.exports['./' + specifier.slice('@vyrnforge/web/'.length)];
      if (typeof imported !== 'string') throw new Error(file + ' imports unknown stylesheet ' + specifier);
      const relative = path.relative(path.dirname(target), path.join(staged, imported)).split(path.sep).join('/');
      return relative.startsWith('.') ? relative : './' + relative;
    });
    await writeFile(target, rewritten);
  }
}
