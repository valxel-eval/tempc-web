import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: [".valxel", "dist", "coverage", "reports", "pacts", "playwright-report", "test-results"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strictTypeChecked],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
  {
    // convert is pure logic: no DOM, network or storage (ADR-TEMPC-5).
    files: ["src/convert/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        ...[
          "document",
          "window",
          "navigator",
          "location",
          "fetch",
          "XMLHttpRequest",
          "WebSocket",
          "localStorage",
          "sessionStorage",
          "indexedDB",
          "EventSource",
        ].map((name) => ({
          name,
          message: "src/convert must not use DOM, network or storage APIs.",
        })),
      ],
    },
  },
  {
    // Typed input is only ever written as text (HLD threats: script injection).
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-restricted-properties": [
        "error",
        ...["innerHTML", "outerHTML", "insertAdjacentHTML"].map((property) => ({
          property,
          message: "Write typed input as text, never as markup.",
        })),
        { object: "document", property: "write", message: "document.write is banned." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "dangerouslySetInnerHTML is banned.",
        },
      ],
    },
  },
);
