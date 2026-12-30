// Container tests for the static server (nginx/nginx.conf, nginx/security-headers.conf).
// They start a real nginx with the repo's config, pointed at a temp docroot and a temp log, so the
// headers and log lines checked are the ones the image sends. Needs an nginx binary: `nginx` on
// PATH, or NGINX_BIN. With none, the suite fails; it never skips.
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { SECURITY_HEADERS } from "../security-headers";

const repo = resolve(__dirname, "../..");
const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";
const VALID_TRACEPARENT = `00-${TRACE_ID}-00f067aa0ba902b7-01`;

let dir: string;
let port: number;
let proc: ChildProcess | undefined;
let logFile: string;

function freePort(): Promise<number> {
  return new Promise((ok, fail) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const p = (s.address() as { port: number }).port;
      s.close(() => {
        ok(p);
      });
    });
    s.on("error", fail);
  });
}

type Reply = { status: number; headers: http.IncomingHttpHeaders; body: string };

function request(method: string, path: string, headers: Record<string, string> = {}): Promise<Reply> {
  return new Promise((ok, fail) => {
    const req = http.request({ host: "127.0.0.1", port, method, path, headers }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c: string) => {
        body += c;
      });
      res.on("end", () => {
        ok({ status: res.statusCode ?? 0, headers: res.headers, body });
      });
    });
    req.on("error", fail);
    req.end();
  });
}

type LogLine = Record<string, unknown>;

async function logLines(count: number): Promise<LogLine[]> {
  for (let i = 0; i < 100; i++) {
    const lines = readFileSync(logFile, "utf8").split("\n").filter(Boolean);
    if (lines.length >= count) return lines.map((l) => JSON.parse(l) as LogLine);
    await new Promise((r) => {
      setTimeout(r, 50);
    });
  }
  throw new Error(`expected ${String(count)} log lines`);
}

function expectSecurityHeaders(r: Reply) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(r.headers[name], name).toBe(value);
  expect(r.headers["set-cookie"]).toBeUndefined();
}

