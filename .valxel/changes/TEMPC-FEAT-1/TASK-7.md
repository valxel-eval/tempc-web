# TEMPC-FEAT-1 TASK-7: Temperature converter page, live on dev and staging

Adds Playwright tests that prove the page works offline and makes no requests, cookies or storage after load. It also adds a pasted-markup test and a lint fence against HTML-injection APIs in src. No app code changed. Flags: none (the template flag client is removed). Audit records: none (data class general, ADR-TEMPC-2). Event types: none. Authorization: the page is static and anonymous, with no endpoints that write and no per-record checks, so there is no refused-caller case to test (ADR-TEMPC-2).

- tests/e2e/offline.spec.ts: `ac20_converts_when_offline` (TC-31). After load it goes offline, then 37 °C gives 98.6 and 212 °F gives 100.0.
- tests/e2e/privacy.spec.ts, three tests:
  - `ac26_zero_requests_after_load` (TC-38) records requests after load while valid, empty, invalid, below-zero and `1e2` input are typed into both fields, and expects none.
  - `ac27_no_cookies_or_storage` (TC-40) checks `document.cookie`, the context's cookies, localStorage, sessionStorage and `indexedDB.databases()` are all empty.
  - `nfr5_no_requests_cookies_or_storage_after_load` (TC-51) combines both checks.
- tests/e2e/xss.spec.ts: `pasted_markup_creates_no_element` (TC-39). It pastes `<img src=x onerror=alert(1)>` and checks no img element is created and no dialog fires.
- eslint.config.js: bans innerHTML, outerHTML, insertAdjacentHTML, document.write, eval, implied eval and dangerouslySetInnerHTML in src (test files excluded).

Test names carry an `[AC-n]` or `[NFR-5]` prefix like the other specs, so `check:acs` can match them to criteria.

I ran the five new tests against the built preview: 5 passed. Lint, typecheck and format:check are clean. `npm test` passes with 100% line coverage.
