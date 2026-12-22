# Publishing `plasgos-crm-sdk` to npm

Goal: consumers run `npm install plasgos-crm-sdk` (unscoped, saved to
`dependencies` automatically — `--save` is the default since npm 5).

The package lives in [`../packages/node`](../packages/node). All commands below
run **from that directory**.

---

## 0. One-time setup

### a. npm account + org

1. Create an account at <https://www.npmjs.com/signup> (or use an existing one).
2. Enable **2FA** (Account → Two-Factor Authentication → "Authorization and writes").
3. The package name `plasgos-crm-sdk` is **unscoped**, so you don't strictly need
   an org. If you want the `plasgos` org to own it (recommended for a team):
   - <https://www.npmjs.com/org/create> → create org `plasgos` (free for public packages).
   - After first publish, transfer/add the package to the org and add teammates.

### b. Check the name is free

```bash
npm view plasgos-crm-sdk        # should print 404 "not found" -> name is available
```

If it's taken, either pick another unscoped name or go scoped
(`@plasgos/crm-sdk`, install becomes `npm install @plasgos/crm-sdk`). To switch,
change `name` in `package.json` and the `import` paths in the README.

### c. Log in locally

```bash
npm login                       # opens browser; ties this shell to your npm user
npm whoami                      # confirm
```

---

## 1. Pre-flight (every release)

```bash
cd packages/node
npm ci                          # clean install from package-lock.json
npm run typecheck
npm test                        # 22 tests
npm run build                   # produces dist/ (ESM + CJS + d.ts)
npm publish --dry-run           # inspect the tarball WITHOUT publishing
```

`--dry-run` should list only:

```
LICENSE
README.md
dist/**            (index.{js,cjs,d.ts,d.cts} + webhooks/* + maps + chunk)
package.json
```

No `src/`, no `test/`, no configs — that's enforced by the `files` field in
`package.json`. `prepublishOnly` also re-runs `build` automatically on a real
publish, so `dist/` is always fresh.

`package.json` already sets:

```jsonc
"publishConfig": { "access": "public", "registry": "https://registry.npmjs.org" }
```

so a first-time publish won't fail with the "private by default" error.

---

## 2. Publish

### Manual

```bash
cd packages/node
npm version patch               # 1.0.0 -> 1.0.1, also creates a git commit + tag "v1.0.1"
                                # (use `minor` / `major` as appropriate)
npm publish                     # prompts for your 2FA OTP
```

Then verify:

```bash
npm view plasgos-crm-sdk        # shows the published version
npm install plasgos-crm-sdk     # in a scratch dir, confirm it resolves + types load
```

> Manual publishing is for emergencies only. Normal releases go through the
> workflow below; use `npm version --no-git-tag-version` so npm does not create
> a `vX.Y.Z` tag (the workflow creates `node-vX.Y.Z` itself).

### Automated (recommended) — GitHub Actions

Workflow: [`.github/workflows/release-node.yml`](../.github/workflows/release-node.yml).
It runs on every push to `main` that touches `packages/node`. Its release gate
(`scripts/release-gate.mjs`) publishes only when `CHANGELOG.md` has a dated
entry `## [X.Y.Z] - YYYY-MM-DD` for the version in `package.json`, all version
files agree, and `X.Y.Z` is not on npm yet. Then it runs typecheck + tests +
build, `npm publish --access public` with npm Trusted Publishing (OIDC), and
pushes the tag `node-vX.Y.Z`. No token is stored: npm revoked all classic tokens
(including "Automation") on 2025-12-09, and write-enabled granular tokens expire
after at most 90 days.

Set it up once:

1. npmjs.com → package `plasgos-crm-sdk` → **Settings** → **Trusted Publisher**
   → GitHub Actions: organization `plasgos`, repository `plasgos-crm-sdk`,
   workflow filename `release-node.yml`, environment empty, allowed action
   **`npm publish`** ticked (publishers created after 2026-09-03 default to
   stage-only and fail with `E403 OIDC permission denied`). A new trusted
   publisher must complete its first publish within 2 days or it expires.
2. Trusted publishing needs Node ≥ 22.14 and npm CLI ≥ 11.5.1; the workflow
   runs Node 24 and upgrades npm before publishing.
3. Release:
   ```bash
   cd packages/node
   npm version 1.0.1 --no-git-tag-version
   # set SDK_VERSION in src/version.ts, date "## [1.0.1] - YYYY-MM-DD" in CHANGELOG.md
   git commit -am "chore(release): node 1.0.1"
   # open a PR to main and merge it — the merge is the release
   ```
   The workflow publishes and attaches a provenance statement (the
   "Built and signed on GitHub Actions" badge on the npm page).

After the first trusted publish succeeds, the package settings can switch
**Publishing access** to "Require two-factor authentication and disallow tokens".

---

## 3. What consumers get

```bash
npm install plasgos-crm-sdk
```

```ts
import { PlasgosCrmClient } from "plasgos-crm-sdk";
import { verifyWebhook } from "plasgos-crm-sdk/webhooks";
```

- ESM (`import`) and CJS (`require`) both resolved via the `exports` map.
- Types ship in the package (`dist/*.d.ts`) — no `@types/...` needed.
- Zero runtime dependencies.
- Works on Node 18+ (`engines` field warns on older).

---

## 4. Common failures

| Symptom | Fix |
|---|---|
| `402 Payment Required` on publish | first publish of an unscoped package while logged into an org context — pass `--access public` (already in `publishConfig`) |
| `403 Forbidden` / name taken | `npm view plasgos-crm-sdk` — choose another name or go scoped |
| `E402` / `EOTP` | 2FA OTP required — run `npm publish --otp=123456` locally; CI uses Trusted Publishing |
| tarball missing `dist/` | run `npm run build` first; on real publish `prepublishOnly` handles it |
| `dist/` contains stale files | `rm -rf dist && npm run build` (tsup `clean: true` normally handles it) |
| CI publish: `ENEEDAUTH` / `404` | trusted publisher missing or expired on npmjs.com (organization, repository, workflow filename must match exactly), npm CLI older than 11.5.1, or `registry-url` not set on `setup-node` |
| version already published | npm forbids republishing a version — bump with `npm version` |

## 5. Deprecate / unpublish

```bash
npm deprecate plasgos-crm-sdk@1.0.0 "use >=1.0.1"
# unpublish only within 72h and if nothing depends on it:
npm unpublish plasgos-crm-sdk@1.0.0
```
