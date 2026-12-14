// Internal private-workflow admission. This does not provision repositories,
// start workflows, grant access, or enforce billing outside the running job.
export const privateHistoryRepository = 'vyrnforge/vyrnforge-insights-data';
export const measuredRepository = 'vyrnforge/vyrnforge-ui';
export const privateHistoryRemote = 'https://github.com/' + privateHistoryRepository + '.git';
const api = 'https://api.github.com/repos/' + privateHistoryRepository;
const privateRepositoryId = '1493477980';
const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);

function require(condition) {
  if (!condition) throw new Error('Restricted history admission refused');
}

// Credentials are opaque: check only safe transport, not issuer token structure or length.
// The cost attestation is not a billing API. The owner must establish a hard
// no-paid-usage policy before dispatch; an in-job check cannot undo charges.
export function privateWorkflowIdentity(env = process.env, { writer = true } = {}) {
  require(env.GITHUB_ACTIONS === 'true' && env.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
    env.GITHUB_REPOSITORY === privateHistoryRepository && env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_WORKFLOW_REF === privateHistoryRepository + '/.github/workflows/insights-capture.yml@refs/heads/main' &&
    env.VF_INSIGHTS_COST_ATTESTATION === 'no-incremental-paid-usage-verified' &&
    env.VF_INSIGHTS_VISIBILITY_ATTESTATION === 'private-visibility-restricted' &&
    typeof env.GITHUB_REPOSITORY_ID === 'string' && /^[1-9][0-9]*$/u.test(env.GITHUB_REPOSITORY_ID) &&
    typeof env.GITHUB_ACTOR === 'string' && /^[a-zA-Z0-9-]{1,39}$/u.test(env.GITHUB_ACTOR) &&
    typeof env.VF_INSIGHTS_OWNER_LOGIN === 'string' && env.VF_INSIGHTS_OWNER_LOGIN === env.GITHUB_ACTOR &&
    env.GITHUB_TRIGGERING_ACTOR === env.GITHUB_ACTOR &&
    (writer ? typeof env.VF_INSIGHTS_WRITER_TOKEN === 'string' && env.VF_INSIGHTS_WRITER_TOKEN.length > 0 &&
      !/[^\x21-\x7e]/u.test(env.VF_INSIGHTS_WRITER_TOKEN) :
      !env.VF_INSIGHTS_WRITER_TOKEN && !env.GITHUB_TOKEN && !env.GH_TOKEN));
  const mode = env.VF_INSIGHTS_TRUST_MODE ?? 'protected';
  if (mode === 'protected') {
    require(env.GITHUB_REF_PROTECTED === 'true');
    return { repositoryId: env.GITHUB_REPOSITORY_ID, actor: env.GITHUB_ACTOR };
  }
  // This is deliberately not a substitute for GitHub's server-side protection.
  // Owner must independently review the commit, restrict other writers,
  // enforce no-paid usage, and retain the last verified history head.
  require(mode === 'owner-reviewed' && env.GITHUB_REF_PROTECTED === 'false' &&
    env.GITHUB_REPOSITORY_ID === privateRepositoryId && env.GITHUB_ACTOR === 'draglide' &&
    env.VF_INSIGHTS_OWNER_REVIEW === 'reviewed-unprotected-private-trust-boundary-v1' &&
    oid(env.VF_INSIGHTS_REVIEWED_WORKFLOW_SHA) &&
    env.GITHUB_WORKFLOW_SHA === env.VF_INSIGHTS_REVIEWED_WORKFLOW_SHA &&
    env.GITHUB_SHA === env.VF_INSIGHTS_REVIEWED_WORKFLOW_SHA &&
    (env.VF_INSIGHTS_EXPECTED_HISTORY === 'empty' || oid(env.VF_INSIGHTS_EXPECTED_HISTORY)));
  return { repositoryId: env.GITHUB_REPOSITORY_ID, actor: env.GITHUB_ACTOR, mode,
    workflowSha: env.VF_INSIGHTS_REVIEWED_WORKFLOW_SHA,
    expectedHistory: env.VF_INSIGHTS_EXPECTED_HISTORY === 'empty' ? null : env.VF_INSIGHTS_EXPECTED_HISTORY };
}

export async function verifyPrivateWorkflow(env = process.env, request = fetch) {
  const identity = privateWorkflowIdentity(env);
  const read = async url => {
    try {
      const response = await request(url, {
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + env.VF_INSIGHTS_WRITER_TOKEN,
          'X-GitHub-Api-Version': '2022-11-28' },
        redirect: 'error', signal: AbortSignal.timeout(10000),
      });
      require(response.ok);
      return await response.json();
    } catch {
      throw new Error('Restricted history access verification failed');
    }
  };
  const repo = await read(api);
  require(repo.full_name === privateHistoryRepository && String(repo.id) === identity.repositoryId &&
    repo.private === true && repo.visibility === 'private' && repo.owner?.login === 'vyrnforge' &&
    repo.archived === false && repo.disabled !== true);
  if (identity.mode === 'owner-reviewed') {
    require(repo.default_branch === 'main');
    const current = await read(api + '/git/ref/heads/main');
    require(current.ref === 'refs/heads/main' && current.object?.type === 'commit' &&
      current.object.sha === identity.workflowSha);
  }
  const owner = await read(api + '/collaborators/' + encodeURIComponent(identity.actor) + '/permission');
  require(owner.permission === 'admin' && owner.user?.login === identity.actor);
  return identity;
}
