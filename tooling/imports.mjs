import { createRequire, isBuiltin } from 'node:module';
import { readFileSync, existsSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { inside, files } from './repository.mjs';
import { assertExternalImport, packageIdFromSpecifier, dependencyFields } from './policy.mjs';
import { entries, exportPlan, projectionPath } from './product.mjs';

const sourcePattern = /\.(?:[cm]?[jt]sx?|vue|css)$/i;
const unsupportedSource = /\.(?:scss|sass|less|svelte|astro)$/i;
const frameworkGlobals = new Set(['window','document','HTMLElement','Element','NodeList','Document','CustomEvent','customElements','MutationObserver','ResizeObserver','IntersectionObserver','getComputedStyle','requestAnimationFrame','localStorage','sessionStorage','navigator']);
function packageName(specifier) {
  return specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
}
function optionalRequire(root, name) {
  try { return createRequire(path.join(root, 'package.json'))(name); }
  catch { try { return createRequire(import.meta.url)(name); } catch { return null; } }
}

export function rewriteCssImports(root, source, resolve) {
  const postcss = optionalRequire(root, 'postcss');
  const valueParser = optionalRequire(root, 'postcss-value-parser');
  const stylesheet = postcss.parse(source);
  stylesheet.walkAtRules('import', rule => {
    const params = valueParser(rule.params);
    const first = params.nodes.find(node => node.type !== 'space' && node.type !== 'comment');
    const specifier = first?.type === 'function' && first.value.toLowerCase() === 'url'
      ? first.nodes.find(node => node.type !== 'space') : first;
    if (!specifier || !['string', 'word'].includes(specifier.type)) return;
    const replacement = resolve(specifier.value);
    if (replacement) {
      specifier.value = replacement;
      rule.params = params.toString();
    }
  });
  return stylesheet.toString();
}

export function createAnalyzers(root) {
  const ts = optionalRequire(root, 'typescript');
  const vue = optionalRequire(root, '@vue/compiler-sfc');
  const postcss = optionalRequire(root, 'postcss');
  const valueParser = optionalRequire(root, 'postcss-value-parser');
  function script(source, filename, port, language = filename.split('.').at(-1)) {
    if (!ts) return { imports: [], incomplete: ['TypeScript parser unavailable'], forbidden: [] };
    const kinds = { ts: ts.ScriptKind.TS, tsx: ts.ScriptKind.TSX, js: ts.ScriptKind.JS, jsx: ts.ScriptKind.JSX, mts: ts.ScriptKind.TS, cts: ts.ScriptKind.TS, mjs: ts.ScriptKind.JS, cjs: ts.ScriptKind.JS };
    if (!Object.hasOwn(kinds, language)) return { imports: [], incomplete: ['Unsupported script language: ' + language], forbidden: [] };
    const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, kinds[language]);
    const imports = [], incomplete = [], forbidden = [];
    if (ast.parseDiagnostics?.length) incomplete.push('Syntax errors in source');
    function add(node, typeOnly = false) {
      if (node && ts.isStringLiteralLike(node)) imports.push({ specifier: node.text, typeOnly });
      else incomplete.push('Non-literal import or require');
    }
    function visit(node) {
      if (ts.isImportDeclaration(node)) add(node.moduleSpecifier, !!node.importClause?.isTypeOnly);
      else if (ts.isExportDeclaration(node) && node.moduleSpecifier) add(node.moduleSpecifier, !!node.isTypeOnly);
      else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) add(node.moduleReference.expression, !!node.isTypeOnly);
      else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) add(node.argument.literal, true);
      else if (ts.isCallExpression(node)) {
        const callee = node.expression;
        if (callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require')) add(node.arguments[0]);
        if (ts.isPropertyAccessExpression(callee) && callee.name.text === 'glob') incomplete.push('Dynamic glob import');
      }
      // A deliberately limited browser-global sentinel, not a substitute for
      // a DOM-free TS lib and runtime/SSR verification.
      if ((port === 'core' || port === 'icons') && ts.isIdentifier(node) && frameworkGlobals.has(node.text)) {
        const parent = node.parent;
        if (!ts.isPropertyAccessExpression(parent) || parent.expression === node || (ts.isIdentifier(parent.expression) && parent.expression.text === 'globalThis')) forbidden.push('Browser identifier in ' + port + ': ' + node.text);
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    return { imports, incomplete, forbidden };
  }
  function css(source) {
    const result = { imports: [], incomplete: [], forbidden: [] };
    if (!postcss || !valueParser) { result.incomplete.push('CSS AST parser unavailable'); return result; }
    try {
      postcss.parse(source).walkAtRules('import', rule => {
        const first = valueParser(rule.params).nodes.find(node => node.type !== 'space' && node.type !== 'comment');
        const node = first?.type === 'function' && first.value.toLowerCase() === 'url'
          ? first.nodes.find(item => item.type !== 'space') : first;
        if (!node || !['string','word'].includes(node.type)) result.incomplete.push('Unresolved CSS import');
        else result.imports.push({ specifier: node.value, typeOnly: false, css: true });
      });
    } catch { result.incomplete.push('CSS parse failure'); }
    return result;
  }
  function merge(target, value) { for (const key of ['imports','incomplete','forbidden']) target[key].push(...value[key]); }
  return function analyze(source, filename, port) {
    if (filename.endsWith('.css')) return css(source);
    if (!filename.endsWith('.vue')) return script(source, filename, port);
    const result = { imports: [], incomplete: [], forbidden: [] };
    if (!vue) { result.incomplete.push('Vue SFC parser unavailable'); return result; }
    const { descriptor, errors } = vue.parse(source, { filename });
    if (errors.length) result.incomplete.push('Vue SFC parse failure');
    for (const block of [descriptor.script, descriptor.scriptSetup].filter(Boolean)) {
      if (block.src) result.imports.push({ specifier: block.src, typeOnly: false });
      else merge(result, script(block.content, filename, port, block.lang ?? 'js'));
    }
    for (const block of descriptor.styles) {
      if (block.src) result.imports.push({ specifier: block.src, typeOnly: false, css: true });
      else if (!block.lang || block.lang === 'css') merge(result, css(block.content));
      else result.incomplete.push('Unsupported Vue style language: ' + block.lang);
    }
    if (descriptor.template?.src) result.imports.push({ specifier: descriptor.template.src, typeOnly: false });
    if (descriptor.customBlocks.length) result.incomplete.push('Unclassified Vue custom blocks');
    return result;
  };
}

function localCandidates(file, specifier) {
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
  const candidates = [resolved, resolved.replace(/\.js$/, '.ts'), resolved.replace(/\.js$/, '.tsx'), resolved.replace(/\.mjs$/, '.mts'), resolved.replace(/\.cjs$/, '.cts')];
  if (!path.posix.extname(resolved)) candidates.push(...['.ts','.tsx','.js','.jsx','.vue'].map(ext => resolved + ext), ...['index.ts','index.tsx','index.js'].map(name => resolved + '/' + name));
  return candidates;
}

function resolveLocal(root, file, specifier, ownerPath, allowed) {
  const candidates = localCandidates(file, specifier);
  if (!candidates[0].startsWith(ownerPath + '/')) {
    if (candidates.some(candidate => allowed?.has(candidate))) return true;
    throw new Error('Cross-owner relative import: ' + file + ' -> ' + specifier);
  }
  return candidates.some(candidate => existsSync(inside(root, candidate)) && lstatSync(inside(root, candidate)).isFile());
}

function localSpecifier({ specifier, css }) {
  if (specifier.startsWith('.')) return specifier;
  if (css && !/^[@#/]/.test(specifier) && !specifier.includes(':')) return './' + specifier;
}

// Walk the same import edges for graph analysis and staging. Only reachable
// private files are projected, even when several siblings share one module.
export function familySources(root, unit, port, analyzer = createAnalyzers(root)) {
  if (!unit.family) return [];
  const folders = ['contracts', 'behaviors', port];
  if (port === 'web') folders.push('tokens');
  const directories = folders.map(folder => unit.family.path + '/shared/' + folder);
  directories.push(unit.path + '/shared');
  const runtime = file => !/(?:\/(?:docs|studio|test|tests|__tests__|examples)\/|\.(?:test|spec)\.)/.test(file);
  const allowed = new Set(directories.flatMap(folder => files(root, folder)).filter(file =>
    runtime(file) && (/\.tsx?$/.test(file) || (port === 'web' && file.endsWith('.css')))));
  if (!allowed.size) return [];
  const pending = files(root, unit.path + '/' + port).filter(file => runtime(file) && sourcePattern.test(file));
  const selected = new Set();
  for (const file of pending) {
    const result = analyzer(readFileSync(inside(root, file), 'utf8'), file, port);
    for (const dependency of result.imports) {
      const local = localSpecifier(dependency);
      if (!local) continue;
      const target = localCandidates(file, local).find(candidate => allowed.has(candidate));
      if (!target || selected.has(target)) continue;
      selected.add(target);
      pending.push(target);
    }
  }
  return [...selected].sort();
}

export function scanImports(repository, { analyzer = createAnalyzers(repository.root) } = {}) {
  const published = entries(repository);
  const bySpecifier = new Map(published.map(item => [item.specifier, item]));
  const draftEntries = entries(repository, { drafts: true });
  const drafts = new Map(draftEntries.filter(entry => !entry.published).map(item => [item.specifier, item]));
  const sources = [];
  const exportsByPort = new Map(repository.packages.map(pkg => [pkg.id, exportPlan(repository, pkg.id, published).exports]));
  const projectedEntrypoints = new Map();
  for (const unit of repository.units) for (const surface of unit.surfaces) {
    if (surface.generated && !existsSync(inside(repository.root, surface.path))) continue;
    const pkg = repository.packages.find(pkg => pkg.id === surface.package);
    const shared = unit.path + '/shared';
    sources.push({ unit: unit.id, port: surface.package, allowed: new Set(familySources(repository.root, unit, surface.package, analyzer)), ownerPath: surface.path, shared: unit.family ? null : shared, published: surface.published });
    if (surface.published) {
      const destination = pkg.path + '/' + projectionPath(pkg, unit);
      for (const entry of published.filter(entry => entry.unit === unit.id && entry.package === pkg.id)) {
        if (entry.source.startsWith(surface.path + '/')) {
          const file = destination + '/' + entry.source.slice(surface.path.length + 1).replace(/ \(generated\)$/, '');
          projectedEntrypoints.set(file.replace(/\.ts$/, '.js'), entry);
        }
      }
    }
  }
  for (const pkg of repository.packages) {
    // Package shell may contain distribution entrypoints, but must not be a
    // second copy of product source. Scan root src and APF secondary src roots.
    const shellFiles = files(repository.root, pkg.path).filter(file => {
      const relative = file.slice(pkg.path.length + 1);
      return relative.startsWith('src/') || /^[^/]+\/src\//.test(relative);
    });
    sources.push({ unit: null, port: pkg.id, ownerPath: pkg.path, published: true, shellFiles });
  }
  const edges = [], issues = [], unresolved = [];
  const addIssue = (file, message) => issues.push({ file, message });
  const unknown = (file, message) => unresolved.push({ file, message });
  for (const item of sources) {
    const pkg = repository.packages.find(candidate => candidate.id === item.port);
    const declared = new Set(dependencyFields.flatMap(field => Object.keys(pkg.manifest[field] ?? {})));
    const paths = item.shellFiles ?? [...files(repository.root, item.ownerPath), ...item.allowed];
    for (const file of paths) {
      if (unsupportedSource.test(file)) { unknown(file, 'Unsupported source language'); continue; }
      if (!sourcePattern.test(file)) continue;
      if (['core','icons'].includes(item.port) && /\.(css|vue|tsx|jsx)$/.test(file)) addIssue(file, 'Renderer-specific source forbidden in ' + item.port);
      if (item.port === 'web' && /\.(vue|tsx|jsx)$/.test(file)) addIssue(file, 'Framework-specific source forbidden in Web');
      const result = analyzer(readFileSync(inside(repository.root, file), 'utf8'), file, item.port);
      for (const issue of result.forbidden) addIssue(file, issue);
      for (const reason of result.incomplete) unknown(file, reason);
      for (const dependency of result.imports) {
        const { specifier, typeOnly } = dependency;
        const local = localSpecifier(dependency);
        if (local) {
          try {
            const projected = item.shellFiles && projectedEntrypoints.get(path.posix.normalize(path.posix.join(path.posix.dirname(file), local)));
            if (projected) {
              edges.push({ from: 'package:' + pkg.id, to: projected.unit, fromPort: pkg.id, toPort: pkg.id, type: typeOnly ? 'type' : 'runtime', source: file, specifier });
            } else if (!resolveLocal(repository.root, file, local, item.ownerPath, item.allowed)
              && !(item.shared && local.startsWith('./') && resolveLocal(repository.root, item.shared + '/index.ts', local, item.shared))) {
              unknown(file, 'Unresolved local import: ' + specifier);
            }
          }
          catch (error) { addIssue(file, error.message); }
          continue;
        }
        if (specifier.startsWith('#')) {
          const prefix = Object.keys(pkg.manifest.imports ?? {}).find(pattern => pattern.endsWith('/*') && specifier.startsWith(pattern.slice(0, -1)));
          const target = prefix && pkg.manifest.imports[prefix].replace('*', specifier.slice(prefix.length - 1));
          if (target?.startsWith('./dist/') && resolveLocal(repository.root, pkg.path + '/src/index.ts', './' + target.slice('./dist/'.length), pkg.path)) continue;
          unknown(file, 'Unresolved private package import: ' + specifier);
          continue;
        }
        if (specifier.startsWith('/') || /^(?:https?:|data:)/.test(specifier)) {
          unknown(file, 'Unclassified import: ' + specifier); continue;
        }
        if (isBuiltin(specifier)) { addIssue(file, 'Node builtin in UI runtime: ' + specifier); continue; }
        try { assertExternalImport(item.port, specifier); } catch (error) { addIssue(file, error.message); continue; }
        const name = packageName(specifier);
        const targetPort = packageIdFromSpecifier(specifier);
        if (name !== pkg.name && !declared.has(name)) addIssue(file, 'Production import not declared in package dependencies: ' + name);
        if (!targetPort) continue;
        const target = bySpecifier.get(specifier) ?? (!item.published ? drafts.get(specifier) : undefined);
        if (!target) {
          if (drafts.has(specifier) && item.published) addIssue(file, 'Published source imports draft surface: ' + specifier);
          else if ((targetPort !== item.port || typeOnly || specifier !== pkg.name)
            && Object.hasOwn(exportsByPort.get(targetPort) ?? {}, specifier === name ? '.' : './' + specifier.slice(name.length + 1))) {
            // Intentional public root import: package-level dependency is
            // authoritative, but no owner-level dependency is fabricated.
            edges.push({ from: item.unit ?? 'package:' + item.port, to: 'package:' + targetPort, fromPort: item.port, toPort: targetPort, type: 'aggregate', source: file, specifier });
          } else unknown(file, 'Unresolved internal public import: ' + specifier);
          continue;
        }
        if (item.unit !== target.unit || item.port !== targetPort) {
          edges.push({ from: item.unit ?? 'package:' + item.port, to: target.unit, fromPort: item.port, toPort: targetPort, type: typeOnly ? 'type' : 'runtime', source: file, specifier });
        }
      }
    }
  }
  return { edges, issues, unresolved, complete: issues.length === 0 && unresolved.length === 0 };
}
