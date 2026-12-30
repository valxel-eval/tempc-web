import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          globals: true,
          setupFiles: ["src/test-setup.ts"],
          include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.pact.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          // Consumer contract tests: they write pacts/*.json for the provider to verify.
          name: "contract",
          environment: "node",
          globals: true,
          include: ["src/**/*.pact.test.ts"],
          testTimeout: 30_000,
        },
      },
      {
        // The static server's config against a real nginx (needs `nginx` on PATH or NGINX_BIN).
        extends: true,
        test: {
          name: "container",
          environment: "node",
          include: ["tests/container/**/*.test.ts"],
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
    reporters: ["default", "junit"],
    outputFile: { junit: "reports/junit.xml" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/main.tsx", "src/test-setup.ts", "src/vite-env.d.ts"],
      reporter: ["text", "json-summary", "lcov"],
      reportsDirectory: "coverage",
      // The platform's floor; products may raise it (see <product>-governance/product.yaml quality.unit).
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
