import { expect, test } from "@playwright/test";
import { PAIRS, celsius, expectNoMessage, fahrenheit } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("[AC-1] ac1_types_37_celsius_shows_98_6", async ({ page }) => {
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await expectNoMessage(page);
});

test("[AC-2] ac2_types_98_6_fahrenheit_shows_37_0", async ({ page }) => {
  await fahrenheit(page).pressSequentially("98.6");
  await expect(celsius(page)).toHaveValue("37.0");
  await expectNoMessage(page);
});

test("[AC-3] twenty_reference_inputs_typed_per_key", async ({ page }) => {
  for (const p of PAIRS) {
    await celsius(page).fill("");
    await celsius(page).pressSequentially(p.c);
    await expect(fahrenheit(page)).toHaveValue(p.fShown);
    await fahrenheit(page).fill("");
    await fahrenheit(page).pressSequentially(p.f);
    await expect(celsius(page)).toHaveValue(p.cShown);
  }
});

test("[AC-5] fahrenheit_31_99_shows_0_0", async ({ page }) => {
  await fahrenheit(page).pressSequentially("31.99");
  await expect(celsius(page)).toHaveValue("0.0");
});

test("[AC-6] deleting_text_empties_other_field", async ({ page }) => {
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await celsius(page).press("Backspace");
  await celsius(page).press("Backspace");
  await expect(fahrenheit(page)).toHaveValue("");
  await expectNoMessage(page);
});

test("[AC-16] ac16_fresh_load_is_empty", async ({ page }) => {
  await expect(celsius(page)).toHaveValue("");
  await expect(fahrenheit(page)).toHaveValue("");
  await expectNoMessage(page);
});

test("[AC-17] ac17_updates_on_every_keystroke", async ({ page }) => {
  await celsius(page).press("1");
  await expect(fahrenheit(page)).toHaveValue("33.8");
  await celsius(page).press("0");
  await expect(fahrenheit(page)).toHaveValue("50.0");
  await celsius(page).press("0");
  await expect(fahrenheit(page)).toHaveValue("212.0");
});

test("[AC-18] ac18_no_button_and_enter_does_nothing", async ({ page }) => {
  await expect(page.getByRole("button")).toHaveCount(0);
  await expect(page.locator("form")).toHaveCount(0);
  await celsius(page).pressSequentially("37");
  const url = page.url();
  await celsius(page).press("Enter");
  expect(page.url()).toBe(url);
  await expect(celsius(page)).toHaveValue("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
});

test("[AC-19] ac19_source_field_never_rewritten", async ({ page }) => {
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  for (const text of ["3", "37", "37.", "37.0", "37.00"]) {
    await fahrenheit(page).fill(text);
    await expect(fahrenheit(page)).toHaveValue(text);
  }
  await expect(celsius(page)).toHaveValue("2.8");
  await fahrenheit(page).fill("0.");
  await expect(fahrenheit(page)).toHaveValue("0.");
});
