import { expect, test } from "@playwright/test";
import { celsius, expectNoMessage, fahrenheit } from "./helpers";

test("[AC-20] ac20_converts_when_offline", async ({ page, context }) => {
  await page.goto("/");
  await context.setOffline(true);
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await expectNoMessage(page);
  await fahrenheit(page).fill("");
  await fahrenheit(page).pressSequentially("212");
  await expect(celsius(page)).toHaveValue("100.0");
});
