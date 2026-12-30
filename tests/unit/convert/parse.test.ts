import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "../../../src/convert";

describe("convert.parse", () => {
  it("lone_minus_dot_minus_dot_are_empty", () => {
    for (const scale of ["C", "F"] as const) {
      for (const text of ["", "-", ".", "-.", "  ", " - "]) {
        expect(parse(text, scale)).toEqual({ kind: "empty" });
      }
    }
  });

  it("trailing_dot_parses_as_number", () => {
    expect(parse("37.", "C")).toEqual({ kind: "number", value: 37 });
    expect(parse("-5.", "F")).toEqual({ kind: "number", value: -5 });
    expect(parse(".5", "C")).toEqual({ kind: "number", value: 0.5 });
    expect(parse(" 37 ", "C")).toEqual({ kind: "number", value: 37 });
  });

  it("letters_are_invalid_nan", () => {
    for (const text of ["abc", "12x", "x12", "1 2", "--5", "1.2.3", "+5"]) {
      expect(parse(text, "C")).toEqual({ kind: "invalid", reason: "nan" });
    }
  });

  it("decimal_comma_is_invalid", () => {
    expect(parse("37,5", "C")).toEqual({ kind: "invalid", reason: "nan" });
    expect(parse("37,5", "F")).toEqual({ kind: "invalid", reason: "nan" });
    // Validity is decided by the regex, never by Number() (ADR-TEMPC-4).
    const src = readFileSync("src/convert/parse.ts", "utf8");
    expect(src).not.toMatch(/\bNumber\s*\(/);
  });

  it("scientific_notation_is_invalid", () => {
    for (const text of ["1e2", "1E2", "0x10", "Infinity", "-Infinity", "NaN", "1e-2"]) {
      expect(parse(text, "C")).toEqual({ kind: "invalid", reason: "nan" });
      expect(parse(text, "F")).toEqual({ kind: "invalid", reason: "nan" });
    }
  });

  it("below_absolute_zero_is_invalid", () => {
    expect(parse("-273.16", "C")).toEqual({ kind: "invalid", reason: "below-zero" });
    expect(parse("-459.68", "F")).toEqual({ kind: "invalid", reason: "below-zero" });
    expect(parse("-1000", "C")).toEqual({ kind: "invalid", reason: "below-zero" });
  });

  it("absolute_zero_is_accepted", () => {
    expect(parse("-273.15", "C")).toEqual({ kind: "number", value: -273.15 });
    expect(parse("-459.67", "F")).toEqual({ kind: "number", value: -459.67 });
    // -300 is below absolute zero in C but fine in F.
    expect(parse("-300", "F")).toEqual({ kind: "number", value: -300 });
  });
});
