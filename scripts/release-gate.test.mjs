// node --test scripts/release-gate.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { changelogDate, decide, projectVersion, readVersions, registryCheck } from "./release-gate.mjs";

const CHANGELOG = `# Changelog

## [Unreleased]

### Added
- something

## [2.2.0] - 2026-12-30

## [2.1.0] - 2026-10-27
`;

const never = async () => {
  throw new Error("registry must not be consulted");
};

test("changelogDate: dated entry", () => {
  assert.equal(changelogDate(CHANGELOG, "2.2.0"), "2026-12-30");
  assert.equal(changelogDate(CHANGELOG, "2.1.0"), "2026-10-27");
});

test("changelogDate: missing, undated or invalid entry is null", () => {
  assert.equal(changelogDate(CHANGELOG, "2.3.0"), null);
  assert.equal(changelogDate("## [2.3.0] - Unreleased\n", "2.3.0"), null);
  assert.equal(changelogDate("## [2.3.0] - 2026-XX-XX\n", "2.3.0"), null);
  assert.equal(changelogDate("## [2.3.0] - 2026-02-30\n", "2.3.0"), null);
  assert.equal(changelogDate("## [Unreleased]\n", "2.3.0"), null);
});

test("changelogDate: dots are literal (2.2.0 does not match 2x2y0)", () => {
  assert.equal(changelogDate("## [2x2y0] - 2026-12-30\n", "2.2.0"), null);
});

test("projectVersion reads [project] only", () => {
  const toml = `[build-system]\nversion = "9.9.9"\n\n[project]\nname = "x"\nversion = "2.2.0"\n\n[tool.x]\nversion = "1.0.0"\n`;
  assert.equal(projectVersion(toml), "2.2.0");
  assert.equal(projectVersion(`[tool]\nversion = "1"\n`), null);
});

test("decide: undated version is not a release and never hits the registry", async () => {
  const r = await decide({ versions: [["a", "2.3.0"], ["b", "2.3.0"]], changelog: CHANGELOG, published: never });
  assert.equal(r.release, false);
  assert.equal(r.error, undefined);
});

test("decide: undated version with mismatched files is still only a skip", async () => {
  const r = await decide({ versions: [["a", "2.3.0"], ["b", "2.2.0"]], changelog: CHANGELOG, published: never });
  assert.equal(r.release, false);
  assert.equal(r.error, undefined);
});

test("decide: dated but mismatched files fails the run", async () => {
  const r = await decide({ versions: [["a", "2.2.0"], ["b", "2.1.0"]], changelog: CHANGELOG, published: never });
  assert.equal(r.release, false);
  assert.equal(r.error, true);
  assert.match(r.reason, /b=2\.1\.0/);
});

test("decide: dated, consistent, not published → release", async () => {
  const r = await decide({ versions: [["a", "2.2.0"], ["b", "2.2.0"]], changelog: CHANGELOG, published: async () => false });
  assert.deepEqual([r.release, r.version, r.error], [true, "2.2.0", undefined]);
});

test("decide: already published → skip without error", async () => {
  const r = await decide({ versions: [["a", "2.1.0"]], changelog: CHANGELOG, published: async () => true });
  assert.equal(r.release, false);
  assert.equal(r.error, undefined);
});

test("decide: registry failure propagates (never assumes unpublished)", async () => {
  await assert.rejects(
    decide({ versions: [["a", "2.2.0"]], changelog: CHANGELOG, published: async () => { throw new Error("HTTP 503"); } }),
    /503/,
  );
});

test("decide: missing version is an error", async () => {
  const r = await decide({ versions: [["a", null]], changelog: CHANGELOG, published: never });
  assert.equal(r.error, true);
});

test("registryCheck node/python map 200/404 and throw on other statuses", async () => {
  const fake = (status) => async () => ({ status });
  assert.equal(await registryCheck("node", { fetchImpl: fake(200) })("2.2.0"), true);
  assert.equal(await registryCheck("python", { fetchImpl: fake(404) })("2.2.0"), false);
  await assert.rejects(registryCheck("node", { fetchImpl: fake(500) })("2.2.0"), /HTTP 500/);
});

test("registryCheck node/python hit the right URLs", async () => {
  const seen = [];
  const fetchImpl = async (url) => (seen.push(url), { status: 404 });
  await registryCheck("node", { fetchImpl })("2.2.0");
  await registryCheck("python", { fetchImpl })("2.2.0");
  assert.deepEqual(seen, [
    "https://registry.npmjs.org/plasgos-crm-sdk/2.2.0",
    "https://pypi.org/pypi/plasgos-crm-sdk/2.2.0/json",
  ]);
});

test("registryCheck php uses the mirror tag vX.Y.Z", () => {
  const calls = [];
  const lsRemote = (remote, ref) => (calls.push([remote, ref]), "abc\trefs/tags/v2.2.0\n");
  const check = registryCheck("php", { lsRemote, env: { PHP_MIRROR_REPO: "plasgos/crm-sdk-php" } });
  assert.equal(check("2.2.0"), true);
  assert.deepEqual(calls, [["https://github.com/plasgos/crm-sdk-php.git", "refs/tags/v2.2.0"]]);
  assert.equal(registryCheck("php", { lsRemote: () => "", env: { PHP_MIRROR_REPO: "x/y" } })("2.2.0"), false);
});

test("registryCheck php without PHP_MIRROR_REPO throws", () => {
  assert.throws(() => registryCheck("php", { env: {} })("2.2.0"), /PHP_MIRROR_REPO/);
});

test("readVersions: node reads package.json, lockfile and SDK_VERSION", () => {
  const files = {
    "packages/node/package.json": JSON.stringify({ version: "2.2.0" }),
    "packages/node/package-lock.json": JSON.stringify({ version: "2.2.0", packages: { "": { version: "2.1.0" } } }),
    "packages/node/src/version.ts": 'export const SDK_VERSION = "2.2.0";\n',
  };
  const versions = readVersions("node", (p) => files[p]);
  assert.deepEqual(versions.map(([, v]) => v), ["2.2.0", "2.2.0", "2.1.0", "2.2.0"]);
});

test("readVersions: python and php", () => {
  const files = {
    "packages/python/pyproject.toml": '[project]\nname = "plasgos-crm-sdk"\nversion = "2.2.0"\n',
    "packages/python/src/plasgos_crm/_version.py": '__all__ = ["__version__"]\n\n__version__ = "2.2.0"\n',
    "packages/php/src/Http/Transport.php": "final class Transport\n{\n    public const VERSION = '2.2.0';\n}\n",
  };
  const read = (p) => files[p];
  assert.deepEqual(readVersions("python", read).map(([, v]) => v), ["2.2.0", "2.2.0"]);
  assert.deepEqual(readVersions("php", read).map(([, v]) => v), ["2.2.0"]);
});

test("readVersions: the real repository files are consistent today", () => {
  for (const pkg of ["node", "python", "php"]) {
    const values = readVersions(pkg).map(([, v]) => v);
    assert.ok(values[0], `${pkg}: version found`);
    assert.ok(values.every((v) => v === values[0]), `${pkg}: ${values.join(", ")}`);
  }
});

test("readVersions: unknown package throws", () => {
  assert.throws(() => readVersions("ruby"), /Unknown package/);
});
