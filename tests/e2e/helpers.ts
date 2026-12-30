import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const celsius = (page: Page) => page.getByLabel("Celsius");
export const fahrenheit = (page: Page) => page.getByLabel("Fahrenheit");
export const messages = (page: Page) => page.getByRole("status");

export async function expectNoMessage(page: Page) {
  for (const m of await messages(page).all()) await expect(m).toHaveText("");
}

/** The 10 reference pairs [°C, °F] with exact one-decimal strings each way. */
export const PAIRS: { c: string; f: string; cShown: string; fShown: string }[] = [
  { c: "-40", f: "-40", cShown: "-40.0", fShown: "-40.0" },
  { c: "-10", f: "14", cShown: "-10.0", fShown: "14.0" },
  { c: "0", f: "32", cShown: "0.0", fShown: "32.0" },
  { c: "10", f: "50", cShown: "10.0", fShown: "50.0" },
  { c: "20", f: "68", cShown: "20.0", fShown: "68.0" },
  { c: "25", f: "77", cShown: "25.0", fShown: "77.0" },
  { c: "37", f: "98.6", cShown: "37.0", fShown: "98.6" },
  { c: "100", f: "212", cShown: "100.0", fShown: "212.0" },
  { c: "180", f: "356", cShown: "180.0", fShown: "356.0" },
  { c: "220", f: "428", cShown: "220.0", fShown: "428.0" },
];
