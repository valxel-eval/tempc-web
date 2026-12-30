export type Scale = "C" | "F";

export type ParseResult =
  { kind: "empty" } | { kind: "invalid"; reason: "nan" | "below-zero" } | { kind: "number"; value: number };

// Absolute zero in each scale. Only a value strictly below it is rejected.
const ABSOLUTE_ZERO: Record<Scale, number> = { C: -273.15, F: -459.67 };

// Plain numbers only: optional minus, digits, at most one decimal point (ADR-TEMPC-4).
const PLAIN_NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Parse what the person typed in the field for `scale`.
 * Validity is decided by the regex alone, never by the number parser.
 */
export function parse(text: string, scale: Scale): ParseResult {
  const t = text.trim();
  if (t === "" || t === "-" || t === "." || t === "-.") return { kind: "empty" };
  if (!PLAIN_NUMBER.test(t)) return { kind: "invalid", reason: "nan" };
  const value = parseFloat(t);
  if (value < ABSOLUTE_ZERO[scale]) return { kind: "invalid", reason: "below-zero" };
  return { kind: "number", value };
}
