import { useState } from "react";
import type { ChangeEvent } from "react";
import type { Scale } from "../convert";
import { convertInput } from "./handler";

interface State {
  source: Scale;
  text: string;
  other: string;
  message: string;
}

const LABEL: Record<Scale, string> = { C: "Celsius", F: "Fahrenheit" };

export function App() {
  // Only the field being edited holds what was typed; the other always shows its conversion.
  const [state, setState] = useState<State>({ source: "C", text: "", other: "", message: "" });

  const edit = (scale: Scale) => (e: ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    const { other, message } = convertInput(text, scale);
    setState({ source: scale, text, other, message });
  };

  const field = (scale: Scale) => {
    const isSource = state.source === scale;
    const value = isSource ? state.text : state.other;
    const message = isSource ? state.message : "";
    return (
      <div className="field">
        <label htmlFor={`temp-${scale}`}>{LABEL[scale]}</label>
        <input
          id={`temp-${scale}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={16}
          value={value}
          onChange={edit(scale)}
          aria-describedby={`msg-${scale}`}
          aria-invalid={message ? "true" : undefined}
        />
        <p id={`msg-${scale}`} role="status" aria-live="polite" className="message">
          {message}
        </p>
      </div>
    );
  };

  return (
    <main>
      <h1>Temperature Converter</h1>
      {field("C")}
      {field("F")}
    </main>
  );
}
