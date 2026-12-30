import { expect, test } from "@playwright/test";
import { celsius, messages } from "./helpers";

test("[AC-26] pasted_markup_creates_no_element", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await page.goto("/");
  const payload = "<img src=x onerror=alert(1)>";
  await celsius(page).fill(payload);
  await expect(messages(page).first()).not.toHaveText("");
  await expect(page.locator("img")).toHaveCount(0);
  await expect(celsius(page)).toHaveValue(payload.slice(0, 16)); // maxlength="16"
  expect(dialogs).toEqual([]);
});
