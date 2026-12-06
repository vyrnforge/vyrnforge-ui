import { gzipSync } from 'node:zlib';
import { build, version } from 'esbuild';

const mode = process.argv[2] ?? '--capture';
if (mode !== '--capture') {
  throw new Error('Only --capture is supported. Schema 1 is historical, not a current comparable budget.');
}

const components = ['button', 'tabs', 'dialog'];
const ports = ['react', 'angular', 'vue', 'elements'];
const selectedExport = {
  react: { button: 'Button', tabs: 'TabsRoot', dialog: 'DialogRoot' },
  angular: { button: 'VfButtonDirective', tabs: 'VfTabsRootDirective', dialog: 'VfDialogRootDirective' },
  vue: { button: 'Button', tabs: 'TabsRoot', dialog: 'DialogRoot' },
  elements: { tabs: 'VfTabsElement' },
};
const externals = {
  react: ['react', 'react/*'],
  angular: ['@angular/*', 'rxjs', 'rxjs/*'],
  vue: ['vue', 'vue/*'],
  elements: [],
};

function byteCounts(bytes) {
  return { bytes: bytes.byteLength, gzipBytes: gzipSync(bytes, { level: 9 }).byteLength };
}

async function measure(contents, external) {
  const result = await build({
    absWorkingDir: process.cwd(),
    bundle: true,
    external,
    format: 'esm',
    logLevel: 'silent',
    minify: true,
    platform: 'browser',
    sourcemap: false,
    stdin: { contents, loader: 'js', resolveDir: process.cwd(), sourcefile: 'consumer.mjs' },
    outdir: 'bundle-measurement-output',
    target: ['es2022'],
    treeShaking: true,
    write: false,
  });
  const output = {};
  for (const file of result.outputFiles) {
    const kind = file.path.endsWith('.css') ? 'css' : file.path.endsWith('.js') ? 'js' : null;
    if (!kind || output[kind]) throw new Error('Unexpected representative bundle output: ' + file.path);
    output[kind] = byteCounts(file.contents);
  }
  return output;
}

const measurements = {
  schemaVersion: 2,
  scope: 'workspace-public-browser-entrypoints; same named export; framework peers external; non-React CSS measured separately',
  esbuildVersion: version,
  components: {},
};
for (const component of components) {
  const webCss = await measure(`import '@vyrnforge/web/styles/${component}.css';`, []);
  if (!webCss.css) throw new Error('No resolved public Web CSS for ' + component);
  const entry = { webCss: webCss.css, ports: {} };
  for (const port of ports) {
    const symbol = selectedExport[port]?.[component];
    if (!symbol) continue;
    const root = `@vyrnforge/${port}`;
    const subpath = `${root}/${component}`;
    const measureSelection = specifier => measure(`export { ${symbol} } from '${specifier}';`, externals[port]);
    const selectedSubpath = await measureSelection(subpath);
    const selectedRoot = await measureSelection(root);
    if (!selectedSubpath.js || !selectedRoot.js) throw new Error('Missing selected JavaScript for ' + port + '/' + component);
    if (port === 'react' && (!selectedSubpath.css || !selectedRoot.css)) throw new Error('Missing React browser CSS for ' + component);
    entry.ports[port] = { symbol, subpath: selectedSubpath, rootSelected: selectedRoot };
  }
  measurements.components[component] = entry;
}
process.stdout.write(`${JSON.stringify(measurements, null, 2)}\n`);
