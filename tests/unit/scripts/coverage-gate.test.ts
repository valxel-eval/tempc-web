import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { check } from "../../../scripts/check-coverage.mjs";

const dirs: string[] = [];
function summary(text: string): string {
  const root = mkdtempSync(join(tmpdir(), "cov-"));
  dirs.push(root);
  const path = join(root, "coverage-summary.json");
  writeFileSync(path, text);
  return path;
}
const withLines = (pct: number) => summary(JSON.stringify({ total: { lines: { pct } } }));
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("coverage gate", () => {
  it("coverage_below_90_fails_check", () => {
    expect(check(withLines(89.99))).toEqual([expect.stringContaining("below the 90%")]);
  });

  it("passes at exactly 90", () => {
    expect(check(withLines(90))).toEqual([]);
    expect(check(withLines(100))).toEqual([]);
  });

  it("fails on a missing or malformed summary", () => {
    expect(check(join(tmpdir(), "no-such-summary.json"))).toHaveLength(1);
    expect(check(summary("{}"))).toHaveLength(1);
    expect(check(summary("not json"))).toHaveLength(1);
  });
});
