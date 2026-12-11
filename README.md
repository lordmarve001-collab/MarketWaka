# MarketWaka

WhatsApp-native AI bookkeeping and inventory platform for Nigerian informal traders.

## Increment 0 — Task 0.1: monorepo scaffold

This repository currently contains only the monorepo foundation: pnpm workspaces,
Turborepo pipelines, shared TypeScript/ESLint/Prettier configuration, and Git hooks.
No application features exist yet.

### Prerequisites

- Node.js 26.15.0 (see `.nvmrc`; `engines` allows the Node 26 LTS line)
- pnpm 12.29.0 (see `packageManager` in `package.json`)

### Commands

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

### Toolchain notes

- TypeScript is pinned to 6.0.3 because `typescript-eslint` 8.75.0 declares a peer
  range of `typescript >=4.8.4 <6.1.0`; the latest TypeScript 7.x line is outside
  that range.
- `eslint-plugin-import-x` is used to implement the required import-ordering rule,
  which neither ESLint core nor `typescript-eslint` provides.
