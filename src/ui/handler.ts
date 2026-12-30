import { cToF, fToC, format, parse } from "../convert";
import type { Scale } from "../convert";

export const MSG_NOT_A_NUMBER = "Enter a number";
export const MSG_BELOW_ZERO = "Below absolute zero";

export interface FieldResult {
  /** What the other field shows: empty when there is no valid number. */
  other: string;
  /** Message under the field being edited: empty for none. */
  message: string;
}

/** Convert what the person typed in the `scale` field. Never throws (BR-TEMPC-FEAT-1-6). */
export function convertInput(text: string, scale: Scale): FieldResult {
  try {
    const parsed = parse(text, scale);
    if (parsed.kind === "empty") return { other: "", message: "" };
    if (parsed.kind === "invalid") {
      return { other: "", message: parsed.reason === "below-zero" ? MSG_BELOW_ZERO : MSG_NOT_A_NUMBER };
    }
    const converted = scale === "C" ? cToF(parsed.value) : fToC(parsed.value);
    return { other: format(converted), message: "" };
  } catch {
    return { other: "", message: MSG_NOT_A_NUMBER };
  }
}
