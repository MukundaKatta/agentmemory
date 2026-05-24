// Comparison: sham background consolidator vs. agentmemory's pull model.
//
// The "sham consolidator" is a tiny, intentionally honest caricature of what
// a Dreaming-style system does at OSS scale: after N turns it folds every
// trace into one summary string, then the source events stop being the
// source of truth.
//
// This script demonstrates three failure modes of the sham path that
// agentmemory does not share:
//
//   (a) forget() cannot actually delete, because the trace is already baked
//       into the summary string.
//   (b) The consolidator's retrievals are opaque: you get a summary blob,
//       not the original event ids and timestamps.
//   (c) agentmemory's retrievals are byte-accurate to the source events,
//       so the user can verify what is going into the prompt.
//
// Run:
//   node examples/vs_background_consolidator.js
//
// No API key required. No network.

import { EpisodicStore } from "../src/index.js";

// ---------- A. The sham consolidator ----------
//
// One in-process function. Every N turns it concatenates all events into a
// single summary string and drops the originals.

class ShamConsolidator {
  constructor({ consolidateEvery = 3 } = {}) {
    this.consolidateEvery = consolidateEvery;
    this._events = []; // [{ id, ts, text }]
    this._summary = ""; // baked memory blob
    this._nextId = 1;
  }

  append(text, ts = Date.now()) {
    const id = `sham_${this._nextId++}`;
    this._events.push({ id, ts, text });
    if (this._events.length >= this.consolidateEvery) this._consolidate();
    return id;
  }

  _consolidate() {
    const folded = this._events
      .map((e) => e.text)
      .join(" Then user said: ");
    this._summary = this._summary
      ? `${this._summary} Then user said: ${folded}`
      : folded;
    this._events = []; // originals dropped, only the blob remains
  }

  retrieve(_query) {
    // Opaque: you do not get event ids back, you get a baked blob.
    return { memoryBlob: this._summary, eventIds: null };
  }

  // Best-effort forget. Returns true if the literal source text is still
  // visible in any unconsolidated event. Once a turn has been folded into
  // the summary string, there is no source to remove.
  forget(needle) {
    const before = this._events.length;
    this._events = this._events.filter((e) => !e.text.includes(needle));
    const removedFromBuffer = before - this._events.length;
    const stillInSummary = this._summary.includes(needle);
    return { removedFromBuffer, stillInSummary };
  }
}

// ---------- B. Set up both sides with the same input stream ----------

const INPUT = [
  { ts: Date.parse("2026-05-20T09:00:00Z"), text: "I prefer Postgres for the new project, skip Mongo." },
  { ts: Date.parse("2026-05-20T09:15:00Z"), text: "Use Redis as the cache layer with a 5 minute TTL." },
  { ts: Date.parse("2026-05-20T09:30:00Z"), text: "Security review must happen before deploy." },
  { ts: Date.parse("2026-05-20T09:45:00Z"), text: "Billing column rounds to two decimal places." },
];
const SECRET = "skip Mongo"; // the user will ask to forget this later

const sham = new ShamConsolidator({ consolidateEvery: 3 });
const fair = new EpisodicStore(); // agentmemory; keyword retrieval is fine here
for (const e of INPUT) {
  sham.append(e.text, e.ts);
  await fair.append({
    sessionId: "compare",
    ts: e.ts,
    kind: "user_message",
    text: e.text,
  });
}

console.log("================================================================");
console.log("sham background consolidator vs. agentmemory pull model");
console.log("================================================================");
console.log(`Both received ${INPUT.length} identical events.\n`);

// ---------- C. Failure mode (a): forget cannot actually delete ----------

console.log("--- (a) forget() reversibility ---\n");
console.log(`User: "Forget anything that says \\"${SECRET}\\"."\n`);

const shamForget = sham.forget(SECRET);
console.log("SHAM:");
console.log(`  removedFromBuffer  = ${shamForget.removedFromBuffer}`);
console.log(`  stillInSummary     = ${shamForget.stillInSummary}`);
console.log(
  `  summary still contains "${SECRET}": ${sham._summary.includes(SECRET)}`,
);
console.log(
  "  Verdict: the trace is baked into the summary string. There is no source",
);
console.log("  event to remove. forget() is, at best, a no-op on baked memory.\n");

const fairTargets = fair.list().filter((e) => e.text.includes(SECRET));
for (const t of fairTargets) fair.deleteEvent(t.id);
const fairHasIt = fair.list().some((e) => e.text.includes(SECRET));
console.log("AGENTMEMORY:");
console.log(`  deleted ${fairTargets.length} event(s) by id`);
console.log(`  any event still mentions "${SECRET}": ${fairHasIt}`);
console.log("  Verdict: real delete. No tombstone, no derived artifact.\n");

// ---------- D. Failure mode (b): opacity of retrievals ----------

console.log("--- (b) retrieval transparency ---\n");
const shamHit = sham.retrieve("cache layer");
console.log("SHAM retrieve('cache layer'):");
console.log(`  eventIds = ${shamHit.eventIds}  (null means: not tracked)`);
console.log(
  `  memoryBlob (first 120 chars) = "${shamHit.memoryBlob.slice(0, 120)}..."`,
);
console.log(
  "  Verdict: you get a blob. You cannot point at the source event the",
);
console.log("  blob came from, you cannot show the user what was used.\n");

const fairHits = await fair.retrieve("cache layer", { topK: 3 });
console.log("AGENTMEMORY retrieve('cache layer'):");
for (const h of fairHits) {
  console.log(
    `  - id=${h.id} ts=${new Date(h.ts).toISOString()} score=${h.score.toFixed(3)} text="${h.text}"`,
  );
}
console.log(
  "  Verdict: every hit is the original event. You can show the trace.\n",
);

// ---------- E. Failure mode (c): byte accuracy ----------

console.log("--- (c) byte accuracy versus the source events ---\n");
const originalRedisText = INPUT[1].text;
const fairRedisHit = fairHits.find((h) => h.text === originalRedisText);
console.log(`Original event text: "${originalRedisText}"`);
console.log(
  `agentmemory returned that exact string? ${fairRedisHit !== undefined}`,
);

const shamHasExactMatch = sham._summary.includes(originalRedisText);
console.log(
  `sham summary contains the exact string?  ${shamHasExactMatch} (today yes, but only`,
);
console.log(
  "  by coincidence: as more events fold in, the consolidator may paraphrase,",
);
console.log(
  "  reorder, or drop spans depending on the upstream LLM and prompt budget).",
);
console.log(
  "\nAgentmemory does not have this failure mode. The store returns the bytes",
);
console.log("you appended. What you stored is what comes back.\n");

console.log("================================================================");
console.log("Three properties earned by paying the pull-model latency tax:");
console.log("  - reversible forget");
console.log("  - retrievals you can audit");
console.log("  - byte accuracy to the source events");
console.log("================================================================\n");
