# Bright Data Web Data UNLOCKED Hackathon — lablab.ai submission prep

**Event URL:** https://lablab.ai/ai-hackathons/brightdata-ai-agents-web-data-hackathon
**Mode:** Remote (per user decision 2026-05-24)
**Project:** birddog — audited Bright Data egress for AI scraping agents

## Window

| | |
|---|---|
| Kickoff + $250 credits drop | 2026-05-25 |
| Build phase | 2026-05-25 → 2026-05-30 |
| Demos / submission deadline | 2026-05-31 |

## Prize pool

$5,000 cash + Bright Data AI Startup Program opportunities. Onsite-only Amazon
gift cards (skip; we are remote).

## What's already built

- **birddog v0.2.0 on PyPI** — `pip install birddog`
- **GitHub:** MukundaKatta/birddog (Apache 2.0)
- **Real Bright Data Web Unlocker integration:** `httpx.Client(proxy=...)` against
  `brd.superproxy.io:33335` with `brd-customer-...-zone-web_unlocker` creds.
  `FetchResult.via_brightdata` flag records routing.
- **Two example flows:**
  - `examples/scrape_demo.py` — offline mock, runs without credits
  - `examples/watchdog_agent.py` — real-proxy price tracker
    (gated by `BIRDDOG_USE_BRIGHTDATA=1` env)
- **Audit log:** JSONL with one line per fetch (url, host, status, bytes, ms, error)
- **Streamlit dashboard:** per-host bytes, denials, p50 latency
- **Optional Merkle attestation** via mantle-agent-attest sidecar

## What needs to ship before May 31

### 1. Register on lablab + claim $250 credits (May 25)

- Lablab event page → Register → fill screening form (memory:
  `reference_lablab_hackathon_flow.md` for the 2 consent checkboxes pattern)
- Claim $250 Bright Data credits at kickoff (Day 1)

### 2. Record a real Web Unlocker run against bot-blocked sites

Pick 2–3 sites known to block default scrapers:
- Amazon product page
- LinkedIn search result
- A SERP page via Bright Data SERP API (for two-product depth)

Run with `BIRDDOG_USE_BRIGHTDATA=1`, save the resulting
`runs/hackathon-demo.jsonl`. Commit to the repo.

### 3. Add one SERP API integration (two-product depth)

- Modify `examples/watchdog_agent.py` to:
  - Discover URLs via Bright Data SERP API
  - Fetch each via Web Unlocker
  - Audit log captures both calls

Two-product use strengthens "integration depth" scoring.

### 4. Deploy Streamlit dashboard

- Cloud Run is the proven pattern (ragvitals deployed at
  `geminilens-vertex-3010.us-central1.run.app`).
- `app.py` + `Dockerfile` + `.dockerignore` already written
  (2026-05-24).
- Deploy command (once approved):

  ```bash
  cd /Users/ubl/birddog
  gcloud config set project geminilens-vertex-3010
  gcloud builds submit --tag gcr.io/geminilens-vertex-3010/birddog-demo
  gcloud run deploy birddog-demo \
    --image gcr.io/geminilens-vertex-3010/birddog-demo \
    --region us-central1 \
    --platform managed \
    --allow-unauthenticated \
    --port 8080
  ```

### 5. Record 2-min Loom / YouTube unlisted

Storyboard:
1. Problem: agents burn Bright Data quota
2. Solution: birddog leash (allowlist + rate limit + audit)
3. Live demo: agent hits blocked Amazon, Web Unlocker bypasses,
   dashboard shows the fetch + audit row
4. Bonus: SERP-then-Unlock chain

### 6. Create lablab team page

- Title: birddog — audited Bright Data egress for AI scraping agents
- Description: lift from README.md
- Code repo: https://github.com/MukundaKatta/birddog
- PyPI: https://pypi.org/project/birddog/
- Hosted demo: pinned after Cloud Run deploy
- Video: pinned after upload

## Pitch angle

birddog is **the missing audit layer for Bright Data agents.** Fits the
"production-ready infrastructure" theme cleanly — judges see real PyPI
distribution, real proxy integration, real audit format, not just a
demo.

## Status

- **Status:** scouted + deployment artifacts ready
- **Next blocker:** lablab registration opens May 25
- **Owner:** Mukunda Katta
