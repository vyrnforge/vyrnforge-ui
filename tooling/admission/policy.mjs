import { existsSync, readFileSync, lstatSync } from 'node:fs';
import path from 'node:path';

// An explicit allowlist: policy, architecture, changesets and app-owned Markdown
// cannot accidentally enter the documentation-only lane.
export const lightweightMarkdown = file => /^(?:README|CHANGELOG)\.md$/.test(file);

// Recognize only existing, purely declarative catalogIcon calls, with literal
// SVG path arrays and a fixed asset identifier. Any other source (including new
// icons, shared helpers, renames or altered export names) selects normal impact.
export function isLiteralIcon(file, source) {
  const match = /^product\/catalogs\/system-icons\/icons\/([a-z][a-z0-9-]*)\.ts$/.exec(file);
  if (!match || typeof source !== 'string') return false;
  const asset = match[1];
  const symbol = asset.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()) + 'Icon';
  const escaped = value => value.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
  const glyph = `(?:'(?=[Mm])[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\\s-]+'|"(?=[Mm])[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\\s-]+")`;
  const array = '\\[\\s*' + glyph + '(?:\\s*,\\s*' + glyph + ')*\\s*,?\\s*\\]';
  return new RegExp(
    "^\\s*import\\s*\\{\\s*catalogIcon\\s*\\}\\s*from\\s*['\"]\\./_shared\\.js['\"]\\s*;\\s*"
    + 'export\\s+const\\s+' + escaped(symbol) + '\\s*=\\s*(?:/\\*\\s*@__PURE__\\s*\\*/\\s*)?catalogIcon\\(\\s*'
    + "['\"]" + escaped(asset) + "['\"]\\s*,\\s*" + array + '(?:\\s*,\\s*' + array + '){1,3}\\s*,?\\s*\\)\\s*;\\s*$'
  ).test(source);
}

export function iconArtworkOnly(root, files, readBase) {
  return files.length > 0 && typeof readBase === 'function' && files.every(file => {
    const absolute = path.resolve(root, file);
    return /^product\/catalogs\/system-icons\/icons\/[a-z][a-z0-9-]*\.ts$/.test(file)
      && existsSync(absolute) && lstatSync(absolute).isFile()
      && isLiteralIcon(file, readBase(file))
      && isLiteralIcon(file, readFileSync(absolute, 'utf8'));
  });
}

export const requiresPackedConsumer = file => /^(?:pnpm-lock\.yaml|pnpm-workspace\.yaml|packages\/[^/]+\/(?:package\.json|project\.json)|tooling\/(?:packaging|product|build)\.mjs)$/.test(file)
  || /^product\/.*\/(?:component|pattern|unit)\.json$/.test(file);

const dependencyKeys = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies',
  'peerDependenciesMeta', 'overrides', 'resolutions', 'pnpm', 'packageManager', 'engines',
  'bundleDependencies', 'bundledDependencies', 'os', 'cpu', 'libc', 'volta'];
const canonical = value => Array.isArray(value) ? value.map(canonical)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;

export function requiresDependencyAudit(file, { before, after } = {}) {
  if (/^(?:pnpm-lock\.yaml|pnpm-workspace\.yaml|\.npmrc|\.pnpmfile\.cjs|pnpmfile\.cjs)$/.test(file) || /^patches\//.test(file)) return true;
  if (!/(?:^|\/)package\.json$/.test(file)) return false;
  try {
    const declarations = source => {
      const manifest = JSON.parse(source);
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('Invalid manifest');
      return JSON.stringify(canonical(Object.fromEntries(dependencyKeys.map(key => [key, manifest[key]]))));
    };
    return declarations(before) !== declarations(after);
  } catch { return true; }
}

// A bounded local-reference check for ordinary root documentation. Ignore
// generated site routes, external URLs, fragments and fenced code examples.
export function checkMarkdownReferences(root, files) {
  const issues = [];
  for (const file of files.filter(lightweightMarkdown)) {
    let fence = null;
    for (const [index, line] of readFileSync(path.join(root, file), 'utf8').split(/\r?\n/).entries()) {
      const marker = /^\s*(`{3,}|~{3,})/.exec(line);
      if (marker) {
        if (!fence) fence = marker[1][0];
        else if (marker[1][0] === fence) fence = null;
        continue;
      }
      if (fence) continue;
      for (const match of line.matchAll(/\]\((?:<([^>]+)>|([^\s)]+))(?:\s+["'][^)]*["'])?\)/g)) {
        const raw = match[1] ?? match[2];
        if (/^(?:[a-z][a-z0-9+.-]*:|[\/#])/i.test(raw)) continue;
        let target;
        try { target = decodeURIComponent(raw.split(/[?#]/)[0]); }
        catch { issues.push({file, line: index + 1, target: raw}); continue; }
        if (!target) continue;
        const resolved = path.resolve(root, path.dirname(file), target);
        const relative = path.relative(root, resolved);
        if (relative === '..' || relative.startsWith('..' + path.sep) || !existsSync(resolved)) {
          issues.push({file, line: index + 1, target: raw});
        }
      }
    }
  }
  return issues;
}
