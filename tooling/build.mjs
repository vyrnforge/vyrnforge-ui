import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { discover, slash } from './repository.mjs';
import { stage } from './packaging.mjs';

const repository = discover();
const pkg = repository.packages.find(candidate => candidate.id === process.argv[2]);
if (!pkg) throw new Error('Usage: node tooling/build.mjs <package>');

const packageRoot = path.join(repository.root, pkg.path);
const stageParent = path.join(repository.root, '.tooling/stage');
mkdirSync(stageParent, { recursive: true });
const work = mkdtempSync(path.join(stageParent, pkg.id + '-'));
const previous = path.join(work, 'previous');
let retainBackup = false;
try {
  const destination = slash(path.relative(repository.root, path.join(work, 'package')));
  const staged = path.join(repository.root, stage(repository, pkg.id, { destination }));
  const dependencies = path.join(packageRoot, 'node_modules');
  if (existsSync(dependencies)) symlinkSync(dependencies, path.join(staged, 'node_modules'), 'junction');
  const adapter = path.join(packageRoot, 'build/projected.mjs');
  if (existsSync(adapter)) {
    const { build } = await import(pathToFileURL(adapter));
    await build({ repository, pkg, packageRoot, staged, compile });
  } else {
    compile();
  }

  const dist = path.join(packageRoot, 'dist');
  const built = path.join(staged, 'dist');
  let preserveDirectory = false;
  if (existsSync(dist)) {
    try {
      renameSync(dist, previous);
    } catch (error) {
      if (process.platform !== 'win32' || !['EPERM', 'EBUSY'].includes(error.code)) throw error;
      preserveDirectory = true;
    }
  }
  try {
    if (preserveDirectory) replaceContents(dist, built, previous);
    else renameSync(built, dist);
  } catch (error) {
    retainBackup = Boolean(error.retainBackup);
    if (!preserveDirectory && existsSync(previous)) {
      retainBackup = true;
      renameSync(previous, dist);
      retainBackup = false;
    }
    throw error;
  }
} finally {
  if (!retainBackup) rmSync(work, { recursive: true, force: true });
}

function replaceContents(dest, built, backup) {
  const list = root => readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)));
  const oldFiles = new Set(list(dest));
  const newFiles = new Set(list(built));
  cpSync(dest, backup, { recursive: true });
  try {
    cpSync(built, dest, { recursive: true });
    for (const file of oldFiles) if (!newFiles.has(file)) rmSync(path.join(dest, file));
  } catch (error) {
    try {
      cpSync(backup, dest, { recursive: true });
      for (const file of newFiles) if (!oldFiles.has(file)) rmSync(path.join(dest, file), { force: true });
    } catch (restoreError) {
      const failure = new AggregateError([error, restoreError], 'Unable to restore output; backup at ' + backup);
      failure.retainBackup = true;
      throw failure;
    }
    throw error;
  }
}

function compile() {
  const staged = path.join(work, 'package');
  const config = path.join(staged, 'tsconfig.json');
  writeFileSync(config, JSON.stringify({
    extends: slash(path.join(packageRoot, 'tsconfig.json')),
    compilerOptions: { rootDir: './src', outDir: './dist', inlineSources: true },
    include: ['src/**/*.ts', 'src/**/*.tsx'],
  }, null, 2) + '\n');
  execFileSync(process.execPath, [
    path.join(repository.root, 'node_modules/typescript/bin/tsc'), '-p', config,
  ], { cwd: staged, stdio: 'inherit' });
}
