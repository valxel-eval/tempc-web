# TEMPC-FEAT-1 TASK-8: Temperature converter page, live on dev and staging

Adds three CI gate scripts and their tests. Flags: none. Audit records: none. Event types: none. No endpoints, tokens or writes (static files only, ADR-TEMPC-2).

- `scripts/size-gate.mjs` (`npm run check:size`): fails when the gzipped HTML, JS and CSS in `dist` total more than 150 KB (NFR-2).
- `scripts/check-coverage.mjs` (`npm run check:coverage`): reads `coverage/coverage-summary.json` and fails when line coverage is below 90% (NFR-8, VX-11). The vitest thresholds of 90% already existed, so this is an explicit check on top of them.
- `scripts/check-ac-mapping.mjs` (`npm run check:acs`): fails when an AC id in `docs/acceptance-criteria.txt` (AC-1 to AC-31) appears in no `it`, `test` or `describe` title under `src` or `tests` (NFR-9, VX-5).
- Tests: TC-48 `size_gate_fails_above_150kb_gzip`, TC-54 `coverage_below_90_fails_check` and TC-55 `script_fails_when_ac_id_has_no_test`, plus edge cases for each script.
- Test run: `npm test` passed, 30 of 30 unit tests in 7 files, with coverage thresholds met. `lint`, `format:check`, `typecheck` and `build` are clean. On the real build, `check:size` gave 69 KB gzipped and `check:coverage` passed.
- `check:acs` fails on the current repo, which is expected until the other tasks tag their tests.
