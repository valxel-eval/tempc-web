/** Celsius to Fahrenheit: °F = °C × 9/5 + 32. */
export function cToF(c: number): number {
  return (c * 9) / 5 + 32;
}

/** Fahrenheit to Celsius: °C = (°F − 32) × 5/9. */
export function fToC(f: number): number {
  return ((f - 32) * 5) / 9;
}

/** Plain decimal digits of |x| snapped to 15 significant digits: no exponent notation. */
function plainDecimal(abs: number): { int: string; frac: string } {
  const [mantissa = "0", exp = "0"] = abs.toPrecision(15).split("e");
  const [i = "0", f = ""] = mantissa.split(".");
  const digits = i + f;
  const point = i.length + Number(exp);
  if (point <= 0) return { int: "0", frac: "0".repeat(-point) + digits };
  if (point >= digits.length) return { int: digits + "0".repeat(point - digits.length), frac: "" };
  return { int: digits.slice(0, point), frac: digits.slice(point) };
}

/**
 * Show x to one decimal (ADR-TEMPC-FEAT-1-3): snap to 15 significant digits, round half away from
 * zero on the decimal value, never show -0.0, never use exponent notation.
 */
export function format(x: number): string {
  const { int, frac } = plainDecimal(Math.abs(x));
  const padded = frac.padEnd(2, "0");
  let tenths = BigInt(int + padded.charAt(0));
  if (padded.charAt(1) >= "5") tenths += 1n;
  const s = tenths.toString().padStart(2, "0");
  const text = `${s.slice(0, -1)}.${s.slice(-1)}`;
  return x < 0 && tenths !== 0n ? `-${text}` : text;
}
