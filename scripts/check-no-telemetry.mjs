// Fails when the page could send what a person types: the template's telemetry, error-reporting
// or feature-flag SDKs in package.json, the lockfile or the built bundle, or their endpoints in
// the bundle (ADR-TEMPC-FEAT-1-4, ADR-TEMPC-3). Usage: node scripts/check-no-telemetry.mjs [root]
// In CI a missing dist/ fails too: otherwise the bundle would go unchecked.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FORBIDDEN_PACKAGES = [
  /^@openfeature\//,
  /^@opentelemetry\//,
  /^@sentry\//,
  /^@valxel\/ui$/,
  /^@datadog\//,
  /^posthog-js$/,
  /^mixpanel/,
  /^@segment\//,
  /^@amplitude\//,
  /^launchdarkly/,
  /^@launchdarkly\//,
];
const FORBIDDEN_IN_BUNDLE = [
  /@openfeature/i,
  /opentelemetry/i,
  /sentry/i,
  /\/ofrep\b/,
  /\/otlp\b/,
  /\/v1\/traces/,
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/**
 * @param {string} root
 * @param {{requireDist?: boolean}} [options]
 * @returns {string[]} the problems found; empty when clean
 */
export function check(root, { requireDist = false } = {}) {
  const problems = [];
  const pkgPath = join(root, "package.json");
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    for (const section of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
      for (const name of Object.keys(pkg[section] ?? {})) {
        if (FORBIDDEN_PACKAGES.some((re) => re.test(name))) problems.push(`package.json ${section}: ${name}`);
      }
    }
  }
  const lockPath = join(root, "package-lock.json");
  if (existsSync(lockPath)) {
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    for (const key of Object.keys(lock.packages ?? {})) {
      const name = key.replace(/^.*node_modules\//, "");
      if (name && FORBIDDEN_PACKAGES.some((re) => re.test(name))) problems.push(`package-lock.json: ${name}`);
    }
  }
  const dist = join(root, "dist");
  if (existsSync(dist)) {
    for (const file of walk(dist).filter((f) => /\.(js|css|html|map)$/.test(f))) {
      const text = readFileSync(file, "utf8");
      for (const re of FORBIDDEN_IN_BUNDLE) {
        if (re.test(text)) problems.push(`${file.slice(root.length + 1)} matches ${String(re)}`);
      }
    }
  } else if (requireDist) {
    problems.push("dist is missing: build first, so the bundle is checked too");
  }
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = check(resolve(process.argv[2] ?? "."), { requireDist: Boolean(process.env.CI) });
  if (problems.length > 0) {
    console.error(
      "Telemetry, error-reporting or flag SDKs found:\n" + problems.map((p) => `  ${p}`).join("\n"),
    );
    process.exit(1);
  }
  console.log("No telemetry, error-reporting or flag SDKs.");
}
