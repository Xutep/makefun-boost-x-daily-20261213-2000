// Boost-X entry runner for boost-x-daily-20261213-2000.
// Reads POSTS.json beside this file, checks its shape, and writes a
// deterministic summary plus a byte-for-byte copy into the output folder.
// Standard library only; no network, no clock, no randomness.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : here;
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);

function fail(message: string): never {
  throw new Error(`POSTS.json: ${message}`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail("top level must be an object");
}
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail('"posts" must be an array');
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const pattern = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const rows = posts.map((entry, index) => {
  if (typeof entry !== "string") fail(`posts[${index}] must be a string`);
  const match = pattern.exec(entry.trim());
  if (!match) fail(`posts[${index}] is not an X post address: ${entry}`);
  return { position: index + 1, handle: match[1], statusId: match[2], url: entry.trim() };
});

const handles = [...new Set(rows.map((row) => row.handle.toLowerCase()))];
if (handles.length !== 1) fail("every post must come from one X account");
if (handles[0] === "makefunai") fail("posts must not be @makefunai's own");
const ids = rows.map((row) => row.statusId);
if (new Set(ids).size !== ids.length) fail("post ids must be distinct");

const summary = {
  competition: "boost-x-daily-20261213-2000",
  account: rows[0].handle,
  count: rows.length,
  posts: rows,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw);
writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(`boost-x: ${rows.length} post(s) from @${rows[0].handle} written to ${outDir}`);
