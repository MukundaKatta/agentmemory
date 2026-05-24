// Visible retrieval demo.
//
// Five-turn mock agent conversation. On each turn we print:
//   - the user turn
//   - the RETRIEVED block (every event id, timestamp, and similarity score)
//   - the mock LLM reply (echoes the retrieved context, so you can see exactly
//     what made it into the prompt)
//   - the retrieval latency
//
// On turn 3 the user asks the agent to forget one specific event.
// On turn 4 we re-query and prove the forgotten event does NOT come back.
//
// Run:
//   node examples/visible_retrieval_demo.js
//
// No API key required. No network. The "LLM" here is a local function that
// echoes the trace so the output is byte-accurate to the retrieval.

import { EpisodicStore, OnDemandSummarizer } from "../src/index.js";

// ---------- 1. Mock embedder ----------
//
// 8-dim hand-built vectors. Enough to demonstrate cosine retrieval without
// pulling in a real embedding model. Each axis is a coarse topic.
//
// axes: [db, postgres, mongo, redis, cache, security, deploy, billing]

const TOPIC_VECS = {
  postgres: [1, 1, 0, 0, 0, 0, 0, 0],
  mongo: [1, 0, 1, 0, 0, 0, 0, 0],
  redis: [1, 0, 0, 1, 1, 0, 0, 0],
  cache: [0, 0, 0, 1, 1, 0, 0, 0],
  security: [0, 0, 0, 0, 0, 1, 0, 0],
  deploy: [0, 0, 0, 0, 0, 0, 1, 0],
  billing: [0, 0, 0, 0, 0, 0, 0, 1],
  database: [1, 0, 0, 0, 0, 0, 0, 0],
};

function mockEmbed(text) {
  const out = [0, 0, 0, 0, 0, 0, 0, 0];
  const t = text.toLowerCase();
  for (const [topic, vec] of Object.entries(TOPIC_VECS)) {
    if (t.includes(topic)) {
      for (let i = 0; i < out.length; i++) out[i] += vec[i];
    }
  }
  // Normalize so cosine scores are comparable.
  const norm = Math.sqrt(out.reduce((s, x) => s + x * x, 0));
  return norm === 0 ? out : out.map((x) => x / norm);
}

// ---------- 2. Mock LLM that echoes the trace ----------

async function echoLLM(prompt) {
  // Pull just the EVENTS block out of the prompt to keep the printed output
  // tight. The full prompt is already shown via trace.prompt if the caller
  // wants to inspect it.
  const m = prompt.match(/EVENTS \(most-relevant first\):\n([\s\S]*?)\n\nSUMMARY:/);
  if (!m) return "(no events retrieved)";
  const eventLines = m[1].split("\n").filter(Boolean);
  return `Echo of ${eventLines.length} retrieved event(s): ${eventLines
    .map((line) => line.replace(/^\[\d+\] /, "").slice(0, 80))
    .join(" | ")}`;
}

// ---------- 3. Set up store + summarizer ----------

const store = new EpisodicStore({ embedder: mockEmbed });
const summarizer = new OnDemandSummarizer({ llm: echoLLM, maxTokens: 200 });
const SESSION = "demo-session";

// Helper: print a retrieved block with timestamps and scores.
function printRetrieved(hits, header) {
  console.log(`\n  RETRIEVED (${header}) [${hits.length} item(s)]:`);
  if (hits.length === 0) {
    console.log("    (nothing matched)");
    return;
  }
  for (const e of hits) {
    const when = new Date(e.ts).toISOString().replace(/\.\d{3}Z$/, "Z");
    const score = e.score.toFixed(3);
    console.log(`    - ${e.id}  ts=${when}  score=${score}  "${e.text}"`);
  }
}

// Helper: time a retrieval. Returns { hits, ms }.
async function timedRetrieve(query, opts) {
  const t0 = performance.now();
  const hits = await store.retrieve(query, opts);
  const ms = performance.now() - t0;
  return { hits, ms };
}

// ---------- 4. Pre-seed a small backlog so the agent has something to recall ----------

