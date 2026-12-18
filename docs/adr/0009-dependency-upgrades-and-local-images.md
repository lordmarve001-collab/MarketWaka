# 0009. Dependency upgrades and local-only images

- Status: Accepted
- Date: 2026-12-18

## Context

Dependabot opens major-version updates for every ecosystem. Two of them are known to be
incompatible with the current toolchain: **Prisma 7** (removes the schema `url`, changes
the generator and requires a driver adapter, while section 2's data contract is the
Prisma 6 form) and **TypeScript 7** (`typescript-eslint` 8.x only supports
`typescript >=4.8.4 <6.1.0`). Accepting either automatically breaks the build.

Separately, the official MinIO images were removed from Docker Hub in 2026, so local
infrastructure uses a maintained downstream build. That image is a convenience for local
development and must never be treated as a production supply-chain choice.

## Decision

- Dependabot **ignores major-version bumps for `prisma`, `@prisma/client` and
  `typescript`**. Upgrading them is a **deliberate task**: re-read the upstream breaking
  changes, update the code and the ADRs, and land it as its own reviewed change.
- The MinIO image in `infra/compose` is **pinned by digest** and is **for local
  development only**. Production object storage will be a managed S3-compatible
  service chosen in a later increment.

## Consequences

- The automated update stream stays green; major upgrades happen on our schedule.
- We carry the maintenance cost of being a major behind until the upgrade tasks run.
- Digest pinning makes local environments reproducible; updating the image is an
  explicit change (tag updates then arrive as deliberate diffs).
- Nothing from `infra/compose` is deployed to production, so the downstream MinIO build
  does not enter the production supply chain.
