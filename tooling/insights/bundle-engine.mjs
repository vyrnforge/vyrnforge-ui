import path from 'node:path';
import { realpathSync, readFileSync } from 'node:fs';
import { build, version } from 'esbuild';
import { byteCounts, classifyPackageFile, sha256 } from './package-archive.mjs';
import { bundleTotals } from './artifact-validation.mjs';
export { bundleTotals } from './artifact-validation.mjs';

export const esbuildVersion = version;
export const bundleConfiguration = Object.freeze({
  bundle: true, format: 'esm', platform: 'browser', target: ['es2022'],
  sourcemap: false, treeShaking: true, conditions: ['browser', 'module', 'production'],
  mainFields: ['browser', 'module', 'main'], define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.svg': 'file', '.png': 'file', '.woff': 'file', '.woff2': 'file' },
});
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const validExport = name => /^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(name);
const validSpecifier = specifier => /^@vyrnforge\/[a-z0-9-]+(?:\/[a-z0-9./-]+)?$/u.test(specifier) &&
  specifier.split('/').every(part => part !== '.' && part !== '..');

export function consumerEntry(imports, css) {
  let index = 0;
  const lines = [];
  for (const { specifier, exports } of imports) {
    if (!validSpecifier(specifier) || exports.length === 0 || new Set(exports).size !== exports.length ||
        !exports.every(validExport)) throw new Error('Invalid consumer selection');
    lines.push('export { ' + exports.map(name => name + ' as selected' + index++).join(', ') +
      ' } from ' + JSON.stringify(specifier) + ';');
  }
  for (const specifier of css) {
    if (!validSpecifier(specifier) || !specifier.endsWith('.css')) throw new Error('Invalid CSS selection');
    lines.push('import ' + JSON.stringify(specifier) + ';');
  }
  if (!lines.length) throw new Error('Empty consumer entry');
  return lines.join('\n');
}

function relativeWithin(root, file) {
  const resolved = path.resolve(root, file);
  const relative = path.relative(root, resolved);
  if (!relative || path.isAbsolute(relative) || relative === '..' || relative.startsWith('..' + path.sep)) {
    throw new Error('Consumer resolved outside isolated installation');
  }
  return relative.split(path.sep).join('/');
}

async function bundle(root, contents, external, minify) {
  return build({
    ...bundleConfiguration, absWorkingDir: root, logLevel: 'silent',
    stdin: { contents, loader: 'js', resolveDir: root, sourcefile: 'insights-consumer.mjs' },
    outdir: 'insights-bundle-output', write: false, metafile: true, minify,
    external, nodePaths: [],
  });
}

// Discovery is an unmeasured probe of real installed exports, not a component
// cost measurement. The cost build below always has an explicit selection.
export async function publicRuntimeExports(root, specifier, external) {
  if (!validSpecifier(specifier)) throw new Error('Invalid public specifier');
  const result = await bundle(root, 'export * from ' + JSON.stringify(specifier) +
    '; import * as ns from ' + JSON.stringify(specifier) + '; export const __vfProbe = ns;', external, false);
  const js = Object.entries(result.metafile.outputs).find(([file]) => file.endsWith('.js'))?.[1];
  if (!js) throw new Error('Missing export discovery output');
  // The namespace export is only a probe. Default is not included by export *;
  // do not invent a default export. All named reexports remain explicit.
  return js.exports.filter(name => name !== '__vfProbe').sort();
}

// An empty installed Web root namespace is evidence that a named component
// runtime import is not applicable at the root. Other missing exports or
// failed discovery remain unavailable evidence, not an applicable-route pass.
export async function missingBundleRouteStatus(root, scenario, error) {
  if (!error?.errors?.some(item => /No matching export/u.test(item.text))) return 'failed';
  if (scenario.surface === 'web' && scenario.route === 'root' &&
      scenario.imports.length === 1 && scenario.imports[0].specifier === '@vyrnforge/web') {
    try {
      if ((await publicRuntimeExports(root, '@vyrnforge/web', scenario.external)).length === 0) return 'notApplicable';
    } catch {
      return 'failed';
    }
  }
  return 'unsupported';
}

export async function measureConsumerBundle(root, scenario) {
  root = realpathSync(root);
  const contents = consumerEntry(scenario.imports, scenario.css);
  const result = await bundle(root, contents, scenario.external, scenario.minify);
  const inputRecords = Object.entries(result.metafile.inputs).map(([file, data]) => {
    const relative = relativeWithin(root, file);
    if (relative !== 'insights-consumer.mjs') {
      if (!relative.startsWith('node_modules/') || relativeWithin(root, realpathSync(path.join(root, relative))) !== relative) {
        throw new Error('Consumer input is not an isolated installed artifact');
      }
    }
    const bytes = relative === 'insights-consumer.mjs' ? Buffer.from(contents) : readFileSync(path.join(root, relative));
    if (bytes.length !== data.bytes) throw new Error('Metafile input byte mismatch');
    return { path: relative, bytes: data.bytes, sha256: sha256(bytes) };
  }).sort((a, b) => sort(a.path, b.path));
  const files = result.outputFiles.map(file => {
    const relative = relativeWithin(root, file.path);
    const output = result.metafile.outputs[relative];
    if (!output || output.bytes !== file.contents.length) throw new Error('Metafile output does not reconcile');
    const retainedInputs = Object.entries(output.inputs).map(([input, data]) => ({
      path: relativeWithin(root, input), bytesInOutput: data.bytesInOutput,
    })).sort((a, b) => sort(a.path, b.path));
    const externalImports = [...new Set(output.imports.filter(entry => entry.external).map(entry => entry.path))].sort();
    return { path: relative, category: classifyPackageFile(relative), ...byteCounts(file.contents),
      retainedInputs, externalImports, exports: [...(output.exports ?? [])].sort() };
  }).sort((a, b) => sort(a.path, b.path));
  return { files, inputs: inputRecords, totals: bundleTotals(files, inputRecords) };
}

