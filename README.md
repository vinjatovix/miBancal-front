# miBancal-front [![Version](https://img.shields.io/static/v1?label=Version&message=v1.4.0&color=blue)](https://semver.org) <!-- x-release-please-version -->

Web app of [miBancal](https://www.mibancal.app), to plan and run a vegetable garden: sites and their bed layout, crops and sowing holes, a plant catalog with companion relations, a seed bank, reminders, and pest and disease risk alerts driven by each site's weather. It is a single-page app that talks to the [miBancal API](https://github.com/vinjatovix/miBancal-api).

## Quality report

[Sonarcloud](https://sonarcloud.io/project/overview?id=vinjatovix_agro-front)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=vinjatovix_agro-front&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=vinjatovix_agro-front)

[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=vinjatovix_agro-front&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=vinjatovix_agro-front)

[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=vinjatovix_agro-front&metric=coverage)](https://sonarcloud.io/summary/new_code?id=vinjatovix_agro-front)

## Architecture TL;DR

- React 19 + TypeScript, built with Vite
- React Router data router, with lazy-loaded routes
- TanStack Query for server state, with one query key factory per resource
- Installable PWA (`vite-plugin-pwa`, Workbox) with an offline page and an update prompt
- In-house i18n: typed keys over a Spanish dictionary, long texts in lazy-loaded modules
- Plain CSS per component on design tokens (`src/styles/tokens.css`), light and dark themes, no UI library
- Leaflet for maps; jsPDF and QR codes loaded on demand
- Contract tests: every request and fixture is checked against a copy of the API's OpenAPI document
- Served by Caddy on Railway, with a strict Content Security Policy and security headers
- Vitest + Testing Library testing pyramid (unit / component / page / contract / accessibility)

## Installation

### Prerequisites

- Node.js version = 24.x (>= 24.22.1)
- npm version >= 10.0.0

The Node.js version is pinned in `.tool-versions` for [asdf](https://asdf-vm.com/) and in `.nvmrc` for [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm) (`nvm use`). CI reads `.nvmrc`. `.npmrc` sets `engine-strict=true`, so `npm install` refuses an older Node.

- Clone the repository:

```bash
git clone https://github.com/vinjatovix/miBancal-front.git
cd miBancal-front
```

- Install dependencies:

```bash
npm install
```

### Usage

Copy `.env.example` to `.env` and fill in the variables:

| Variable                        | Purpose                                                                                       |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| `VITE_API_URL`                  | Origin of the miBancal API (`http://localhost:3000` for a local API)                          |
| `VITE_GOOGLE_CLIENT_ID`         | Google OAuth client id; must match the API's `GOOGLE_CLIENT_ID`                               |
| `VITE_GITHUB_CLIENT_ID`         | GitHub OAuth client id                                                                        |
| `VITE_SHOW_DEV_BANNER`          | `true` shows the banner that marks a non-production build                                     |
| `VITE_LEGAL_NOTICE_UNTIL`       | Last day (`YYYY-MM-DD`) that the notice about new legal texts is shown; without it, no notice |
| `VITE_FEATURE_LOCATION_SHARING` | `true` turns on sharing a location with other people; off otherwise                           |

Vite embeds these values when it builds, so changing one needs a new build. `npm run check:env` fails when `.env.example` misses a variable the code reads.

#### Run in dev mode

Start the API first (see its [README](https://github.com/vinjatovix/miBancal-api#usage)), then:

```bash
npm run dev
```

The dev server listens only on `localhost`. To open it from a phone on the same network, run
`npm run dev:lan` instead (`vite --host`); it exposes the dev server to everyone on that network,
so use it only on trusted networks.

#### Run the build

Build and serve the production bundle, to catch problems the dev server hides, such as the service worker or a lazy chunk that fails to load:

```bash
npm run build
npm run preview
```

---

### Testing Strategy

- Unit tests → pure utilities, hooks and services (exact request URLs)
- Component and page tests → rendered with Testing Library and driven with `user-event`
- Contract tests → requests and fixtures validated against `contracts/openapi.yaml`
- Accessibility tests → `axe` on the key screens

```bash
npm run test            # every test, once
npm run test:watch      # watch mode
npm run test:coverage   # every test, with a coverage report in coverage/
```

### Quality checks

```bash
npm run check        # static checks, typecheck, lint and formatting, without tests
npm run check:bundle # eager JS and CSS size against the budget (run after a build)
```

`npm run check` runs the static checks first. Each one is a script in `scripts/` with its own tests:

- dependency audit against `security/audit-allowlist.json`
- no colour literals outside the design tokens, no emoji, no bypass of the UI text rule
- WCAG contrast of the token pairs and readability of the interface texts
- `.env.example` in step with the code, no focused tests (`.only`)
- CSP hash of the inline theme script, `security.txt`, and the Caddy route block generated from the route catalog
- no circular dependencies (`skott`)

Git hooks (husky) run part of this for you:

- **pre-commit**: ESLint and Prettier on the staged files (lint-staged)
- **commit-msg**: [Conventional Commits](https://www.conventionalcommits.org) (commitlint)
- **pre-push**: `npm run check` and every test with coverage

## API contract

`contracts/openapi.yaml` is a copy of the API's OpenAPI document, which lives in the API repository and is the source of truth. It is not edited here: each new delivery replaces the file and adds a row to [`contracts/README.md`](contracts/README.md).

## Deployment

The app runs on [Railway](https://railway.com), in a `dev` and a `prod` environment. Railpack builds the bundle and serves `dist/` with Caddy, using the [`Caddyfile`](Caddyfile) at the root of the repository.

| Environment | Deployed from              |
| ----------- | -------------------------- |
| `dev`       | `develop`, on every merge  |
| `prod`      | `main`, after each release |

Caddy reads these variables when it starts:

- `SITE_ENV`: only the exact value `production` turns on the enforced CSP and lets search engines index the public pages; anything else gets a report-only CSP and `noindex`.
- `SITE_ORIGIN`: where the technical domain redirects to.
- `VITE_API_URL`: the API origin allowed in `connect-src`.
- `DEV_USER` and `DEV_PASSWORD_HASH`: the user and the bcrypt hash that protect every deployed environment except production. Set them only there: without them the build fails.

The `delivery.yml` workflow validates the `Caddyfile` and runs `npm run smoke:delivery` against a real Caddy container, with and without `SITE_ENV=production`, and with and without the password.

### Releases

Releases are cut by [release-please](https://github.com/googleapis/release-please) from `develop` (version, `CHANGELOG.md` and the badge above) and land on `main`.

## Documentation

- [`docs/context.md`](docs/context.md): current state of the system (modules, stack, CI, delivery)
- [`docs/design.md`](docs/design.md): design system
- [`docs/guia-redaccion.md`](docs/guia-redaccion.md): writing guide for interface texts
- [`docs/legal`](docs/legal): legal notice, privacy policy and terms of use
- [`docs/roadmap.md`](docs/roadmap.md): roadmap

## Contributing

Feel free to contribute to this project but keep in mind the guidelines in [CONTRIBUTING.md](CONTRIBUTING.md)

Open an issue or create a [pull request](https://github.com/vinjatovix/miBancal-front/pulls).

### Bugs and Issues

Please report [bugs and issues](https://github.com/vinjatovix/miBancal-front/issues/new) or [report a vulnerability](https://github.com/vinjatovix/miBancal-front/security/advisories/new) at GitHub [Issues](https://github.com/vinjatovix/miBancal-front/issues). The deployed app also publishes its security contact in [`/.well-known/security.txt`](public/.well-known/security.txt).

## License

This project is licensed under the MIT License.

See [LICENSE](LICENSE) for details.

### Third-party licenses

- **Twemoji Graphics**: © Twitter, Inc and other contributors. SVG graphics licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Changelog

[CHANGELOG.md](CHANGELOG.md), also published as [GitHub releases](https://github.com/vinjatovix/miBancal-front/releases).

## Repository

<https://github.com/vinjatovix/miBancal-front>

### Author

[Vinjatovix](https://github.com/vinjatovix)
