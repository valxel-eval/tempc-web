import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { check, LIMIT_BYTES } from "../../../scripts/size-gate.mjs";

const dirs: string[] = [];
function dist(files: Record<string, string | Buffer>): string {
  const root = mkdtempSync(join(tmpdir(), "size-"));
  dirs.push(root);
  for (const [name, data] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, data);
  }
  return root;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("size gate", () => {
  it("size_gate_fails_above_150kb_gzip", () => {
    // Random bytes do not compress, so 160 KB of them stay above 150 KB gzipped.
    const root = dist({
      "index.html": "<html></html>",
      "assets/app.js": randomBytes(160 * 1024).toString("base64"),
    });
    expect(check(root)).toEqual([expect.stringContaining("over the")]);
  });

  it("passes a small page", () => {
    expect(check(dist({ "index.html": "<html></html>", "assets/app.css": "a{}" }))).toEqual([]);
    expect(LIMIT_BYTES).toBe(150 * 1024);
  });

  it("counts html, js and css together and ignores other files", () => {
    const half = randomBytes(80 * 1024).toString("base64"); // ~80 KB gzipped each, so two pass 150 KB but one does not
    expect(check(dist({ "a.js": half, "b.css": half }))).toHaveLength(1);
    expect(check(dist({ "a.js": half, "b.map": half }))).toEqual([]);
  });

  it("fails when there is nothing to measure", () => {
    expect(check(dist({ "readme.txt": "x" }))).toEqual([expect.stringContaining("no html")]);
  });
});
