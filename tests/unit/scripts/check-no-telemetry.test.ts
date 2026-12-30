import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { check } from "../../../scripts/check-no-telemetry.mjs";

const dirs: string[] = [];
function project(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "guard-"));
  dirs.push(root);
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, text);
  }
  return root;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("check-no-telemetry", () => {
  it("guard_fails_when_telemetry_package_present", () => {
    for (const name of ["@opentelemetry/api", "@sentry/react", "@openfeature/web-sdk", "@valxel/ui"]) {
      const root = project({ "package.json": JSON.stringify({ dependencies: { [name]: "1.0.0" } }) });
      expect(check(root), name).toEqual([expect.stringContaining(name)]);
    }
  });

  it("[AC-26] fails when the lockfile still holds an SDK", () => {
    const root = project({
      "package.json": "{}",
      "package-lock.json": JSON.stringify({ packages: { "": {}, "node_modules/@sentry/core": {} } }),
    });
    expect(check(root)).toEqual([expect.stringContaining("@sentry/core")]);
  });

  it("[AC-26] fails when the bundle holds an SDK or its endpoint", () => {
    const root = project({
      "package.json": "{}",
      "dist/assets/app.js": 'fetch("/otlp/v1/traces")',
      "dist/index.html": "<p>ok</p>",
    });
    expect(check(root).length).toBeGreaterThan(0);
  });

  it("passes a clean project", () => {
    const root = project({
      "package.json": JSON.stringify({ dependencies: { react: "19.0.0" } }),
      "dist/assets/app.js": "console.log(1)",
    });
    expect(check(root)).toEqual([]);
  });

  it("fails without a build when one is required, as in CI", () => {
    const root = project({ "package.json": "{}" });
    expect(check(root, { requireDist: true })).toEqual([expect.stringContaining("dist is missing")]);
    const script = resolve("scripts/check-no-telemetry.mjs");
    const run = (CI: string) =>
      spawnSync(process.execPath, [script, root], { env: { ...process.env, CI }, encoding: "utf8" });
    expect(run("true").status).toBe(1);
    expect(run("").status).toBe(0);
  });

  it("passes a project with no package.json or dist", () => {
    expect(check(project({}))).toEqual([]);
  });
});
