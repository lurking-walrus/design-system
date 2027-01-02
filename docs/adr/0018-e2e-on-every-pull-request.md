# ADR-0018: Run the whole Playwright suite on every pull request

- Status: Accepted
- Date: 2027-01-01
- Supersedes: [ADR-0008](./0008-e2e-local-only.md)

## Context

ADR-0008 kept Playwright out of CI because the suite was minimal and browser
setup is slow. ADR-0014 then added a job that sets up the browser anyway, for
the accessibility scan alone. The suite has since grown to 72 tests (focus,
keyboard, toasts, dialogs, theme, token colours) that no workflow ran, and a
merge to `main` can publish to every app (ADR-0012). The whole suite takes
about a minute.

## Decision

The job that ran only the accessibility scan runs all of `e2e/`, on pull
requests and on `main` (`.github/workflows/e2e.yml`).

## Consequences

- A broken behaviour shows on the pull request, not in an app.
- No extra job: the same one runs about a minute longer.
- A flaky test now holds up a pull request. Fix it or delete it; don't skip it.
