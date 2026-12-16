import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageDefinition, publicPackageNames } from '../package-model.mjs';
import { selectVerificationPackages } from './package-scope.mjs';
import { flattenExportTargets } from './package-export-targets.mjs';
import { stagePortableTarballs, installFrozenConsumer } from './packed-consumer-lock.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const rootManifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

function internalPackageName(specifier) {
  return /^@vyrnforge\/([^/]+)$/.exec(specifier)?.[1] ?? null;
}

function packageDependencyClosure(selected) {
  const closure = new Set();
  const visit = (name) => {
    if (closure.has(name)) return;
    closure.add(name);
    for (const dependency of packageDefinition(name)?.internalDependencies ?? []) {
      const dependencyName = internalPackageName(dependency);
      if (dependencyName) visit(dependencyName);
    }
  };
  for (const name of selected) visit(name);
  return publicPackageNames.filter((name) => closure.has(name));
}

function rootVersion(name) {
  const version = rootManifest.devDependencies?.[name]
    ?? rootManifest.dependencies?.[name]
    ?? rootManifest.peerDependencies?.[name];
  if (!version || version.startsWith('workspace:')) {
    throw new Error(`Packed consumer requires a pinned root dependency version for ${name}`);
  }
  return version;
}

function publicModuleSpecifiers(manifest) {
  const specifiers = [];
  for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
    if (subpath !== '.' && !subpath.startsWith('./')) continue;
    if (subpath.includes('*')) {
      throw new Error(`${manifest.name} uses wildcard public export ${subpath}; packed-consumer enumeration requires explicit public module subpaths`);
    }
    if (subpath === './package.json' || subpath.endsWith('.css')) continue;
    const targets = flattenExportTargets(target);
    if (!targets.some((entry) => /\.(?:[cm]?js)$/.test(entry))) continue;
    specifiers.push(subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`);
  }
  return specifiers;
}

function releaseManifest(manifest) {
  const result = structuredClone(manifest);
  delete result.private;
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [name, value] of Object.entries(result[field] ?? {})) {
      if (typeof value === 'string' && value.startsWith('workspace:')) result[field][name] = '0.0.0-rebuild';
    }
  }

  // The Angular workspace manifest describes build outputs under ./dist. Its
  // release manifest must also use standards-compliant condition ordering and
  // expose package metadata from the packed root.
  if (result.name === '@vyrnforge/angular') {
    for (const [entrypoint, target] of Object.entries(result.exports ?? {})) {
      if (entrypoint === './package.json') {
        result.exports[entrypoint] = './package.json';
        continue;
      }
      if (target && typeof target === 'object' && typeof target.types === 'string' && typeof target.import === 'string') {
        result.exports[entrypoint] = {
          types: target.types,
          import: { types: target.types, default: target.import },
          default: target.default ?? target.import,
        };
      }
    }
  }
  return result;
}

// The normal verifier retains its original command sequence and output. Insights
// receives the same artifacts and installed consumer before cleanup, without logs.
export async function verifyPackedPackages({
  requestedPackages = selectVerificationPackages({ label: 'packed-package' }),
  outputRoot = path.join(root, 'tmp/package-validation'),
  silent = false,
  onPrepared = null,
  consumerLock = null,
  cleanBuild = false,
} = {}) {
  const tarballRoot = path.join(outputRoot, 'tarballs');
  function run(command, args, options = {}) {
    return execFileSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: options.capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
      ...options,
      ...(silent ? { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, NX_DAEMON: 'false', NX_SKIP_REMOTE_CACHE: 'true' } } : {}),
    });
  }
  const validationPackages = packageDependencyClosure(requestedPackages);

  rmSync(outputRoot, { recursive: true, force: true });
  mkdirSync(tarballRoot, { recursive: true });

  const projects = validationPackages.map((name) => `@vyrnforge/${name}`).join(',');
  run('pnpm', ['exec', 'nx', 'run-many', '-t', 'build', `--projects=${projects}`, ...(silent || cleanBuild ? ['--skip-nx-cache'] : [])]);
  run('node', ['tooling/verify/package-contracts.mjs']);
  run('node', ['tooling/verify/api-reports.mjs', '--packages', validationPackages.join(','),
    ...(silent ? ['--report-temp-root', path.join(outputRoot, 'api-reports')] : [])]);

  const tarballs = new Map();
  const publicSpecifiers = new Set();
  for (const name of validationPackages) {
    const packageRoot = path.join(root, 'packages', name);
    if (!existsSync(path.join(packageRoot, 'dist'))) throw new Error(`@vyrnforge/${name} did not produce a dist directory`);

    const stage = path.join(outputRoot, 'staging', name);
    mkdirSync(stage, { recursive: true });
    cpSync(path.join(packageRoot, 'dist'), path.join(stage, 'dist'), { recursive: true });

    const manifest = releaseManifest(JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8')));
    for (const specifier of publicModuleSpecifiers(manifest)) publicSpecifiers.add(specifier);
    writeFileSync(path.join(stage, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);

    const packedOutput = run('npm', ['pack', '--ignore-scripts', '--pack-destination', tarballRoot], { cwd: stage, capture: true }).trim();
    const packedPath = packedOutput.split(/\r?\n/).at(-1);
    const tarballPath = path.resolve(tarballRoot, path.basename(packedPath));
    if (!existsSync(tarballPath)) throw new Error(`package pack did not produce ${tarballPath}`);
    tarballs.set(name, tarballPath);

    run('pnpm', ['exec', 'publint', tarballPath, '--strict']);

    const cssEntrypoints = Object.keys(manifest.exports ?? {})
      .filter((entrypoint) => entrypoint.endsWith('.css'))
      .map((entrypoint) => entrypoint.replace(/^\.\//, ''));
    const attwArgs = ['exec', 'attw', tarballPath, '--profile', 'esm-only'];
    if (name === 'angular') attwArgs.push('--ignore-rules', 'internal-resolution-error');
    if (cssEntrypoints.length > 0) attwArgs.push('--exclude-entrypoints', ...cssEntrypoints);
    run('pnpm', attwArgs);
  }

  const consumerRoot = mkdtempSync(path.join(tmpdir(), 'vyrnforge-packed-consumer-'));
  try {
    const dependencies = consumerLock ? stagePortableTarballs(consumerRoot, tarballs) :
      Object.fromEntries(validationPackages.map((name) => [`@vyrnforge/${name}`, `file:${tarballs.get(name)}`]));
    dependencies.typescript = rootVersion('typescript');
    if (validationPackages.includes('angular')) {
      Object.assign(dependencies, {
        '@angular/common': rootVersion('@angular/common'),
        '@angular/compiler': rootVersion('@angular/compiler'),
        '@angular/core': rootVersion('@angular/core'),
        '@angular/platform-browser': rootVersion('@angular/platform-browser'),
        '@angular/platform-server': rootVersion('@angular/platform-server'),
        rxjs: rootVersion('rxjs'),
      });
    }
    if (validationPackages.includes('react')) {
      Object.assign(dependencies, {
        '@types/react': rootVersion('@types/react'),
        '@types/react-dom': rootVersion('@types/react-dom'),
        react: rootVersion('react'),
        'react-dom': rootVersion('react-dom'),
      });
    }
    if (validationPackages.includes('vue')) dependencies.vue = rootVersion('vue');
    const consumerManifest = { name: 'vyrnforge-packed-consumer', private: true, type: 'module', dependencies };
    writeFileSync(path.join(consumerRoot, 'package.json'), `${JSON.stringify(consumerManifest, null, 2)}\n`);

    const sortedSpecifiers = [...publicSpecifiers].sort();
    // Exercise concrete private helper paths as well as generic internal roots.
    const privateSpecifiers = validationPackages.flatMap((name) => [
      `@vyrnforge/${name}/internal`,
      `@vyrnforge/${name}/src/index.js`,
      ...(['react', 'vue', 'elements'].includes(name)
        ? [
            `@vyrnforge/${name}/internal/matching-locale`,
            `@vyrnforge/${name}/internal/matching-locale.js`,
            `@vyrnforge/${name}/dist/internal/matching-locale.js`,
          ]
        : []),
    ]);
    writeFileSync(
      path.join(consumerRoot, 'smoke.mjs'),
      `${validationPackages.includes('angular') ? "import '@angular/compiler';\n" : ''}const publicSpecifiers=${JSON.stringify(sortedSpecifiers)};\nawait Promise.all(publicSpecifiers.map((specifier)=>import(specifier)));\nconst privateSpecifiers=${JSON.stringify(privateSpecifiers)};\nfor(const specifier of privateSpecifiers){try{await import(specifier);throw new Error('private subpath unexpectedly importable: '+specifier)}catch(error){if(error?.message?.startsWith('private subpath unexpectedly importable:'))throw error;if(error?.code!=='ERR_PACKAGE_PATH_NOT_EXPORTED')throw error;}}\n`,
    );

    const typeImports = sortedSpecifiers
      .map((specifier, index) => `import type * as Surface${index} from ${JSON.stringify(specifier)};`)
      .join('\n');
    const typeTuple = sortedSpecifiers.map((_, index) => `typeof Surface${index}`).join(',');
    // A namespace typeof witness cannot exercise type-only public exports.
    // Check the existing Button unions from actual installed public subpaths;
    // never require a port or a component outside the selected package closure.
    const buttonTypeWitnesses = ['react', 'angular', 'vue']
      .filter((port) => publicSpecifiers.has(`@vyrnforge/${port}/button`))
      .map((port) => {
        const specifier = JSON.stringify(`@vyrnforge/${port}/button`);
        return `import type { ButtonSize as ${port}Size, ButtonVariant as ${port}Variant } from ${specifier};
export type ${port}SizeContract = AssertPacked<EqualPacked<${port}Size, 'sm' | 'md' | 'lg'>>;
export type ${port}VariantContract = AssertPacked<EqualPacked<${port}Variant, 'primary' | 'secondary' | 'ghost'>>;`;
      }).join('\n');
    writeFileSync(
      path.join(consumerRoot, 'consumer.ts'),
      `${typeImports}\nexport type PackedConsumerSurface=[${typeTuple}];\ntype AssertPacked<T extends true> = T;\ntype EqualPacked<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;\n${buttonTypeWitnesses}\n`,
    );
    writeFileSync(path.join(consumerRoot, 'tsconfig.json'), `${JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true, skipLibCheck: false }, include: ['consumer.ts'] }, null, 2)}\n`);
    const frozenConsumer = consumerLock ? installFrozenConsumer({ consumerRoot, manifest: consumerManifest, mode: consumerLock, run }) : null;
    if (!consumerLock) run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumerRoot });
    run('npm', ['exec', '--', 'tsc', '-p', 'tsconfig.json'], { cwd: consumerRoot });
    run(process.execPath, ['smoke.mjs'], { cwd: consumerRoot });

    // In addition to Node's CSS-free direct import, verify a real browser
    // bundler consumes CSS from the INSTALLED React tarball without app imports.
    if (validationPackages.includes('react')) {
      const clientSource = path.join(consumerRoot, 'browser-consumer.mjs');
      const output = path.join(consumerRoot, 'browser-output');
      const metafile = path.join(consumerRoot, 'browser-metafile.json');
      writeFileSync(clientSource,
        "import { Code } from '@vyrnforge/react/code';\nconsole.log(Code);\n");
      run('pnpm', [
        'exec', 'esbuild', clientSource, '--bundle', '--platform=browser',
        '--format=esm', `--outdir=${output}`, `--metafile=${metafile}`, '--external:react', '--external:react-dom',
      ]);
      // Code is native markup with a type-only Text dependency. Check actual
      // emitted JavaScript contributions, not merely modules esbuild inspected.
      const metadata = JSON.parse(readFileSync(metafile, 'utf8'));
      const jsOutput = Object.entries(metadata.outputs).find(([file]) =>
        path.resolve(root, file) === path.join(output, 'browser-consumer.js'))?.[1];
      if (!jsOutput) throw new Error('Packed React browser entry did not emit JavaScript evidence');
      const installed = path.join(consumerRoot, 'node_modules', '@vyrnforge');
      const contributors = Object.entries(jsOutput.inputs)
        .filter(([, contribution]) => contribution.bytesInOutput > 0)
        .map(([file]) => path.relative(installed, path.resolve(root, file)).split(path.sep).join('/'))
        .filter((file) => !file.startsWith('../') && !path.isAbsolute(file))
        .sort();
      const allowed = ['react/dist/components/code/index.js', 'react/dist/components/code/browser.js'];
      if (!contributors.includes(allowed[0]) || contributors.some((file) => !allowed.includes(file))) {
        throw new Error('Packed Code JavaScript includes unexpected VyrnForge runtime modules: ' + contributors.join(', '));
      }
      if (!silent) console.log('Packed Code JavaScript contributions: ' + contributors.join(', '));
      const css = path.join(output, 'browser-consumer.css');
      if (!existsSync(css)) throw new Error('Packed React browser entry did not emit automatic CSS');
      const source = readFileSync(css, 'utf8');
      if (!source.includes('data-vf-code') || !source.includes('data-vf-text') ||
          source.includes('data-vf-button') || source.includes('data-vf-kbd')) {
        throw new Error('Packed React CSS must include Code + Text, but not unrelated component styles');
      }
    }
    if (onPrepared) await onPrepared({ tarballs, consumerRoot, validationPackages, frozenConsumer });
  } finally {
    rmSync(consumerRoot, { recursive: true, force: true });
  }

  if (!silent) console.log(
    `Validated requested packages ${requestedPackages.join(', ')} using dependency closure ${validationPackages.join(', ')} ` +
    `and ${publicSpecifiers.size} explicit public module entrypoints with package contracts, API Extractor, publint, attw, and an installed tarball consumer.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const release = process.env.VF_RELEASE_CLEAN_BUILD === 'true';
  await verifyPackedPackages({ cleanBuild: release, consumerLock: release ? { mode: 'capture' } : null });
}
