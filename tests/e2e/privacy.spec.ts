import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { celsius, fahrenheit } from "./helpers";

interface StorageState {
  cookie: string;
  local: number;
  session: number;
  idb: number;
}

/** Types valid, empty and invalid input into both fields. */
async function exercise(page: Page) {
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await celsius(page).fill("");
  await celsius(page).pressSequentially("-");
  await celsius(page).fill("abc");
  await expect(page.getByRole("status").first()).not.toHaveText("");
  await celsius(page).fill("-300");
  await fahrenheit(page).fill("");
  await fahrenheit(page).pressSequentially("212");
  await expect(celsius(page)).toHaveValue("100.0");
  await fahrenheit(page).fill("1e2");
}

async function loaded(page: Page) {
  await page.goto("/", { waitUntil: "load" });
  await expect(celsius(page)).toBeVisible();
}

async function expectNoStorage(page: Page) {
  // The e2e tsconfig has no DOM types, so the page-side code is a string.
  const state = await page.evaluate<StorageState>(`(async () => ({
    cookie: document.cookie,
    local: localStorage.length,
    session: sessionStorage.length,
    idb: (await indexedDB.databases()).length,
  }))()`);
  expect(state).toEqual({ cookie: "", local: 0, session: 0, idb: 0 });
  expect(await page.context().cookies()).toEqual([]);
}

test("[AC-26] ac26_zero_requests_after_load", async ({ page }) => {
  await loaded(page);
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()}`));
  await exercise(page);
  expect(requests).toEqual([]);
});

test("[AC-27] ac27_no_cookies_or_storage", async ({ page }) => {
  await loaded(page);
  await exercise(page);
  await expectNoStorage(page);
});

test("[NFR-5] nfr5_no_requests_cookies_or_storage_after_load", async ({ page }) => {
  await loaded(page);
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await exercise(page);
  expect(requests).toEqual([]);
  await expectNoStorage(page);
});
