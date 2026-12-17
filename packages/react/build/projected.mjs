import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { entries } from '../../../tooling/product.mjs';

export function build({ repository, staged, compile }) {
  compile();
  const publicEntries = entries(repository);
  const web = repository.packages.find(pkg => pkg.id === 'web');
  for (const entry of publicEntries.filter(entry => entry.package === 'react')) {
    const unit = repository.units.find(unit => unit.id === entry.unit);
    const file = path.join(repository.root, unit.path, 'contract/styling.json');
    const contract = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    const styles = [...new Set([...(contract.dependencies ?? []), unit.unitId])];
    for (const id of styles) {
      if (!web.manifest.exports['./styles/' + id + '.css']) {
        throw new Error(unit.id + ' requires a missing Web stylesheet: ' + id);
      }
    }
    writeFileSync(path.join(staged, entry.target.browser),
      styles.map(id => "import '@vyrnforge/web/styles/" + id + ".css';").join('\n')
        + "\nexport * from './index.js';\n");
  }
  writeFileSync(path.join(staged, 'dist/browser.js'),
    "import '@vyrnforge/web/styles.css';\nexport * from './index.js';\n");
}
