# Dependabot alert triage

- Date: 2026-12-18
- Repository: `lordmarve001-collab/MarketWaka`
- Snapshot of open alerts at triage time: 8 (2 high, 5 moderate, 1 low)

All open alerts are in **development and test tooling** (Prisma CLI, Jest/Babel, ESLint
toolchain). None is reachable from the shipped runtime: the API and worker images are
pruned with `pnpm deploy --prod` and the web image only contains the Next.js standalone
output, so dev dependencies are absent from every deployed artifact.

Outcome values: **fixed** (patched in this repo), **not reachable** (present but cannot
be reached in a shipped path), **accepted** (kept knowingly, with a reason).

| #   | GHSA                | Package      | Severity | Dependency chain                                                                          | Outcome  | Reason                                                                                                                                                                          |
| --- | ------------------- | ------------ | -------- | ----------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | GHSA-ggr8-5vv4-36mx | deepmerge-ts | High     | `@prisma/config` <- `prisma` (dev). Stack exhaustion when merging recursive object graphs | Accepted | Dev-only Prisma CLI; no untrusted merge input. Patched only in 8.0.0 (major) and `@prisma/config` pins 7.x; Prisma 7 upgrade is a deliberate task (ADR 0009)                    |
| 3   | GHSA-7589-6fvf-x4pw | effect       | High     | `@prisma/config` <- `prisma` (dev). ReDoS in `Schema.TemplateLiteral`                     | Accepted | Dev-only Prisma CLI; no user-controlled template literals. `@prisma/config` pins effect 3.21.0 and `pnpm update effect` finds nothing newer in range; fixed when Prisma updates |
| 2   | GHSA-g3hv-75wg-m249 | minimatch    | Moderate | `glob@10` / `@swc/cli` (dev, test tooling)                                                | Accepted | Dev/test tooling only; DoS via crafted glob input does not exist in our usage (fixed patterns). Patched line is 11.x, a breaking major for `glob@10`                            |
| 4   | GHSA-3g3m-2fjr-6pw4 | glob         | Moderate | `test-exclude` <- `babel-plugin-istanbul` <- Jest (dev)                                   | Accepted | Dev/test tooling only; patched only at 13.0.7 while Jest pins `glob@10`                                                                                                         |
| 5   | GHSA-qxr8-q827-836c | glob         | Moderate | Jest/Babel tooling (dev)                                                                  | Accepted | Same as #4                                                                                                                                                                      |
| 6   | GHSA-c859-jr93-m5j4 | minimatch    | Moderate | `glob@10` / `@swc/cli` (dev)                                                              | Accepted | Same as #2                                                                                                                                                                      |
| 7   | GHSA-c6wh-w8c3-cv3g | glob         | Moderate | Jest/Babel tooling (dev)                                                                  | Accepted | Same as #4                                                                                                                                                                      |
| 8   | GHSA-3924-r96c-gp9w | minimatch    | Low      | `glob@10` / `@swc/cli` (dev)                                                              | Accepted | Same as #2 (low severity)                                                                                                                                                       |

## Follow-up

- These clear themselves when Jest, `@swc/cli` and Prisma ship updates; Dependabot keeps
  watching the minor/patch stream.
- Re-triage whenever an alert appears outside dev tooling, or when the Prisma 7 /
  TypeScript 7 upgrade tasks land (ADR 0009).
