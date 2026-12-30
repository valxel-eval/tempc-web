import { expect, test } from "@playwright/test";
import { SECURITY_HEADERS } from "../security-headers";

// AC-28 against the server that really serves the page: the built image in CI, staging at sign-off.
test("[AC-28] ac28_page_and_assets_carry_the_security_headers", async ({ page }) => {
  test.skip(!process.env.BASE_URL, "vite preview is not the page's server; set BASE_URL");
  const responses: { url: string; headers: Record<string, string> }[] = [];
  page.on("response", (r) => responses.push({ url: r.url(), headers: r.headers() }));
  await page.goto("/", { waitUntil: "load" });
  expect(responses.length, "the page and its script and style").toBeGreaterThanOrEqual(3);
  for (const { url, headers } of responses) {
    expect(headers, url).toMatchObject(SECURITY_HEADERS);
    expect(headers, url).not.toHaveProperty("set-cookie");
  }
});
