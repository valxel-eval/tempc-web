// Fails when the page's HTML, JS and CSS together exceed 150 KB gzipped (NFR-2).
// Usage: node scripts/size-gate.mjs [distDir] [limitBytes]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

export const LIMIT_BYTES = 150 * 1024;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** @returns {{total: number, files: {file: string, bytes: number}[]}} gzipped sizes of html, js and css */
export function measure(dist) {
  const files = (existsSync(dist) ? walk(dist) : [])
    .filter((f) => /\.(html|js|css)$/.test(f))
    .map((f) => ({ file: f.slice(dist.length + 1), bytes: gzipSync(readFileSync(f)).length }));
  return { total: files.reduce((n, f) => n + f.bytes, 0), files };
}

/** @returns {string[]} the problems found; empty when within the limit */
export function check(dist, limit = LIMIT_BYTES) {
  const { total, files } = measure(dist);
  if (files.length === 0) return [`no html, js or css files found in ${dist}`];
  return total > limit ? [`gzipped html+js+css is ${total} bytes, over the ${limit} byte limit`] : [];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = resolve(process.argv[2] ?? "dist");
  const limit = Number(process.argv[3] ?? LIMIT_BYTES);
  const problems = check(dist, limit);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(`Size gate passed: ${measure(dist).total} bytes gzipped (limit ${limit}).`);
}
