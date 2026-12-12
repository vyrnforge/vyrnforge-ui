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
