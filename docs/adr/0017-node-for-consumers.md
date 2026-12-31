# ADR-0017: Ask consumers for Node 20, develop on Node 24

- Status: Accepted
- Date: 2026-12-31

## Context

ADR-0003 set `engines.node` to `>=24` when the repository was an app. It is now a
published library (ADR-0011), and `engines` is what consumers are told. Nothing in `dist/`
uses a Node API: it is browser code, CSS, and a theme script and tokens that are plain
ES modules. Tailwind CSS v4's build, which some consumers run, needs Node 20.

## Decision

- `engines.node` is `>=20`, the consumer's requirement.
- The repository's own tooling stays on Node 24: `.nvmrc` (which CI reads) and
  `devEngines.runtime`, which warns and does not block.

## Consequences

- Apps on Node 20 or 22 install without an engine warning.
- CI does not test on Node 20 or 22. Anything added to `dist/` that runs in Node must be
  checked against Node 20.
