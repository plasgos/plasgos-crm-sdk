# Releasing

Step-by-step runbook in Indonesian (one-time registry setup, per-release commands, troubleshooting):
**[DEPLOY.md](DEPLOY.md)**.

Each package versions and publishes independently. Keep the three at the same
`MAJOR.MINOR` when they track the same API contract; patch releases can diverge.

Bump the version wherever it appears:

| Package | Files to bump |
|---|---|
| Node | `packages/node/package.json` (`version`), `package-lock.json` (root `version` and `packages[""]`) and the `SDK_VERSION` const in `src/version.ts` |
| PHP | `packages/php/src/Http/Transport.php` (`VERSION`) and the User-Agent assertion in `tests/ClientTest.php` — Packagist reads the git tag, not `composer.json` |
| Python | `packages/python/pyproject.toml` (`version`), `__version__` in `src/plasgos_crm/_version.py` and the User-Agent assertion in `tests/test_v3_client.py` |

## How a release happens

Releases are automatic on push to `main`; nobody pushes tags. Each package has a workflow
(`release-node.yml`, `release-php.yml`, `release-python.yml`) whose first job runs the release gate,
[`scripts/release-gate.mjs`](../scripts/release-gate.mjs) (tests: `node --test scripts/release-gate.test.mjs`):

1. The package CHANGELOG must have a dated entry `## [X.Y.Z] - YYYY-MM-DD` for the version in the code.
   Undated or `[Unreleased]` → no release, green run. **Dating the entry is the release button.**
2. Every version file of that package must agree (table above). Dated but disagreeing → red run.
3. `X.Y.Z` must not be on the registry yet (npm registry, PyPI JSON API, or tag `vX.Y.Z` on the PHP
   mirror). Already there → no release, green run. Registry unreachable → red run (never guesses).

When the gate passes, the workflow tests, builds, checks the built version against the gate, publishes,
and then pushes the marker tag (`node-vX.Y.Z`, `php-vX.Y.Z`, `python-vX.Y.Z`) to the released commit.
`workflow_dispatch` re-runs the same gate on `main` by hand. Dry-run the gate locally with
`node scripts/release-gate.mjs <node|python|php>` (`PHP_MIRROR_REPO=plasgos/crm-sdk-php` for PHP).

Do not rename the workflow files: npm and PyPI trusted publishers are bound to them.

## Node → npm

Full walkthrough (account setup, name check, dry-run, CI, trusted publishing,
troubleshooting): **[PUBLISHING_NPM.md](PUBLISHING_NPM.md)**.

Package name is **unscoped** (`plasgos-crm-sdk`) so consumers run
`npm install plasgos-crm-sdk`.

```bash
cd packages/node
npm ci && npm test && npm run build
npm publish --dry-run              # inspect the tarball first
npm version 1.2.0 --no-git-tag-version
# bump src/version.ts, date CHANGELOG "## [1.2.0] - YYYY-MM-DD", open a PR to main, merge = release
```

CI: [`.github/workflows/release-node.yml`](../.github/workflows/release-node.yml)
gate → typecheck + test + build + ESM/CJS smoke + types in sync with `openapi-v3.json` → built
`SDK_VERSION` equals the gate version → `npm publish --access public` through npm Trusted Publishing (no
token; provenance is attached automatically; the trusted publisher must allow the `npm publish` action) →
tag `node-v1.2.0`.

## PHP → Packagist

Packagist needs `composer.json` at the repository root, so the monorepo is not registered directly.
CI ([`.github/workflows/release-php.yml`](../.github/workflows/release-php.yml)) runs on push to `main`
after the gate:

1. **verify** (PHP 8.1 and 8.4): `composer validate --strict`, tests, PHPStan (`composer analyse`),
   types in sync with `openapi-v3.json`, and the gate version equals `Transport::VERSION`.
2. **mirror**: `git subtree split --prefix=packages/php` (full history) is pushed to the read-only
   mirror's `main` and tagged `v1.2.0` there; Packagist publishes `1.2.0` from that tag.
   `.gitattributes` keeps tests and dev files out of the dist archive.
3. **tag**: `php-v1.2.0` on this repo.

One-time setup:

| What | Where |
|---|---|
| Empty mirror repository, e.g. `plasgos/crm-sdk-php` | GitHub |
| Deploy key with **write** access on the mirror; private half in secret `PHP_MIRROR_DEPLOY_KEY` | mirror → Settings → Deploy keys; this repo → Secrets |
| Variable `PHP_MIRROR_REPO` = `plasgos/crm-sdk-php` (also read by the gate) | this repo → Variables |
| Register the mirror as `plasgos/crm-sdk` and enable the GitHub hook | https://packagist.org |
| Optional: `PACKAGIST_USERNAME` + `PACKAGIST_TOKEN` to trigger the update immediately | this repo → Secrets |

Release: bump `Transport::VERSION` + the User-Agent assertion, date the CHANGELOG entry, merge to `main`.

Never commit to the mirror by hand: every release rewrites its `main` from the split.

## Python → PyPI

CI ([`.github/workflows/release-python.yml`](../.github/workflows/release-python.yml)) runs on push to
`main` after the gate:

1. **build**: tests, ruff, mypy, types in sync, `python -m build`, `twine check --strict`, and a smoke
   install of the wheel in a fresh venv whose `__version__` must equal the gate version.
2. **publish** (environment `pypi`): uploads the built files with Trusted Publishing (OIDC), so no
   PyPI token is stored in GitHub.
3. **tag**: `python-v1.2.0`.

One-time setup: on PyPI, add a trusted publisher for `plasgos-crm-sdk` (owner `plasgos`, repository
`plasgos-crm-sdk`, workflow `release-python.yml`, environment `pypi`); in GitHub, create the
environment `pypi` with a deployment rule for **branch `main`** (an old `python-v*` tag rule blocks
releases now) and optionally required reviewers. For the very first release, use a
"pending publisher" on PyPI.

Release: bump `pyproject.toml`, `_version.py` and the User-Agent assertion, date the CHANGELOG entry, merge to `main`.

Local dry run: `cd packages/python && python -m build && twine check --strict dist/*`.

## Pre-release checklist

- [ ] `openapi/openapi-v3.json` (copied from api-crm) and `docs/SDK_SPEC.md` reflect the change; `node scripts/generate-types.mjs` run.
- [ ] All three test suites green in CI.
- [ ] `docs/vectors.json` / `docs/vectors-v3.json` unchanged (or intentionally rotated + all suites updated).
- [ ] READMEs updated for any new method.
- [ ] The api-crm endpoints behind new methods are live in production.
- [ ] CHANGELOG entry per package, dated only when this should ship.
