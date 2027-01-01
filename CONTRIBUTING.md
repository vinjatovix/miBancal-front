# Contributing to miBancal-front

This repository enforces strict engineering discipline focused on:

- Type safety (TypeScript strict mode)
- Fidelity to the API contract (OpenAPI)
- Accessibility and readable interface texts
- Test-driven validation of behavior
- A small, fast bundle and a hardened delivery (CSP and security headers)

---

## 1. How to Prepare a PR

Each PR must represent a **single cohesive change**.

### Before opening a PR

- `npm run check` passes (static checks, typecheck, lint and formatting)
- `npm run test:coverage` passes (contract and accessibility tests included)
- `npm run build` and `npm run check:bundle` pass when the change touches what the app loads at start

### PR requirements

- Clear title using Conventional Commits
- Description of intent (what + why)
- Small, reviewable scope
- Linked issue if applicable

---

## 2. Git Standards

### Commit format

We use Conventional Commits, checked by commitlint in the `commit-msg` hook and in CI:

```md
feat(beds): show the seedbed sowing controls in the side column
fix(locations): keep the location form actions visible while scrolling
refactor(beds): share the layout canvas pixel projection
chore(contract): sync location contract with back d5f6475d
```

- Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
- Subject in English, imperative mood, lower case
- Header, body and footer lines of 100 characters at most

### Commit rules

- Atomic commits (one concept per commit)
- No mixed concerns in a single commit
- No "fix" without explanation
- History must be readable and traceable

---

## 3. Branching Strategy

### Main branches

- `main`
  - Production-ready state, deployed to `prod`
  - Protected branch

- `develop`
  - Integration branch for ongoing work, deployed to `dev`
  - Must always remain stable

### Supporting branches

- `<NNN>-<short-name>` for features, numbered after their spec (e.g. `080-seedbed-sowing-layout`)
- `fix/*`
- `hotfix/*`

Releases have no branch: [release-please](https://github.com/googleapis/release-please) opens the release PR on `develop`, and the released `develop` is merged into `main`.

### Branching Rules

- Branch naming is free-form after the number or prefix
- No external tracking system required in branch names
- Branches must be short-lived
- No direct commits to `main` or `develop`

---

## 4. Coding Standards

### TypeScript rules

- Strict mode enabled, no unused locals or parameters
- Avoid `any`: if something cannot be typed properly, it must be redesigned
- No comments in code (`local/no-comments`): names and small functions carry the intent
- No re-export barrels (`local/no-reexport`)
- Cognitive complexity of 15 at most per function (`sonarjs`)

### Architecture rules

- Components render; data access lives in `src/services/` and in hooks over TanStack Query
- Every query key comes from the resource's key factory
- Every interface text goes through `t()` with a typed key (`local/no-hardcoded-ui-text`), written after [`docs/guia-redaccion.md`](docs/guia-redaccion.md)
- Colours, fonts and spacing come from the tokens in `src/styles/tokens.css`; no colour literals and no emoji
- Heavy dependencies (PDF, QR, maps) and long texts are loaded on demand, to keep the eager bundle under its budget
- No circular dependencies

---

## 5. Testing Strategy

### Test layers

- Unit tests → utilities, hooks and services (exact request URLs)
- Component and page tests → behaviour as the user sees it (Testing Library, `user-event`)
- Contract tests → requests and fixtures against `contracts/openapi.yaml`
- Accessibility tests → `axe` on the key screens

### Test Rules

- Tests must be deterministic: no real network
- Query elements by role and accessible name, as a user or a screen reader would
- Fixtures must be valid against the contract
- No focused tests (`.only`) in the repository

---

## 6. OpenAPI Contract Enforcement

The front is contract-driven.

### OpenApi Rules

- `contracts/openapi.yaml` is a copy of the API's document, which is the source of truth: when they disagree, the front is wrong
- The copy is never edited by hand: a new delivery replaces it and adds a row to [`contracts/README.md`](contracts/README.md)
- A request the contract rejects is a bug, even if the API accepts it today
- Validation is enforced in the test pipeline

---

## 7. Build & Delivery

### Build system

- `tsc -b` must pass before Vite builds the bundle
- The eager JavaScript and CSS have a gzip budget (`npm run check:bundle`)
- Environment variables are embedded at build time: changing one needs a new build

### Delivery rules

- Caddy serves `dist/` with the versioned `Caddyfile`, which must stay self-contained
- The CSP hash of the inline theme script and the route matchers are checked against their sources (`npm run check:csp-hash`, `npm run check:caddy-routes`); regenerate the matchers with `npm run caddy:routes`
- Production behaviour (enforced CSP, indexing, no password) depends only on `SITE_ENV=production`

---

## 8. Review & Merge Policy

### Merge requirements

- All CI checks passing (CI, delivery, SonarCloud quality gate, commitlint)
- All tests passing
- No type errors
- OpenAPI contract validated
- At least one approval from required reviewers

### Merge Rules

- Merge is performed by **maintainers / codeowners or assigned reviewers**
- Author does NOT merge their own PR
- Review resolution required before merge
- No merge without CI green

---

## Design principles (important)

- Explicit over implicit
- Predictable over clever
- Contract fidelity over convenience
- Accessible by default
- Tests as design feedback loop