const SEED_TS_BASE = Date.parse("2026-05-20T09:00:00Z");
async function seed(offsetMin, text) {
  await store.append({
    sessionId: SESSION,
    ts: SEED_TS_BASE + offsetMin * 60_000,
    kind: "user_message",
    text,
  });
}
await seed(0, "I prefer Postgres for the new project, skip Mongo.");
await seed(15, "Use Redis as the cache layer with a 5 minute TTL.");
await seed(45, "Security review must happen before deploy.");
await seed(120, "Billing column should round to two decimal places.");
await seed(180, "Deploy window is Tuesdays 10am Pacific.");

console.log("================================================================");
console.log("agentmemory visible retrieval demo");
console.log("================================================================");
console.log(`Seeded ${store.size} past events into the store.\n`);

// ---------- 5. Five-turn agent loop ----------

let coldRetrievalMs = null;
let warmRetrievalMs = null;

async function turn(turnNum, userText, retrievalQuery) {
  console.log("----------------------------------------------------------------");
  console.log(`TURN ${turnNum}`);
  console.log(`USER: ${userText}`);

  const { hits, ms } = await timedRetrieve(retrievalQuery, {
    sessionId: SESSION,
    topK: 3,
  });
  if (turnNum === 1) coldRetrievalMs = ms;
  if (turnNum === 2) warmRetrievalMs = ms;
  printRetrieved(hits, `query="${retrievalQuery}"`);
  console.log(`  RETRIEVAL LATENCY: ${ms.toFixed(2)} ms`);

  if (hits.length > 0) {
    const { summary, trace } = await summarizer.summarize(hits, retrievalQuery);
    console.log(`\n  SUMMARY trace.eventIds: [${trace.eventIds.join(", ")}]`);
    console.log(`  AGENT (mock LLM echo): ${summary}`);
  } else {
    console.log("\n  AGENT (mock LLM echo): (no memory to use)");
  }

  // Persist the user turn so subsequent turns see it.
  await store.append({
    sessionId: SESSION,
    kind: "user_message",
    text: userText,
  });
}

// Turn 1: cold-start retrieval (no prior caching, store walked fresh).
await turn(1, "Which database did we pick again?", "database choice for the project");

// Turn 2: warm retrieval against same store.
await turn(2, "And what was the caching layer plan?", "cache layer plan with Redis");

// Turn 3: user asks to forget the Redis caching note.
console.log("----------------------------------------------------------------");
console.log("TURN 3 (forget request)");
const cacheHits = await store.retrieve("cache layer Redis", {
  sessionId: SESSION,
  topK: 1,
});
const toForget = cacheHits[0];
console.log(`USER: Forget the cache-layer note (event ${toForget.id}).`);
const deleted = store.deleteEvent(toForget.id);
console.log(`  forget(${toForget.id}) => ${deleted}`);
console.log("  (Real delete: no tombstone, no derived artifact.)");

// Turn 4: re-query the same cache topic. The forgotten event must NOT come back.
console.log("----------------------------------------------------------------");
console.log("TURN 4 (reversibility check)");
console.log("USER: Remind me of the cache plan.");
const { hits: postForget, ms: postMs } = await timedRetrieve(
  "cache layer plan with Redis",
  { sessionId: SESSION, topK: 3 },
);
printRetrieved(postForget, "after forget");
console.log(`  RETRIEVAL LATENCY: ${postMs.toFixed(2)} ms`);
const stillThere = postForget.some((e) => e.id === toForget.id);
console.log(`\n  Forgotten event ${toForget.id} re-appeared? ${stillThere}`);
if (stillThere) {
  throw new Error("Demo broken: forgotten event came back.");
}

// Turn 5: a brand new topic, just to show the loop keeps working.
await turn(5, "When is the deploy window again?", "deploy window time");

// ---------- 6. Latency tax summary ----------

console.log("================================================================");
console.log("Cold-start vs warm-start retrieval latency");
console.log("================================================================");
console.log(`  Turn 1 (cold) : ${coldRetrievalMs.toFixed(2)} ms`);
console.log(`  Turn 2 (warm) : ${warmRetrievalMs.toFixed(2)} ms`);
console.log(
  "\nIn-memory store keeps the tax tiny. In production the tax is dominated by",
);
console.log(
  "the embedder + DB roundtrip and lives in the 200ms-2s band documented in the README.",
);
console.log(
  "Pull-model is honest about that cost. Background consolidation hides it.",
);
console.log("================================================================\n");
