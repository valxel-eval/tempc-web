# TEMPC-FEAT-1 TASK-10: Temperature converter page, live on dev and staging

TASK-10 (AC-30, AC-31): the staging sign-off now has a documented run, and the pipeline promotes only dev to staging.

- Added `openchoreo/workflow.yaml`, an OpenChoreo DeploymentPipeline whose only promotion path is dev -> staging. It has no production target (VX-3, G6).
- Added an `e2e:staging` script to `package.json`. It exits with code 2 if `BASE_URL` is unset, then runs `playwright test`.
- `playwright.config.ts` already read `BASE_URL` and skipped the local web server when it was set, so I left it unchanged and added tests that pin that behaviour.
- Added `docs/staging-signoff.md`: how the operator runs the reference, accessibility and privacy suites from the home network, and what to confirm for AC-31.
- Added `tests/unit/scripts/staging-config.test.ts`. It contains `playwright_config_uses_base_url_env`, a second test for the local fallback, and AC-30 in the describe title.
- Added `tests/unit/scripts/promotion.test.ts`. It contains `pipeline_has_no_production_target`, with AC-31 in the describe title.
- Flags, audit records and event types used: none. The page has no flags, records or events, and there are no endpoints or authorization checks to add (ADR-TEMPC-2).
- `workload.yaml` is unchanged. Its endpoint is already project-visible.
- The browser sends no token, the app makes no API calls, and there are no writes, so no X-XSRF-TOKEN is involved.
