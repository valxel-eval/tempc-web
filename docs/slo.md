# SLOs for the static server (VX-8, ADR-TEMPC-FEAT-1-2)

Availability tier 3. Measured from the nginx JSON access log (`nginx/nginx.conf`) over 28 days.

| SLO          | Target                                                             | Measured from               |
| ------------ | ------------------------------------------------------------------ | --------------------------- |
| Availability | 99.5% of requests for the page's files return a non-5xx status     | `http.response.status_code` |
| Latency      | p95 of `event.duration_s` (nginx `$request_time`) is 0.1 s or less | `event.duration_s`          |

Each request writes one JSON line. `trace_id` holds the caller's W3C trace id when `traceparent` is
well formed, and is empty otherwise. No spans are emitted: the server calls nothing, so the trace id
in the log line is the whole trace record. The log holds no client address, path, query or
user-agent.

`/healthz` is not logged and not counted.
