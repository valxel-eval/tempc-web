import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../../../src/ui/App";
import { convertInput } from "../../../src/ui/handler";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("convertInput", () => {
  it("converts both ways to one decimal", () => {
    expect(convertInput("37", "C")).toEqual({ other: "98.6", message: "" });
    expect(convertInput("98.6", "F")).toEqual({ other: "37.0", message: "" });
    expect(convertInput("37.", "C")).toEqual({ other: "98.6", message: "" });
    expect(convertInput("31.99", "F")).toEqual({ other: "0.0", message: "" });
  });

  it("shows nothing for empty-like input", () => {
    for (const t of ["", "-", ".", "-."]) expect(convertInput(t, "C")).toEqual({ other: "", message: "" });
  });

  it("rejects unreadable and too-cold input", () => {
    for (const t of ["abc", "37,5", "1e2"]) {
      expect(convertInput(t, "C")).toEqual({ other: "", message: "Enter a number" });
    }
    expect(convertInput("-273.16", "C")).toEqual({ other: "", message: "Below absolute zero" });
    expect(convertInput("-459.68", "F")).toEqual({ other: "", message: "Below absolute zero" });
  });

  it("accepts absolute zero", () => {
    expect(convertInput("-273.15", "C")).toEqual({ other: "-459.7", message: "" });
    expect(convertInput("-459.67", "F")).toEqual({ other: "-273.2", message: "" });
  });

  it("convert_throw_clears_field_and_shows_enter_a_number", async () => {
    const convert = await import("../../../src/convert");
    vi.spyOn(Number.prototype, "toPrecision").mockImplementation(() => {
      throw new Error("boom");
    });
    expect(convert.format).toBeTypeOf("function");
    expect(convertInput("37", "C")).toEqual({ other: "", message: "Enter a number" });
  });
});

describe("App", () => {
  it("fills the other field as the person types and clears on error", async () => {
    const user = userEvent.setup();
    render(<App />);
    const c = screen.getByLabelText("Celsius");
    const f = screen.getByLabelText("Fahrenheit");
    await user.type(c, "37");
    expect(f).toHaveValue("98.6");
    await user.clear(f);
    await user.type(f, "abc");
    expect(c).toHaveValue("");
    expect(f).toHaveAttribute("aria-invalid", "true");
    expect(screen.getAllByRole("status")[1]).toHaveTextContent("Enter a number");
  });
});
