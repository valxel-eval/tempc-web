# Staging sign-off (AC-30, AC-31, ADR-TEMPC-FEAT-1-5)

Staging is reachable only on the home network, so GitHub's runners cannot open it and the
post-deploy workflow's staging run is not a gate. The operator runs the same Playwright suites
(reference, accessibility and privacy) from inside the network.

## Run

```bash
npm ci
npx playwright install chromium
BASE_URL=https://<staging-url> npm run e2e:staging
```

With `BASE_URL` set, `playwright.config.ts` starts no local server and tests the given URL.
Attach the result (`reports/e2e-junit.xml`) to the sign-off. A failure blocks sign-off.

## Also confirm (AC-31)

- `openchoreo/workflow.yaml` promotes only dev to staging. In OpenChoreo, check the component's
  pipeline has no production environment. Production waits for G6 (VX-1, VX-3).
