import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The first-parent chain orders previous main revisions even when workflow
// runs complete out of order or the same commit is re-run.
export function selectMainBaseline(runs, firstParentHistory, isTrusted) {
  const successful = new Set(runs.filter((run) =>
    run.path === '.github/workflows/main.yml' && run.head_branch === 'main' &&
    ['push', 'workflow_dispatch'].includes(run.event) && run.status === 'completed' && run.conclusion === 'success' &&
    /^[a-f0-9]{40}$/.test(run.head_sha)).map((run) => run.head_sha));
  return firstParentHistory.slice(1).find((sha) => successful.has(sha) && isTrusted(sha)) ?? null;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const head = process.env.GITHUB_SHA;
  if (!/^[a-f0-9]{40}$/.test(head ?? '')) throw new Error('Main baseline requires exact GITHUB_SHA');
  const history = execFileSync('git', ['rev-list', '--first-parent', head], { encoding: 'utf8' }).trim().split('\n');
  let base = null;
  try {
    const url = new URL(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/main.yml/runs`);
    url.search = new URLSearchParams({ branch: 'main', status: 'success', per_page: '100' }).toString();
    const response = await fetch(url, { headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28',
    }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error('Main validation history unavailable: ' + response.status);
    const result = await response.json();
    if (!Array.isArray(result.workflow_runs)) throw new Error('Invalid main validation history');
    base = selectMainBaseline(result.workflow_runs, history, (sha) => {
      try {
        // Older success runs used the previous-push model. Start a new
        // assurance epoch with broad validation instead of inheriting gaps.
        const workflow = execFileSync('git', ['show', sha + ':.github/workflows/main.yml'], { encoding: 'utf8' });
        return workflow.includes("VF_MAIN_BASELINE_EPOCH: '2'");
      } catch {
        return false;
      }
    });
  } catch (error) {
    console.warn('Main baseline lookup failed; broad recovery will run: ' + error.message);
  }
  console.log('Main validation baseline: ' + (base ?? 'none; broad recovery required'));
  appendFileSync(process.env.GITHUB_OUTPUT, `base_sha=${base ?? ''}\n`);
}
