# Historical storage — Phase 04 candidate

Refs #1946. This is a storage-neutral identity foundation, not an operational history service or acceptance record.

- Existing source, distribution, bundle and change report validators remain authoritative. Whole artifact reports retain their cross-package and scenario evidence; a bundle report also contains its distribution witnesses.
- Storage schema v1 wraps canonical report content. The known top-level measurement clocks are normalized to a fixed sentinel solely for content addressing; originals are stored in an immutable attempt record. Restore reconstructs the exact canonical report and revalidates both identities. Evidence and artifact/dependency identities are not stripped.
- Measurement identity remains the existing per-envelope identity. The aggregate semantic ID groups the report selection and its measurement identities. A different content hash under the same aggregate semantic ID is not a replacement. Overlapping report selections still need per-measurement conflict checks in the future index.
- A capture UUID is stable for retries and distinct for independent invocations. Content and attempt records have separate hash-derived paths. No timestamps, repository names, or user-controlled path fragments determine file paths.
- Only synthetic tests are permitted in public CI. This module does not perform writes, enable actual report export in CI, approve a destination, or claim a retention, concurrency, migration or reproducibility result. All such work and operational acceptance remain outstanding.
- Preferred production storage: owner-approved restricted Git repository with immutable JSON, atomic snapshot/index commits, bounded non-force retries and independently verified read access. No metrics, credentials or external provisioning in this candidate.

## Owner-approved destination (12 December 2026)

Dedicated private `vyrnforge/vyrnforge-insights-data`; manual private-repository workflow only; no incremental paid usage without additional approval. No real reports until privacy, owner access, credential scope and cost controls are verified. The connector cannot create/administer this repository; a 404 is not proof of absence.

The private transport candidate reuses the disposable local Git transaction engine and targets only the fixed approved repository/history ref. It checks exact private repository identity, manual dispatch, protected default ref, workflow path, owner administration and cost/visibility attestations before remote operations, then uses a normal non-force push and verifies the persisted attempt. No credentials in Git arguments or report output. The owner must enforce visibility restrictions and no paid usage before dispatch; environment attestations do not implement billing or authorization themselves.

The private workflow is not installed or enabled. No real analytics transferred. Private execution is still blocked by provisioning and access verification. Tests exercise admission with synthetic metadata only; remote transport requires independent private operational verification. No retention or deletion policy is activated.

## Frozen consumer resolution candidate

The existing packed-artifact verifier has an explicit opt-in consumer lock capture/replay path. It stages identical local tarball names inside the isolated consumer, admits only npm v3 lock records with integrity-pinned registry downloads and the exact local packages, and uses npm ci. The resulting portable lock and digest are bound to report provenance; existing default release verification is unchanged. Independent replay is not demonstrated by repeated measurements of one installation. The rebuild evidence comparator reports observed archive/payload/dependency/bundle equality separately and never asserts independence merely from two reports. A trusted private workflow must execute separate clean source checkouts and retain the capture/replay reports before acceptance.

## Provisioning runbook (not executed)

1. Owner creates the approved repository in the organization with **Private** visibility and initializes main with a README. Do not fork or mirror into a public repository. Restrict visibility changes, protected main, history ref deletion and force pushes; verify that the organization's existing plan supports the necessary controls without extra paid usage. If unavailable, stop and resolve with the owner.
2. Owner verifies organization Actions billing and establishes a hard no-paid-usage policy before enabling or dispatching any private workflow. An environment flag cannot enforce billing; if the platform cannot guarantee this, leave Actions disabled and the phase blocked.
3. Add repository access to the existing GitHub integration only as required, and verify owner administration and private visibility. Use a dedicated, short-lived repository-scoped writer credential with Contents write and the metadata permission needed for admission checks; no organization-wide token and no credentials in chat or source. Validate the owner permission lookup with that credential before use.
4. Review the private workflow and pinned source revision, then configure the protected workflow main ref and owner-only approval/dispatch policy. No schedule, push or pull_request triggers. Do not expose writer credentials to build or package-manager steps. Use disposable private execution, silent collectors, owner-only report staging and no public artifact uploads.
5. Only after the independent access and billing gates pass, capture actual reports, run distinct clean builds and frozen replay, write validated snapshots and verify retrieval through the owner's authenticated private access. Do not close #1946 based on synthetic evidence.
