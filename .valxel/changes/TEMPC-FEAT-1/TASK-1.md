# TEMPC-FEAT-1 TASK-1: Temperature converter page, live on dev and staging

AC-26 groundwork: the template's telemetry, error-reporting and feature-flag SDKs are removed from source, dependencies and lockfile, and a guard script fails if they come back.

- **Removed:** `@openfeature/*`, `@opentelemetry/*`, `@sentry/react` and `@valxel/ui`, together with the code that used them (`flags`, `errors`, `telemetry`, `cohorts`, `events`, the sign-in, API client and chat code, and `App`). `src/main.tsx` is now a bare placeholder page. Dropped the dev proxy for `/api` and `/ofrep` from `vite.config.ts`.
- **Added:** `scripts/check-no-telemetry.mjs` (`npm run check:telemetry`). It exits non-zero if `package.json`, `package-lock.json` or the built `dist/` bundle (including maps) holds a forbidden SDK, or the `/ofrep`, `/otlp` or `/v1/traces` endpoints.
- **Tests:** `tests/unit/scripts/check-no-telemetry.test.ts` includes the planned `guard_fails_when_telemetry_package_present` (TC-37). Added `src/component.test.ts` so coverage stays at 90%.
- **Tooling:** the unit project now also picks up `tests/unit/**`. `tsconfig.node.json` covers `scripts` and `tests` and allows JS.
- **Flags, audit records, events:** none. There is no feature flag, audit record or event type, and the data class is general.
- **Authorization:** all endpoints are anonymous static files with no records or write endpoints (ADR-TEMPC-2), so there is nothing to enforce or refuse in code.
- **Not done:** the CI step is not pushed because the push was rejected (see notes), so the guard doesn't run in CI yet. `nginx.conf`, `docker/30-32` and the CI image checks still reference the removed flag, OTel and Sentry paths.
