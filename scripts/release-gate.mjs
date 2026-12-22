#!/usr/bin/env node
// Release gate: decides whether a push to main publishes one SDK package.
//
//   node scripts/release-gate.mjs <node|python|php>
//
// A package is released when all three hold:
//   1. its CHANGELOG has a dated entry for the version in the code: "## [X.Y.Z] - YYYY-MM-DD";
//   2. every file that carries the version agrees on it;
//   3. that version is not on the registry yet (npm, PyPI, or the PHP mirror tag vX.Y.Z).
//
// No dated entry → nothing happens (a version bump can sit on main as "Unreleased").
// Dated entry but files disagree → exit 1, so the mistake shows as a red run instead of a silent skip.
// Registry unreachable → exit 1; the gate never guesses "not published".
//
// Writes release, version, tag and reason to $GITHUB_OUTPUT and a line to $GITHUB_STEP_SUMMARY.
// Docs: docs/DEPLOY.md (Indonesian runbook) and docs/RELEASING.md.

import { readFileSync, appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const PACKAGES = Object.freeze({
  node: { dir: "packages/node", tagPrefix: "node-v", registryName: "plasgos-crm-sdk" },
  python: { dir: "packages/python", tagPrefix: "python-v", registryName: "plasgos-crm-sdk" },
  php: { dir: "packages/php", tagPrefix: "php-v", registryName: "plasgos/crm-sdk" },
});

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Every place a package states its version, as [label, value|null]. */
export function readVersions(pkg, read = (p) => readFileSync(join(ROOT, p), "utf8")) {
  const dir = PACKAGES[pkg]?.dir;
  if (!dir) throw new Error(`Unknown package "${pkg}" (expected node, python or php)`);
  const at = (file) => read(`${dir}/${file}`);
  const match = (text, re) => text.match(re)?.[1] ?? null;

  if (pkg === "node") {
    const lock = JSON.parse(at("package-lock.json"));
    return [
      ["package.json version", JSON.parse(at("package.json")).version ?? null],
      ["package-lock.json version", lock.version ?? null],
      ['package-lock.json packages[""].version', lock.packages?.[""]?.version ?? null],
      ["src/version.ts SDK_VERSION", match(at("src/version.ts"), /SDK_VERSION\s*=\s*["']([^"']+)["']/)],
    ];
  }
  if (pkg === "python") {
    return [
      ["pyproject.toml [project] version", projectVersion(at("pyproject.toml"))],
      ["src/plasgos_crm/_version.py __version__", match(at("src/plasgos_crm/_version.py"), /__version__\s*=\s*["']([^"']+)["']/)],
    ];
  }
  return [["src/Http/Transport.php VERSION", match(at("src/Http/Transport.php"), /const\s+VERSION\s*=\s*["']([^"']+)["']/)]];
}

/** `version = "…"` inside the [project] table only (other tables may hold version-like keys). */
export function projectVersion(toml) {
  let inProject = false;
  for (const raw of toml.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("[")) {
      inProject = line === "[project]";
      continue;
    }
    if (!inProject) continue;
    const m = line.match(/^version\s*=\s*["']([^"']+)["']/);
    if (m) return m[1];
  }
  return null;
}

/** Release date of `version` in a Keep-a-Changelog file, or null when the entry is missing or undated. */
export function changelogDate(changelog, version) {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^##\\s*\\[${escaped}\\]\\s*-\\s*(\\d{4}-\\d{2}-\\d{2})\\s*$`, "m");
  const date = changelog.match(re)?.[1] ?? null;
  if (!date) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ? null : date;
}

/**
 * Pure decision. `published` is only consulted when the other checks pass.
 * Returns {release, version, reason, error?}; error means the run must fail.
 */
export async function decide({ versions, changelog, published }) {
  const values = versions.map(([, v]) => v);
  const version = values[0];
  if (!version) return { release: false, version: null, reason: "no version found", error: true };

  const date = changelogDate(changelog, version);
  if (!date) {
    return { release: false, version, reason: `CHANGELOG has no dated entry "## [${version}] - YYYY-MM-DD" — not a release` };
  }

  const mismatched = versions.filter(([, v]) => v !== version);
  if (mismatched.length > 0) {
    const detail = versions.map(([label, v]) => `${label}=${v ?? "(missing)"}`).join(", ");
    return { release: false, version, reason: `CHANGELOG dates ${version} but versions disagree: ${detail}`, error: true };
  }
  if (!SEMVER.test(version)) {
    return { release: false, version, reason: `"${version}" is not a semantic version`, error: true };
  }

  if (await published(version)) {
    return { release: false, version, reason: `${version} is already published — nothing to do` };
  }
  return { release: true, version, reason: `releasing ${version} (CHANGELOG ${date})` };
}

/** Registry lookups. 200 = published, 404 = not; anything else throws. */
export function registryCheck(pkg, { fetchImpl = fetch, lsRemote = gitLsRemote, env = process.env } = {}) {
  if (pkg === "node") {
    return (version) => httpExists(fetchImpl, `https://registry.npmjs.org/${PACKAGES.node.registryName}/${encodeURIComponent(version)}`);
  }
  if (pkg === "python") {
    return (version) => httpExists(fetchImpl, `https://pypi.org/pypi/${PACKAGES.python.registryName}/${encodeURIComponent(version)}/json`);
  }
  return (version) => {
    const mirror = env.PHP_MIRROR_REPO;
    if (!mirror) throw new Error("PHP_MIRROR_REPO is not set (repo variable, e.g. plasgos/crm-sdk-php)");
    return lsRemote(`https://github.com/${mirror}.git`, `refs/tags/v${version}`).trim() !== "";
  };
}

async function httpExists(fetchImpl, url) {
  const res = await fetchImpl(url, { method: "GET", headers: { accept: "application/json" } });
  if (res.status === 200) return true;
  if (res.status === 404) return false;
  throw new Error(`Registry check ${url} returned HTTP ${res.status}`);
}

function gitLsRemote(remote, ref) {
  return execFileSync("git", ["ls-remote", "--tags", remote, ref], { encoding: "utf8" });
}

function writeGithub(file, text) {
  if (file) appendFileSync(file, text);
}

async function main() {
  const pkg = process.argv[2];
  if (!PACKAGES[pkg]) {
    console.error("usage: node scripts/release-gate.mjs <node|python|php>");
    process.exit(2);
  }
  const versions = readVersions(pkg);
  const changelog = readFileSync(join(ROOT, PACKAGES[pkg].dir, "CHANGELOG.md"), "utf8");
  const result = await decide({ versions, changelog, published: registryCheck(pkg) });
  const tag = result.version ? `${PACKAGES[pkg].tagPrefix}${result.version}` : "";

  console.log(`[${pkg}] ${result.reason}`);
  writeGithub(process.env.GITHUB_OUTPUT, `release=${result.release}\nversion=${result.version ?? ""}\ntag=${tag}\n`);
  writeGithub(process.env.GITHUB_STEP_SUMMARY, `**${pkg}**: ${result.reason}\n`);
  if (result.error) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
