# Architecture Decision Records

An ADR captures a single architectural decision: its context, the choice made,
and the consequences. They give future maintainers (human or AI) the _why_, so
decisions aren't silently undone.

## Format

Each record uses a short [MADR](https://adr.github.io/madr/)-style template:

```
# ADR-NNNN: Title

- Status: Proposed | Accepted | Superseded by ADR-XXXX
- Date: YYYY-MM-DD

## Context
## Decision
## Consequences
```

## Process

1. Copy the format above into `NNNN-short-title.md` (next number).
2. Open it as `Proposed` in a PR; mark `Accepted` when merged.
3. Never edit an `Accepted` ADR's decision — supersede it with a new ADR.

## Index

| ADR | Title | Status |
|-----|-------|--------|
| [0001](./0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](./0002-package-manager-pnpm-pinned.md) | Pin the package manager (pnpm 10.x via `packageManager`) | Superseded by ADR-0016 |
| [0003](./0003-node-version-pinning.md) | Pin Node.js 24 LTS via `.nvmrc` and `engines` | Superseded by ADR-0017 |
| [0004](./0004-biome-for-lint-and-format.md) | Use Biome for linting and formatting | Accepted |
| 0005 | Use Drizzle ORM with Neon serverless Postgres | Superseded by ADR-0011 |
| 0006 | Validate environment variables at the boundary | Superseded by ADR-0011 |
| 0007 | Use next-safe-action for Server Actions | Superseded by ADR-0011 |
| [0008](./0008-e2e-local-only.md) | Run Playwright E2E locally, not in CI | Superseded by ADR-0018 |
| [0009](./0009-security-headers.md) | Set baseline HTTP security headers | Accepted |
| 0010 | Unit test with Vitest in a Node environment | Superseded by ADR-0013 |
| [0011](./0011-design-system-package.md) | Repurpose the repo as a distributable design-system package | Accepted |
| [0012](./0012-publish-on-merge-to-main.md) | Publish to npm on merge to `main`, with the version bumped in the PR | Accepted |
| [0013](./0013-component-testing-with-jsdom.md) | Test components with jsdom + Testing Library | Accepted |
| [0014](./0014-accessibility-verified-in-ci.md) | Verify accessibility in CI instead of assuming it | Accepted |
| [0015](./0015-typescript-7-and-tsdown.md) | TypeScript 7, and tsdown instead of tsup for the package build | Accepted |
| [0016](./0016-pnpm-12.md) | Pin pnpm 12 via `packageManager` | Accepted |
| [0017](./0017-node-for-consumers.md) | Ask consumers for Node 20, develop on Node 24 | Accepted |
| [0018](./0018-e2e-on-every-pull-request.md) | Run the whole Playwright suite on every pull request | Accepted |
