// Internal private-workflow admission. This does not provision repositories,
// start workflows, grant access, or enforce billing outside the running job.
export const privateHistoryRepository = 'vyrnforge/vyrnforge-insights-data';
export const measuredRepository = 'vyrnforge/vyrnforge-ui';
export const privateHistoryRemote = 'https://github.com/' + privateHistoryRepository + '.git';
const api = 'https://api.github.com/repos/' + privateHistoryRepository;

function require(condition) {
  if (!condition) throw new Error('Restricted history admission refused');
}

// The cost attestation is not a billing API. The owner must establish a hard
// no-paid-usage policy before dispatch; an in-job check cannot undo charges.
export function privateWorkflowIdentity(env = process.env, { writer = true } = {}) {
  require(env.GITHUB_ACTIONS === 'true' && env.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
    env.GITHUB_REPOSITORY === privateHistoryRepository && env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_REF_PROTECTED === 'true' &&
    env.GITHUB_WORKFLOW_REF === privateHistoryRepository + '/.github/workflows/insights-capture.yml@refs/heads/main' &&
    env.VF_INSIGHTS_COST_ATTESTATION === 'no-incremental-paid-usage-verified' &&
    env.VF_INSIGHTS_VISIBILITY_ATTESTATION === 'private-visibility-restricted' &&
    typeof env.GITHUB_REPOSITORY_ID === 'string' && /^[1-9][0-9]*$/u.test(env.GITHUB_REPOSITORY_ID) &&
    typeof env.GITHUB_ACTOR === 'string' && /^[a-zA-Z0-9-]{1,39}$/u.test(env.GITHUB_ACTOR) &&
    typeof env.VF_INSIGHTS_OWNER_LOGIN === 'string' && env.VF_INSIGHTS_OWNER_LOGIN === env.GITHUB_ACTOR &&
    env.GITHUB_TRIGGERING_ACTOR === env.GITHUB_ACTOR &&
    (writer ? typeof env.VF_INSIGHTS_WRITER_TOKEN === 'string' && /^[a-zA-Z0-9_]+$/u.test(env.VF_INSIGHTS_WRITER_TOKEN) :
      !env.VF_INSIGHTS_WRITER_TOKEN && !env.GITHUB_TOKEN && !env.GH_TOKEN));
  return { repositoryId: env.GITHUB_REPOSITORY_ID, actor: env.GITHUB_ACTOR };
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
  const owner = await read(api + '/collaborators/' + encodeURIComponent(identity.actor) + '/permission');
  require(owner.permission === 'admin' && owner.user?.login === identity.actor);
  return identity;
}
