import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { celsius, expectNoMessage, fahrenheit } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

const messageFor = (page: Page, scale: "C" | "F") => page.locator(`#msg-${scale}`);

test("[AC-7] ac7_lone_minus_and_dot_show_nothing", async ({ page }) => {
  for (const field of [celsius(page), fahrenheit(page)]) {
    for (const text of ["-", ".", "-."]) {
      await field.fill(text);
      await expect(field).toHaveValue(text);
      await expectNoMessage(page);
    }
  }
  await expect(celsius(page)).toHaveValue("");
  await celsius(page).fill("-");
  await expect(fahrenheit(page)).toHaveValue("");
});

test("[AC-8] ac8_trailing_dot_shows_98_6", async ({ page }) => {
  await celsius(page).pressSequentially("37.");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await expectNoMessage(page);
});

/** Types unreadable text into each field in turn: it stays, the other field empties, the message shows. */
async function expectRejected(page: Page, texts: string[]) {
  for (const text of texts) {
    for (const scale of ["C", "F"] as const) {
      const [source, other] =
        scale === "C" ? [celsius(page), fahrenheit(page)] : [fahrenheit(page), celsius(page)];
      await source.fill("");
      await source.pressSequentially(text);
      await expect(source).toHaveValue(text);
      await expect(other).toHaveValue("");
      await expect(messageFor(page, scale)).toHaveText("Enter a number");
    }
  }
}

test("[AC-9] ac9_letters_show_enter_a_number", async ({ page }) => {
  await expectRejected(page, ["abc", "12x"]);
});

test("[AC-10] ac10_decimal_comma_rejected", async ({ page }) => {
  await expectRejected(page, ["37,5"]);
});

test("[AC-11] ac11_scientific_notation_rejected", async ({ page }) => {
  await expectRejected(page, ["1e2"]);
});

test("[AC-12] ac12_below_absolute_zero_message", async ({ page }) => {
  await celsius(page).pressSequentially("-273.16");
  await expect(fahrenheit(page)).toHaveValue("");
  await expect(messageFor(page, "C")).toHaveText("Below absolute zero");
  await fahrenheit(page).fill("-459.68");
  await expect(celsius(page)).toHaveValue("");
  await expect(messageFor(page, "F")).toHaveText("Below absolute zero");
});

test("[AC-13] ac13_absolute_zero_converts", async ({ page }) => {
  await celsius(page).pressSequentially("-273.15");
  await expect(fahrenheit(page)).toHaveValue("-459.7");
  await expectNoMessage(page);
  await fahrenheit(page).fill("-459.67");
  await expect(celsius(page)).toHaveValue("-273.2");
  await expectNoMessage(page);
});

test("[AC-14] ac14_message_clears_on_valid_or_empty", async ({ page }) => {
  const c = celsius(page);
  await c.fill("abc");
  await expect(messageFor(page, "C")).toHaveText("Enter a number");
  await expect(c).toHaveAttribute("aria-invalid", "true");
  await c.fill("37");
  await expect(messageFor(page, "C")).toHaveText("");
  await expect(c).not.toHaveAttribute("aria-invalid", "true");
  await expect(fahrenheit(page)).toHaveValue("98.6");
  await c.fill("abc");
  await c.fill("");
  await expectNoMessage(page);
  await expect(fahrenheit(page)).toHaveValue("");
  await c.fill("-300");
  await expect(messageFor(page, "C")).toHaveText("Below absolute zero");
  await c.fill("37");
  await expectNoMessage(page);
  await expect(fahrenheit(page)).toHaveValue("98.6");
});

test("[AC-15] ac15_injected_throw_shows_enter_a_number", async ({ page }) => {
  // The page's format step reads Number.prototype.toPrecision; make it throw before the page loads.
  await page.addInitScript(() => {
    Number.prototype.toPrecision = () => {
      throw new Error("injected");
    };
  });
  await page.goto("/");
  await celsius(page).pressSequentially("37");
  await expect(fahrenheit(page)).toHaveValue("");
  await expect(messageFor(page, "C")).toHaveText("Enter a number");
});
