import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// AC-21 to AC-25 and NFR-4 (TASK-6). The same checks run against BASE_URL, staging included.

const WIDTHS = [375, 1280] as const;
const FIELD_NAMES = ["Celsius", "Fahrenheit"] as const;

async function open(page: Page, width: number = 1280) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto("/");
  await expect(page.getByLabel("Celsius", { exact: true })).toBeVisible();
}

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help}`);
}

test("[AC-21] ac21_fields_have_visible_labels", async ({ page }) => {
  await open(page);
  for (const name of FIELD_NAMES) {
    const field = page.getByLabel(name, { exact: true });
    await expect(field).toHaveCount(1);
    const label = page.locator(`label[for="${name === "Celsius" ? "temp-C" : "temp-F"}"]`);
    await expect(label).toBeVisible();
    await expect(label).toHaveText(name);
    await expect(page.getByRole("textbox", { name, exact: true })).toBeVisible();
  }
});

test("[AC-22] ac22_keyboard_tab_order_and_focus", async ({ page }) => {
  await open(page);
  // No positive tabindex anywhere: the tab order is the DOM order.
  await expect(page.locator('[tabindex]:not([tabindex="0"]):not([tabindex^="-"])')).toHaveCount(0);

  await page.keyboard.press("Tab");
  const celsius = page.getByLabel("Celsius", { exact: true });
  await expect(celsius).toBeFocused();
  // A visible focus indicator: a real outline, not "none".
  const outline = await page.evaluate<{ style: string; width: number }>(
    '(() => { const s = getComputedStyle(document.getElementById("temp-C")); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; })()',
  );
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);

  await page.keyboard.type("12");
  await expect(celsius).toHaveValue("12");
  await page.keyboard.press("Tab");
  const fahrenheit = page.getByLabel("Fahrenheit", { exact: true });
  await expect(fahrenheit).toBeFocused();
  await page.keyboard.type("5");
  await expect(fahrenheit).toHaveValue("5");
  // No trap: Shift+Tab goes back, and Tab leaves the page's controls.
  await page.keyboard.press("Shift+Tab");
  await expect(celsius).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(celsius).not.toBeFocused();
  await expect(fahrenheit).not.toBeFocused();
});

test("[AC-23] ac23_axe_clean_and_no_horizontal_scroll", async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width);
    expect(await axeViolations(page), `axe at ${String(width)}px`).toEqual([]);
    const overflow = await page.evaluate(
      "document.documentElement.scrollWidth - document.documentElement.clientWidth",
    );
    expect(overflow, `horizontal overflow at ${String(width)}px`).toBeLessThanOrEqual(0);
  }
});

test("[AC-24] ac24_message_announced_and_aria_invalid_toggles", async ({ page }) => {
  await open(page, 375);
  const celsius = page.getByLabel("Celsius", { exact: true });
  await expect(celsius).toHaveAttribute("aria-describedby", "msg-C");
  const status = page.locator("#msg-C");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveText("");
  await expect(celsius).not.toHaveAttribute("aria-invalid", "true");

  await celsius.focus();
  await page.keyboard.type("abc");
  await expect(status).toHaveText("Enter a number");
  await expect(celsius).toHaveAttribute("aria-invalid", "true");
  await expect(celsius).toBeFocused();

  await celsius.fill("-300");
  await expect(status).toHaveText("Below absolute zero");
  await expect(celsius).toHaveAttribute("aria-invalid", "true");

  await celsius.fill("");
  await expect(status).toHaveText("");
  await expect(celsius).not.toHaveAttribute("aria-invalid", "true");

  const fahrenheit = page.getByLabel("Fahrenheit", { exact: true });
  await expect(fahrenheit).toHaveAttribute("aria-describedby", "msg-F");
  const fStatus = page.locator("#msg-F");
  await fahrenheit.fill("1e2");
  await expect(fStatus).toHaveText("Enter a number");
  await expect(fahrenheit).toHaveAttribute("aria-invalid", "true");
  await fahrenheit.fill("-460");
  await expect(fStatus).toHaveText("Below absolute zero");
  await fahrenheit.fill("50");
  await expect(fStatus).toHaveText("");
  await expect(fahrenheit).not.toHaveAttribute("aria-invalid", "true");
});

test("[AC-25] ac25_touch_targets_44px", async ({ page }) => {
  await open(page, 375);
  for (const name of FIELD_NAMES) {
    const box = await page.getByLabel(name, { exact: true }).boundingBox();
    expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0, name).toBeGreaterThanOrEqual(44);
  }
});

test("[NFR-4] nfr4_axe_at_both_widths_and_keyboard_usable", async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width);
    expect(await axeViolations(page), `axe at ${String(width)}px`).toEqual([]);
    // Every control the page offers is reachable by keyboard and accepts typing.
    const controls = await page.locator("input, button, a[href], select, textarea").count();
    expect(controls).toBe(2);
    for (const name of FIELD_NAMES) {
      await page.keyboard.press("Tab");
      const focused = page.locator(":focus");
      await expect(focused).toHaveAccessibleName(name);
      await page.keyboard.type("5");
      await expect(focused).toHaveValue("5");
    }
  }
});
