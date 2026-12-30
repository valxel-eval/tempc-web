import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const code = readFileSync("workload.yaml", "utf8")
  .split("\n")
  .filter((l) => !l.trim().startsWith("#"))
  .join("\n");

describe("workload.yaml matches the HLD's Endpoints section", () => {
  it("web_is_the_only_endpoint_and_it_is_external", () => {
    expect([...code.matchAll(/^ {2}- name: (\S+)$/gm)].map((m) => m[1])).toEqual(["web"]);
    expect(/^ {4}visibility:\n((?: {6}- \S+\n)+)/m.exec(code)?.[1]).toBe("      - external\n");
  });

  it("calls_none", () => {
    expect(code).not.toMatch(/^dependencies:/m);
  });
});
