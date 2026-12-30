// Fails when unit-test line coverage is below 90% (NFR-8, VX-11).
// Usage: node scripts/check-coverage.mjs [coverage-summary.json] [minPercent]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const MIN_LINES = 90;

/** @returns {string[]} the problems found; empty when line coverage meets the floor */
export function check(summaryPath, min = MIN_LINES) {
  let summary;
  try {
    summary = JSON.parse(readFileSync(summaryPath, "utf8"));
  } catch {
    return [`cannot read coverage summary ${summaryPath}`];
  }
  const pct = summary?.total?.lines?.pct;
  if (typeof pct !== "number") return [`no total line coverage in ${summaryPath}`];
  return pct < min ? [`line coverage ${pct}% is below the ${min}% threshold`] : [];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = check(
    resolve(process.argv[2] ?? "coverage/coverage-summary.json"),
    Number(process.argv[3] ?? MIN_LINES),
  );
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log("Line coverage meets the threshold.");
}
