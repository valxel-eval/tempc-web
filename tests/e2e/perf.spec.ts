import { expect, test, type Page } from "@playwright/test";

// NFR-1 and NFR-3 (TASK-9). These time behaviour built in TASK-5/6: two labelled fields
// ("Celsius", "Fahrenheit"), and the other field updating on every input event.

// The 10 reference pairs (Celsius, Fahrenheit), each used in both directions: 20 inputs.
const PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["-40", "-40"],
  ["-10", "14"],
  ["0", "32"],
  ["15", "59"],
  ["20", "68"],
  ["25", "77"],
  ["37", "98.6"],
  ["100", "212"],
  ["180", "356"],
  ["-273.15", "-459.67"],
];

const INPUTS = PAIRS.flatMap(([c, f]) => [
  { from: "Celsius", to: "Fahrenheit", text: c, expected: Number(f) },
  { from: "Fahrenheit", to: "Celsius", text: f, expected: Number(c) },
]);

const BUDGET_MS = 100;
const INTERACTIVE_BUDGET_MS = 4000;

async function timeUpdate(
  page: Page,
  from: string,
  to: string,
  text: string,
): Promise<{ ms: number; value: string }> {
  const source = page.getByLabel(from, { exact: true });
  const target = page.getByLabel(to, { exact: true });
  await source.fill("");
  await expect(target).toHaveValue("");
  // Measure inside the page, from the key dispatch to the other field's value changing.
  // The script is a string because this project's test tsconfig has no DOM types.
  const script = `(([from, to, text]) => {
    const byLabel = (name) => {
      const label = [...document.querySelectorAll("label")].find((l) => l.textContent.trim() === name);
      const el = label && document.getElementById(label.getAttribute("for"));
      if (!el) throw new Error("no field labelled " + name);
      return el;
    };
    const src = byLabel(from);
    const dst = byLabel(to);
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    src.focus();
    const start = performance.now();
    setter.call(src, text);
    src.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
    return new Promise((resolve) => {
      const done = () => resolve({ ms: performance.now() - start, value: dst.value });
      if (dst.value !== "") done();
      else requestAnimationFrame(done);
    });
  })`;
  const result = await page.evaluate<unknown>(`${script}(${JSON.stringify([from, to, text])})`);
  return result as { ms: number; value: string };
}

test.describe("performance", () => {
  test("each_reference_input_updates_within_100ms_at_1280px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    for (const { from, to, text, expected } of INPUTS) {
      const { ms, value } = await timeUpdate(page, from, to, text);
      expect(value, `${from} ${text} gives a value`).not.toBe("");
      expect(Math.abs(Number(value) - expected), `${from} ${text} -> ${value}`).toBeLessThanOrEqual(0.1);
      expect(ms, `${from} ${text} took ${ms.toFixed(1)} ms`).toBeLessThanOrEqual(BUDGET_MS);
    }
  });

  test("interactive_within_4s_on_fast_3g", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "network emulation uses the Chrome DevTools Protocol");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    // Fast 3G, as in Lighthouse: 1.6 Mbit/s down, 750 kbit/s up, 562.5 ms RTT.
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 562.5,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    const start = Date.now();
    await page.goto("/", { waitUntil: "commit" });
    // Interactive: both fields are usable and typing produces a conversion.
    const celsius = page.getByLabel("Celsius", { exact: true });
    await expect(celsius).toBeEditable({ timeout: INTERACTIVE_BUDGET_MS });
    await celsius.fill("37");
    await expect(page.getByLabel("Fahrenheit", { exact: true })).toHaveValue("98.6", {
      timeout: INTERACTIVE_BUDGET_MS,
    });
    const elapsed = Date.now() - start;
    expect(elapsed, `interactive after ${String(elapsed)} ms`).toBeLessThanOrEqual(INTERACTIVE_BUDGET_MS);
  });
});
