import { afterEach, describe, expect, it, vi } from "vitest";

async function load(baseUrl: string | undefined) {
  vi.resetModules();
  if (baseUrl === undefined) vi.stubEnv("BASE_URL", "");
  else vi.stubEnv("BASE_URL", baseUrl);
  if (baseUrl === undefined) delete process.env.BASE_URL;
  return (await import("../../../playwright.config")).default;
}

afterEach(() => vi.unstubAllEnvs());

describe("[AC-30] Playwright runs the suites against staging", () => {
  it("playwright_config_uses_base_url_env", async () => {
    const staging = await load("https://staging.example.test");
    expect(staging.use?.baseURL).toBe("https://staging.example.test");
    expect(staging.webServer).toBeUndefined();
    expect(staging.testMatch).toContain("tests/e2e/**/*.spec.ts");
  });

  it("[AC-30] without BASE_URL it serves the build locally", async () => {
    const local = await load(undefined);
    expect(local.use?.baseURL).toBe("http://localhost:4173");
    expect(local.webServer).toBeDefined();
  });
});