beforeAll(async () => {
  const bin = process.env.NGINX_BIN || "nginx";
  const found = spawnSync(bin, ["-v"]);
  if (found.error)
    throw new Error(`no nginx binary ("${bin}"): install nginx or set NGINX_BIN. ${found.error.message}`);

  dir = mkdtempSync(join(tmpdir(), "tempc-nginx-"));
  port = await freePort();
  logFile = join(dir, "access.log");
  const html = join(dir, "html");
  mkdirSync(join(html, "assets"), { recursive: true });
  writeFileSync(join(html, "index.html"), "<!doctype html><title>t</title>");
  writeFileSync(join(html, "assets", "app.js"), "// js");
  writeFileSync(logFile, "");

  const site = readFileSync(join(repo, "nginx/nginx.conf"), "utf8")
    .replaceAll("/etc/nginx/snippets/security-headers.conf", join(repo, "nginx/security-headers.conf"))
    .replaceAll("/usr/share/nginx/html", html)
    .replaceAll("/var/log/nginx/access.log", logFile)
    .replace("listen 8080;", `listen 127.0.0.1:${String(port)};`);
  writeFileSync(join(dir, "site.conf"), site);
  writeFileSync(
    join(dir, "main.conf"),
    `pid ${dir}/nginx.pid;
error_log ${dir}/error.log;
daemon off;
events {}
http {
  types { text/html html; application/javascript js; }
  default_type application/octet-stream;
  client_body_temp_path ${dir}/body;
  proxy_temp_path ${dir}/proxy;
  fastcgi_temp_path ${dir}/fcgi;
  uwsgi_temp_path ${dir}/uwsgi;
  scgi_temp_path ${dir}/scgi;
  include ${dir}/site.conf;
}
`,
  );
  const test = spawnSync(bin, ["-t", "-c", join(dir, "main.conf"), "-p", dir]);
  if (test.status !== 0) throw new Error(`nginx -t failed: ${test.stderr.toString()}`);
  proc = spawn(bin, ["-c", join(dir, "main.conf"), "-p", dir], { stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    try {
      await request("GET", "/healthz");
      break;
    } catch {
      await new Promise((r) => {
        setTimeout(r, 50);
      });
    }
  }
  writeFileSync(logFile, ""); // the readiness probe's lines don't count (healthz is unlogged anyway)
});

afterAll(() => {
  proc?.kill("SIGTERM");
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("[AC-28] security headers", () => {
  test("ac28_security_headers_and_no_cookie", async () => {
    for (const path of ["/", "/index.html", "/assets/app.js"]) {
      const r = await request("GET", path);
      expect(r.status, path).toBe(200);
      expectSecurityHeaders(r);
    }
  });

  test("write_methods_to_root_refused_with_405", async () => {
    for (const method of ["POST", "PUT", "DELETE"]) {
      const r = await request(method, "/");
      expect(r.status, method).toBe(405);
      expectSecurityHeaders(r);
    }
  });
});

describe("the page is one document", () => {
  test("root_serves_the_page_and_other_paths_are_404", async () => {
    for (const path of ["/", "/index.html", "/?a=b"]) {
      const r = await request("GET", path);
      expect(r.status, path).toBe(200);
      expect(r.headers["content-type"], path).toBe("text/html");
      expect(r.headers["cache-control"], path).toBe("no-cache");
      expect(r.body, path).toContain("<title>t</title>");
    }
    for (const path of [
      "/some/page",
      "/assets/",
      "/otlp/v1/traces",
      "/sentry.json",
      "/ofrep/v1/evaluate/flags",
    ]) {
      expect((await request("GET", path)).status, path).toBe(404);
    }
  });
});

describe("[NFR-6] headers on every status", () => {
  test("nfr6_headers_on_every_status_including_404", async () => {
    const missing = await request("GET", "/no-such-page");
    expect(missing.status).toBe(404);
    expectSecurityHeaders(missing);
    const missingAsset = await request("GET", "/assets/nope.js");
    expect(missingAsset.status).toBe(404);
    expectSecurityHeaders(missingAsset);
    expectSecurityHeaders(await request("POST", "/no-such-page"));
  });
});

describe("[AC-29] JSON access log with the caller's trace id", () => {
  test("ac29_json_log_line_with_trace_id", async () => {
    writeFileSync(logFile, "");
    await request("GET", "/", { traceparent: VALID_TRACEPARENT });
    const lines = await logLines(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      "http.request.method": "GET",
      route: "app",
      "http.response.status_code": 200,
      trace_id: TRACE_ID,
    });
    expect(lines[0]["trace.parent"]).toBe(VALID_TRACEPARENT);
    expect(typeof lines[0]["event.duration_s"]).toBe("number");
    expect(lines[0]).not.toHaveProperty("http.request.path");
    expect(Object.keys(lines[0]).join()).not.toMatch(/addr|user_agent|client/);
  });

  test("a request without traceparent logs one line with no trace id", async () => {
    writeFileSync(logFile, "");
    await request("GET", "/assets/app.js");
    const lines = await logLines(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ route: "assets", trace_id: "" });
  });

  test("malformed_traceparent_logged_without_trace_id", async () => {
    writeFileSync(logFile, "");
    const bad = [
      "garbage",
      `01-${TRACE_ID}-00f067aa0ba902b7-01`,
      `00-${TRACE_ID.toUpperCase()}-00f067aa0ba902b7-01`,
      `00-${TRACE_ID}-00f067aa0ba902b7-01-extra`,
      `00-${TRACE_ID}-00f067aa0ba902b7-01"},{"injected":"1`,
    ];
    for (const tp of bad) await request("GET", "/", { traceparent: tp });
    const lines = await logLines(bad.length);
    expect(lines).toHaveLength(bad.length); // every line parsed as JSON, none split or injected
    for (const l of lines) {
      expect(l.trace_id).toBe("");
      expect(l).not.toHaveProperty("injected");
    }
  });

  test("nfr7_json_log_line_carries_trace_id", async () => {
    writeFileSync(logFile, "");
    const calls: Array<[string, string]> = [
      ["GET", "/"],
      ["GET", "/assets/app.js"],
      ["GET", "/no-such-page"],
      ["POST", "/"],
    ];
    for (const [m, p] of calls) await request(m, p, { traceparent: VALID_TRACEPARENT });
    const lines = await logLines(calls.length);
    expect(lines).toHaveLength(calls.length);
    expect(lines.map((l) => l["http.response.status_code"])).toEqual([200, 200, 404, 405]);
    for (const l of lines) expect(l.trace_id).toBe(TRACE_ID);
  });
});
