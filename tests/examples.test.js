// Smoke tests for the runnable examples. These run end-to-end with no
// network and no API key, and verify the key honesty properties of each
// demo so that future refactors can break them loudly.

import { test } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

function runNode(rel) {
  const r = spawnSync("node", [rel], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 15_000,
  });
  if (r.status !== 0) {
    throw new Error(
      `node ${rel} failed (status ${r.status}):\nstderr=${r.stderr}\nstdout=${r.stdout}`,
    );
  }
  return r.stdout;
}

test("example: visible_retrieval_demo prints retrieved blocks and proves forget()", () => {
  const out = runNode("examples/visible_retrieval_demo.js");
  // Sanity: header and seeded count are present.
  assert.match(out, /visible retrieval demo/);
  assert.match(out, /Seeded 5 past events/);
  // Each turn that ran should have printed a RETRIEVED block.
  const retrievedCount = (out.match(/RETRIEVED \(/g) || []).length;
  assert.ok(
    retrievedCount >= 4,
    `expected >=4 RETRIEVED blocks, got ${retrievedCount}`,
  );
  // The forget round-trip must show false (the deleted event did not return).
  assert.match(out, /Forgotten event e_\w+ re-appeared\? false/);
  // The latency tax section must be reached.
  assert.match(out, /Cold-start vs warm-start retrieval latency/);
});

test("example: vs_background_consolidator proves the three sham failure modes", () => {
  const out = runNode("examples/vs_background_consolidator.js");
  // (a) sham forget cannot delete what is already baked.
  assert.match(out, /summary still contains "skip Mongo": true/);
  // agentmemory does the real delete.
  assert.match(out, /any event still mentions "skip Mongo": false/);
  // (b) sham retrieval is opaque (no event ids).
  assert.match(out, /eventIds = null/);
  // agentmemory retrieval shows ids, timestamps, and scores.
  assert.match(out, /id=e_\d+ ts=20\d\d-\d\d-\d\dT/);
  // (c) byte accuracy guarantee.
  assert.match(out, /agentmemory returned that exact string\? true/);
});
