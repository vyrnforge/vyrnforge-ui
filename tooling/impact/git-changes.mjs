import { execFileSync } from 'node:child_process';

function gitPaths(args, cwd) {
  // Git's default line-oriented format quotes unusual filenames. NUL-delimited
  // output preserves the actual path, including whitespace and Unicode.
  return execFileSync('git', [...args, '-z'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).split('\0').filter(Boolean);
}

export function changedPathsFromGit(base, head, cwd = process.cwd()) {
  if (!base || !head) throw new Error('Both --base and --head are required');
  return gitPaths(['diff', '--no-renames', '--name-only', `${base}...${head}`], cwd);
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function resolvableRef(ref, cwd) {
  try {
    git(['rev-parse', '--verify', ref], cwd);
    return true;
  } catch {
    return false;
  }
}

export function changedPathsFromLocal(baseRef = process.env.NX_BASE, cwd = process.cwd()) {
  const base = baseRef
    || (resolvableRef('origin/main', cwd) ? 'origin/main' : resolvableRef('main', cwd) ? 'main' : null);
  if (!base) throw new Error('Local impact planning requires a reachable main/origin/main base or NX_BASE');
  const mergeBase = git(['merge-base', base, 'HEAD'], cwd);
  const commands = [
    ['diff', '--no-renames', '--name-only', `${mergeBase}...HEAD`],
    ['diff', '--no-renames', '--name-only'],
    ['diff', '--no-renames', '--name-only', '--cached'],
    ['ls-files', '--others', '--exclude-standard'],
  ];
  const paths = new Set(commands.flatMap((args) => gitPaths(args, cwd)));
  return [...paths].sort();
}
