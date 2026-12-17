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

export function modifiedPathsFromGit(base, head, cwd = process.cwd()) {
  if (!base || !head) throw new Error('Both --base and --head are required');
  return gitPaths(['diff', '--no-renames', '--diff-filter=M', '--name-only', `${base}...${head}`], cwd);
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

// GitHub PR validation checks out the synthetic merge, not the branch head.
// The event's base SHA can lag the merge's actual target parent when main
// advances concurrently. Require proven merge lineage before narrowing.
export function resolvePrValidationBase(eventBase, mergeHead, prHead, cwd = process.cwd()) {
  const validSha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (![eventBase, mergeHead, prHead].every(validSha)) {
    throw new Error('PR validation requires exact event base, merge and PR-head SHAs');
  }
  if (git(['rev-parse', 'HEAD'], cwd) !== mergeHead) {
    throw new Error('PR validation checkout does not match the supplied merge SHA');
  }
  const [commit, actualBase, actualPrHead, ...otherParents] = git(['rev-list', '--parents', '-n', '1', mergeHead], cwd).split(/\s+/);
  if (commit !== mergeHead || !actualBase || actualPrHead !== prHead || otherParents.length) {
    throw new Error('PR validation expected a two-parent synthetic merge with the event PR head as second parent');
  }
  try {
    git(['merge-base', '--is-ancestor', eventBase, actualBase], cwd);
  } catch {
    throw new Error('PR validation event base is not an ancestor of the actual merge base; require a fresh valid event');
  }
  return actualBase;
}

// Depth-two checkout is sufficient only for the exact ordinary PR pair.
// Stale event bases must recover full history before planning. The normal
// resolver still runs independently after this optimization probe.
export function hasExactPrHistory(eventBase, mergeHead, prHead, cwd = process.cwd()) {
  try {
    return resolvePrValidationBase(eventBase, mergeHead, prHead, cwd) === eventBase &&
      git(['merge-base', eventBase, mergeHead], cwd) === eventBase &&
      git(['cat-file', '-t', eventBase + '^{tree}'], cwd) === 'tree' &&
      git(['cat-file', '-t', prHead + '^{tree}'], cwd) === 'tree';
  } catch {
    return false;
  }
}

// Merge queues validate the complete combined candidate relative to its event
// base. Do not assume the head is an ordinary two-parent PR merge.
export function resolveMergeGroupValidationBase(base, head, cwd = process.cwd()) {
  const validSha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (!validSha(base) || !validSha(head) || base === head) {
    throw new Error('merge-group validation requires distinct exact base and candidate SHAs');
  }
  if (git(['rev-parse', 'HEAD'], cwd) !== head) throw new Error('merge-group checkout does not match exact candidate');
  try {
    git(['merge-base', '--is-ancestor', base, head], cwd);
  } catch {
    throw new Error('merge-group base is not an ancestor of the candidate');
  }
  return base;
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
