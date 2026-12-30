# TEMPC-FEAT-1 TASK-6: Temperature converter page, live on dev and staging

TASK-6 adds the accessibility styling and the accessibility e2e suite on top of TASK-5's page. The UI (`App.tsx`, `handler.ts`) is TASK-5's, which merged while I worked. I rebased onto it and kept its markup: labels, `temp-C`/`temp-F` ids, a `role=status` `aria-live=polite` message `msg-C`/`msg-F` linked by `aria-describedby`, and `aria-invalid` toggling.

**Changes**

- `src/ui/app.css`: visible 3px `:focus-visible` outline in #0b57d0, bold labels, 2px #5f6368 input border, a red border on `aria-invalid` inputs, and 14px #b00020 message text. Inputs get `min-height` and `min-width` of 44px. I picked these colours to keep contrast at or above 4.5:1; axe finds no violations at either width.
- `tests/e2e/a11y.spec.ts` (new): the six planned cases, named exactly `ac21_fields_have_visible_labels`, `ac22_keyboard_tab_order_and_focus`, `ac23_axe_clean_and_no_horizontal_scroll`, `ac24_message_announced_and_aria_invalid_toggles`, `ac25_touch_targets_44px` and `nfr4_axe_at_both_widths_and_keyboard_usable`. The AC-24 test covers both fields and both message types.
- `package.json` and the lockfile: `@axe-core/playwright` added as a devDependency. The runtime dependencies are unchanged, still react and react-dom only.

**Results (my runs)**

- `npm test`: 30 passed, line coverage 100%, branches at least 90%.
- `npm run lint`, `typecheck`, `format:check`, `build` and `check:telemetry`: all clean.
- `npx playwright test` against `vite preview`: 26 of 26 passed (a11y, converter, input-rules, perf).

**Flags, audit records and events:** none are used.

**Authorization:** all endpoints are anonymous static files. There are no records, identities, writes or tokens (ADR-TEMPC-2), so there is no refused caller to test.
