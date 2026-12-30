// Fails when an acceptance-criterion id has no test whose title carries it, e.g. "[AC-12] ..." (NFR-9, VX-5).
// Usage: node scripts/check-ac-mapping.mjs [acsFile] [testDir...]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** @returns {string[]} the problems found; empty when every AC id has a test */
export function check(acsFile, testDirs) {
  if (!existsSync(acsFile)) return [`cannot read the AC list ${acsFile}`];
  const ids = [...new Set(readFileSync(acsFile, "utf8").match(/\bAC-\d+\b/g) ?? [])];
  if (ids.length === 0) return [`no AC ids in ${acsFile}`];
  const titled = new Set();
  const title = /\b(?:it|test|describe)(?:\.\w+)*\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g;
  for (const file of testDirs.flatMap(walk).filter((f) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(f))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(title)) for (const id of m[2].match(/\bAC-\d+\b/g) ?? []) titled.add(id);
  }
  return ids.filter((id) => !titled.has(id)).map((id) => `${id} has no test with its id in the title`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [acs = "docs/acceptance-criteria.txt", ...dirs] = process.argv.slice(2);
  const problems = check(
    resolve(acs),
    (dirs.length ? dirs : ["src", "tests"]).map((d) => resolve(d)),
  );
  if (problems.length > 0) {
    console.error("Acceptance criteria without a test:\n" + problems.map((p) => `  ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("Every acceptance criterion has a test.");
}
