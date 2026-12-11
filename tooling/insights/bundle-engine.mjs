import path from 'node:path';
import { realpathSync } from 'node:fs';
import { build, version } from 'esbuild';
import { byteCounts, classifyPackageFile } from './package-archive.mjs';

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
    return { path: relative, bytes: data.bytes };
  }).sort((a, b) => sort(a.path, b.path));
  const files = result.outputFiles.map(file => {
    const relative = relativeWithin(root, file.path);
    const output = result.metafile.outputs[relative];
    if (!output || output.bytes !== file.contents.length) throw new Error('Metafile output does not reconcile');
    const retainedInputs = Object.entries(output.inputs).map(([input, data]) => ({
      path: relativeWithin(root, input), bytesInOutput: data.bytesInOutput,
    })).sort((a, b) => sort(a.path, b.path));
    const externalImports = output.imports.filter(entry => entry.external).map(entry => entry.path).sort();
    return { path: relative, category: classifyPackageFile(relative), ...byteCounts(file.contents),
      retainedInputs, externalImports, exports: [...output.exports].sort() };
  }).sort((a, b) => sort(a.path, b.path));
  return { files, inputs: inputRecords, totals: bundleTotals(files, inputRecords) };
}

export function bundleTotals(files, inputs) {
  const inputPaths = new Set(inputs.map(input => input.path));
  if (inputPaths.size !== inputs.length || inputs.some(input => !Number.isSafeInteger(input.bytes) || input.bytes < 0)) {
    throw new Error('Invalid bundle input evidence');
  }
  const seen = new Set();
  const totals = Object.fromEntries(['javascript', 'css', 'assets', 'other'].map(kind =>
    [kind, { bytes: 0, gzipBytes: 0, brotliBytes: 0 }]));
  for (const file of files) {
    if (seen.has(file.path) || !totals[file.category] || file.category !== classifyPackageFile(file.path) ||
        !/^[a-f0-9]{64}$/u.test(file.sha256) ||
        ![file.bytes, file.gzipBytes, file.brotliBytes].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new Error('Invalid bundle output');
    }
    seen.add(file.path);
    const retained = new Set();
    for (const input of file.retainedInputs) {
      if (!inputPaths.has(input.path) || retained.has(input.path) || !Number.isSafeInteger(input.bytesInOutput) ||
          input.bytesInOutput < 0) throw new Error('Invalid retained input');
      retained.add(input.path);
    }
    if (file.retainedInputs.reduce((sum, input) => sum + input.bytesInOutput, 0) > file.bytes) {
      throw new Error('Retained input contributions exceed emitted output');
    }
    for (const key of ['bytes', 'gzipBytes', 'brotliBytes']) totals[file.category][key] += file[key];
  }
  return totals;
}
