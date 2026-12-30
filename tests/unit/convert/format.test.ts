import { describe, expect, it } from "vitest";
import { cToF, fToC, format } from "../../../src/convert";

// The 10 reference pairs [°C, °F] with the exact one-decimal text each way.
const PAIRS = [
  { c: -40, f: -40, cShown: "-40.0", fShown: "-40.0" },
  { c: -10, f: 14, cShown: "-10.0", fShown: "14.0" },
  { c: 0, f: 32, cShown: "0.0", fShown: "32.0" },
  { c: 10, f: 50, cShown: "10.0", fShown: "50.0" },
  { c: 20, f: 68, cShown: "20.0", fShown: "68.0" },
  { c: 25, f: 77, cShown: "25.0", fShown: "77.0" },
  { c: 37, f: 98.6, cShown: "37.0", fShown: "98.6" },
  { c: 100, f: 212, cShown: "100.0", fShown: "212.0" },
  { c: 180, f: 356, cShown: "180.0", fShown: "356.0" },
  { c: 220, f: 428, cShown: "220.0", fShown: "428.0" },
];

describe("convert.format", () => {
  it("[AC-3] twenty_reference_inputs_match_formula", () => {
    for (const p of PAIRS) {
      // Celsius to Fahrenheit
      const f = cToF(p.c);
      expect(Math.abs(f - (p.c * 9) / 5 - 32)).toBeLessThanOrEqual(0.1);
      expect(Math.abs(f - p.f)).toBeLessThanOrEqual(0.1);
      expect(format(f)).toBe(p.fShown);
      // Fahrenheit to Celsius
      const c = fToC(p.f);
      expect(Math.abs(c - p.c)).toBeLessThanOrEqual(0.1);
      expect(format(c)).toBe(p.cShown);
    }
  });

  it("[AC-4] format_ties_round_half_away_from_zero", () => {
    expect(format(0.25)).toBe("0.3");
    expect(format(-0.25)).toBe("-0.3");
    expect(format(0.05)).toBe("0.1");
    expect(format(-0.05)).toBe("-0.1");
    expect(format(2.35)).toBe("2.4");
    expect(format(-2.35)).toBe("-2.4");
  });

  it("[AC-5] negative_zero_shows_0_0", () => {
    expect(format(-0)).toBe("0.0");
    expect(format(0)).toBe("0.0");
    expect(format(-0.04)).toBe("0.0");
    expect(format(fToC(31.99))).toBe("0.0");
  });

  it("absolute_zero_conversions_round_half_away", () => {
    expect(format(cToF(-273.15))).toBe("-459.7");
    expect(format(fToC(-459.67))).toBe("-273.2");
  });

  it("always_one_decimal_and_no_exponent", () => {
    expect(format(32)).toBe("32.0");
    expect(format(98.6)).toBe("98.6");
    expect(format(1e21)).toBe("1000000000000000000000.0");
    expect(format(1e-7)).toBe("0.0");
    expect(format(0.96)).toBe("1.0");
    expect(format(99.96)).toBe("100.0");
  });
});
