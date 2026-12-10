import { flattenExportTargets } from './package-export-targets.mjs';

function typeTarget(target, label) {
  if (typeof target !== 'string' || !/^\.\/dist\/(?:[\w-]+\/)*[\w.-]+\.d\.ts$/.test(target)) {
    throw new Error(`Unsupported public declaration target for ${label}: ${String(target)}`);
  }
  return target;
}

export function publicDeclarationEntrypoints(manifest) {
  const name = manifest.name?.split('/').at(-1);
  if (!name || !/^[a-z0-9-]+$/.test(name) || !manifest.exports || typeof manifest.exports !== 'object' || Array.isArray(manifest.exports)) {
    throw new Error('A public package must have a named explicit export map');
  }
  const root = typeTarget(manifest.types, manifest.name);
  const entries = [];
  for (const [subpath, value] of Object.entries(manifest.exports)) {
    const label = `${manifest.name} ${subpath}`;
    const targets = flattenExportTargets(value);
    if (subpath === './package.json' || subpath.endsWith('.css')) {
      const extension = subpath === './package.json' ? '.json' : '.css';
      if (!targets.length || targets.some((target) => !target.endsWith(extension))) {
        throw new Error(`Unexpected non-asset target for ${label}`);
      }
      continue;
    }
    if (subpath !== '.' && !/^\.\/[a-z0-9-]+$/.test(subpath)) {
      throw new Error(`Unsupported public declaration subpath: ${label}`);
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`Missing explicit public types condition for ${label}`);
    }
    const target = typeTarget(value.types, label);
    // All current public modules use flat types/import/default/browser targets.
    // Nested, fallback, or new conditional forms need an explicit policy rather
    // than silently selecting a potentially different declaration contract.
    for (const [condition, entry] of Object.entries(value)) {
      if (condition === 'types') continue;
      if (!['import', 'default', 'browser'].includes(condition)
        || typeof entry !== 'string'
        || !/^\.\/dist\/(?:[\w-]+\/)*[\w.-]+\.[cm]?js$/.test(entry)) {
        throw new Error(`Unsupported public export condition ${condition} for ${label}`);
      }
    }
    if (typeof value.import !== 'string' || typeof value.default !== 'string') {
      throw new Error(`Missing ESM import/default public export for ${label}`);
    }
    if (subpath === '.' && target !== root) {
      throw new Error(`Root types field disagrees with export map for ${label}`);
    }
    entries.push({
      subpath,
      target,
      report: subpath === '.' ? `${name}.api.md` : `${name}.subpath.${subpath.slice(2)}.api.md`,
    });
  }
  if (!entries.some((entry) => entry.subpath === '.')) {
    throw new Error(`Missing root export for ${manifest.name}`);
  }
  return entries.sort((a, b) => a.subpath === '.' ? -1 : b.subpath === '.' ? 1 : a.subpath.localeCompare(b.subpath, 'en'));
}

export function obsoleteSubpathReports(name, entries, files) {
  const expected = new Set(entries.map((entry) => entry.report));
  return files.filter((file) => file.startsWith(`${name}.subpath.`) && file.endsWith('.api.md') && !expected.has(file)).sort();
}
