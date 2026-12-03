# CI operations

`tooling/ci/` owns operational repository automation rather than product validation. GitHub Actions YAML orchestrates it; validation planning remains under `tooling/impact/`.

## Repository retention

`.github/workflows/actions-retention.yml` runs after merged PRs and daily. It has **independent jobs** for workflow-run history and issue-unlinked stale branches. Run cleanup needs Actions write but only read-only repository contents; branch cleanup needs contents and Issues access but does not receive Actions write. Both jobs check out trusted default-branch code. A failure in branch inspection does not prevent the separate run-history job from executing.

A manual workflow dispatch defaults to `dry_run: true`; each job uploads its own JSON report with candidates, results and residual counts. The run-history policy is **six days** for every completed category: PR, main, docs, retention, scheduled, dynamic, release and unknown. In-progress/queued runs and the currently running cleanup run are not deleted. Superseded merged-PR runs can be pruned earlier, while their final successful evidence remains eligible for ordinary six-day expiry.

Each run-history batch deletes **at most 200** records and refreshes GitHub's run listing before planning the next batch. An execution permits **up to four batches** (maximum 800 deletions, subject to retries and the job's 20-minute timeout). The final refreshed listing must show no more eligible records; otherwise the job fails visibly with the remaining backlog in its report instead of claiming that configured policy equals verified retention. Rate-limited or failed deletion requests are also reported as errors. A later scheduled or merged-PR execution can continue the backlog; this policy is an operational enforcement attempt, not native provider-side hard expiry. An explicit manual `pull_request` input narrows the run job to that merged PR rather than performing the whole age sweep.

The repository's artifact limit was observed as **five days** in live Actions logs on November 23, 2026, so this workflow explicitly uploads reports for five days. Other workflows may have their own shorter effective artifact lifetime, independent of the run history. Repository settings remain the authority for the artifact maximum.

Deletion uses bounded sequential requests; GitHub API reads use capped concurrency and transient rate-limit retry/backoff. When branch inspection fails, the job reports failure rather than deleting branches on incomplete evidence. For branch-specific eligibility and protections, see [README.branch-retention.md](./README.branch-retention.md).

Do not place product verification, test runners, or workflow-specific one-off replacements here. Add CI tooling only when operationally reusable.

## Documentation Pages promotion

Pages promotes the exact validated Main artifact, without rebuilding. After environment admission it re-resolves the freshest eligible validated source. The deployment job sets one `PAGES_ARTIFACT_NAME` from `github.run_id` and `github.run_attempt`, passed to both the upload and deploy actions. GitHub keeps artifacts from earlier attempts under the same run ID; using the default `github-pages` name can therefore make deployment ambiguous. Rerun recovery must use the updated workflow revision (a new dispatch or fresh successful Main run), not rerun a historical workflow that still uses the default name. No artifact deletion or elevated Actions permission is needed.

## Validation artifact handoff

Within one workflow, the plan and prepared browser build are handed off by immutable upload artifact ID from the actual producer job, including successful producers retained during a failed-job rerun. Missing IDs fail closed before download. Human-facing evidence and timing artifact names include the run attempt; the summary only collects current-attempt metrics and labels this limitation. Retained jobs can legitimately have no current-attempt metrics, which remain diagnostic rather than a substitute for job results. The summary checks the plan head revision as well as metric revision. The browser archive is already gzipped, so its outer upload wrapper uses compression level zero. Cross-workflow documentation source promotion additionally verifies the latest successful Pages producer job and its upload outcome before selecting the exact SHA-and-attempt artifact. A partial rerun may retain a successful producer from an earlier attempt; the producer job's attempt, not the workflow's current attempt, determines the artifact. A proven skipped upload cannot promote a leftover artifact. Legacy first-attempt uploads remain readable; re-executed legacy uploads fail closed and require a fresh Main run. No artifact deletion or new permissions.

## Broad assurance

Scheduled Assurance and Release Readiness keep their separate triggers, cancellation policy, and read-only permissions. Both call `_broad-validation.yml`, which owns the exhaustive plan, repository check, packed consumer verification and discovered five-port cross-browser matrix. Mode is validated before execution; only release requires a clean tracked-generated-artifact diff and states the publication/human acceptance boundary. Existing timeout and requested artifact retention policies are retained. The plan records the validated head and names its artifact by attempt. Changes to the shared executor trigger scheduled assurance on main. These are separate assurance events, not duplicate permanent implementations.
