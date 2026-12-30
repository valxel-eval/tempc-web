import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const code = readFileSync("openchoreo/workflow.yaml", "utf8")
  .split("\n")
  .filter((l) => !l.trim().startsWith("#"))
  .join("\n");

describe("[AC-31] promotion stops at staging", () => {
  it("pipeline_has_no_production_target", () => {
    expect(code).not.toMatch(/prod/i);
    // Environments the pipeline names: the source and the targets under spec.promotionPaths.
    const spec = code.slice(code.indexOf("spec:"));
    const envs = [...spec.matchAll(/(?:sourceEnvironmentRef:|- name:)\s*(\S+)/g)].map((m) => m[1]);
    expect(envs).toEqual(["dev", "staging"]);
  });
});
