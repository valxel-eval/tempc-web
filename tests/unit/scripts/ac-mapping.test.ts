import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { check } from "../../../scripts/check-ac-mapping.mjs";

const dirs: string[] = [];
function project(acs: string, tests: Record<string, string>): [string, string[]] {
  const root = mkdtempSync(join(tmpdir(), "ac-"));
  dirs.push(root);
  writeFileSync(join(root, "acs.txt"), acs);
  for (const [name, text] of Object.entries(tests)) {
    const path = join(root, "tests", name);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, text);
  }
  return [join(root, "acs.txt"), [join(root, "tests")]];
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("check-ac-mapping", () => {
  it("script_fails_when_ac_id_has_no_test", () => {
    const [acs, dirsToScan] = project("AC-1\nAC-2\n", { "a.test.ts": `it("[AC-1] works", () => {});` });
    expect(check(acs, dirsToScan)).toEqual([expect.stringContaining("AC-2")]);
  });

  it("passes when every id is in a test title, in unit or e2e style", () => {
    const [acs, dirsToScan] = project("AC-1 AC-2 AC-10", {
      "a.test.ts": `describe("[AC-1] x", () => { it('y', () => {}); });`,
      "e2e/b.spec.ts": `test("[AC-2] z", async () => {});\ntest.skip(\`[AC-10] w\`, () => {});`,
    });
    expect(check(acs, dirsToScan)).toEqual([]);
  });

  it("does not count ids that appear only in comments or as prefixes of longer ids", () => {
    const [acs, dirsToScan] = project("AC-1\nAC-3", {
      "a.test.ts": `// AC-1 is covered elsewhere\nit("[AC-13] other", () => {});`,
    });
    expect(check(acs, dirsToScan)).toHaveLength(2);
  });

  it("fails on a missing or empty AC list", () => {
    const [acs, dirsToScan] = project("no ids here", {});
    expect(check(acs, dirsToScan)).toHaveLength(1);
    expect(check(join(tmpdir(), "missing-acs.txt"), dirsToScan)).toHaveLength(1);
  });
});
