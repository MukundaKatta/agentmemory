# Build with Gemini XPRIZE Hackathon

**Registration / submission URL:** https://www.geminixprize.com/
**Press release (source):** https://www.xprize.org/news/xprize-launches-hackathon-with-2-million-prize-pool-backed-by-google

## Window

| | |
|---|---|
| Registration | Open since 2026-05-19 |
| Build period | 2026-05-19 → 2026-08-17 (90 days) |
| Submission deadline | 2026-08-17 |
| Finals competition | 2026-09-25 (in person, Los Angeles) |

## Prize pool — $2,000,000 total

| Award | Amount | Count |
|---|---|---|
| Grand prize | $500,000 | 1 |
| Second place | $200,000 | 1 |
| Third–fifth place | $100,000 | 3 |
| Runner-up | $50,000 | 15 |
| Category prizes | $50,000 | 5 (1 per category) |

## Categories (one per submission)

1. Education & Human Potential
2. Entrepreneurship & Job Creation
3. Small Business Services
4. Money & Financial Access
5. Professional Services

## Required tech stack

Mandatory:
- **Gemini API** (any tier — AI Studio API key or Vertex AI)
- **Google AI Studio**
- **Google Antigravity** (Google's agentic platform)
- **Cloud Run** (deployment)
- **Stitch** (Google's design-to-code AI)
- **Flow** (Google's video-gen AI)

All six must be wired into the solution somewhere. Treat the stack as the constraint, not the value.

## ⚠️ HONEST WARNING — this isn't a demo hackathon

The XPRIZE rules require:

> "Launch a real business, **acquire real users, and generate real revenue** during the 90-day window. Projections alone won't qualify."

This is a **startup competition**, not a code competition. Differs structurally from every other hackathon Mukunda has entered in 2026:

| | Most 2026 hackathons | XPRIZE Build-with-Gemini |
|---|---|---|
| Deliverable | Working demo + repo + video | Functioning business with paying users |
| Eval focus | Technical execution, fit to track | Business viability, AI-native ops, category impact |
| Time horizon | Days to weeks | 90 days |
| Required artifact | GitHub + Cloud Run | Live product, real users, real revenue |
| Solo viability | High | Hard — needs ops, billing, support |

## Judging criteria (equally weighted, 3-way split)

1. **Business viability** — unit economics, retention, growth path
2. **AI-native operations** — how deeply Gemini powers the operational layer
3. **Category impact** — does it actually move the needle on the chosen category

## What Mukunda's existing portfolio fits or doesn't fit

| Existing project | XPRIZE category match | Real-user gap |
|---|---|---|
| `gemini-*-agent` family (ops, eval, data, search, pipeline, etc.) | Professional Services (loose) | None have users; all are demo agents |
| `agent-stack` (six MCP reliability primitives) | Professional Services (developer infra) | Has npm/PyPI installs but no paying users |
| `ragvitals` (RAG drift detection) | Professional Services (developer infra) | Same — library, no users |
| `agentleash` / `birddog` | Professional Services / Small Business Services | Same — libraries |
| `geminilens` | Professional Services | Library — no users |
| `Standup Pulse`, `BookSlot`, `StreakKit`, `FlashFocus`, `HaikuMirror` (MeDo apps) | Education & Human Potential (HaikuMirror/FlashFocus); Small Business Services (BookSlot, Standup Pulse) | Closer fit — these are end-user apps, but no users acquired yet |
| `inbox-agent` | Professional Services | Personal automation, no users |
| `mukunda-ai` portfolio site | n/a — not a product | n/a |

**Closest natural fit:** `BookSlot` (Small Business Services) or `HaikuMirror` (Education & Human Potential), wrapped into a real SaaS with paid signups + Gemini-powered operations. None of the GitHub-only libraries fit XPRIZE without major pivot.

## Strategy options for Mukunda

**Option A — Pick one existing user-facing app, productize it.** Take `BookSlot` (already deployed via MeDo per memory), give it a real billing flow, real onboarding, real customer support, and add Gemini-powered features (e.g., AI scheduling assistant that drafts emails). Target small businesses, get 10-50 paying customers in 90 days. Plausible if Mukunda treats it as full-time-equivalent for 60+ days.

**Option B — Launch a new vertical SaaS on top of agent-stack libs.** E.g., an AI-powered HR onboarding assistant for SMBs that uses `agentvet` + `agentguard` + `agentleash` under the hood. Build, launch, acquire customers. Higher technical leverage, lower domain-fit.

**Option C — Don't enter XPRIZE.** The 90-day "real revenue" bar means this isn't a side project. If Mukunda has day-job constraints (Southwest Airlines contract per memory) and is shipping multiple smaller hackathons monthly, opportunity cost is real.

## Submission preparation checklist (use when ready)

- [ ] Pick category (one of 5)
- [ ] Pick existing project OR start fresh
- [ ] Register at https://www.geminixprize.com/
- [ ] Verify all six required tools are integrated (Gemini, AI Studio, Antigravity, Cloud Run, Stitch, Flow) — Stitch + Flow are likely the gap; investigate what counts as "use" for these
- [ ] Set up billing infrastructure (Stripe? Lemon Squeezy?)
- [ ] Build landing page + signup flow
- [ ] Define unit economics (CAC, LTV target)
- [ ] Acquire first 10 paying users
- [ ] Document AI-native operations (which workflows are run by Gemini)
- [ ] Prepare finals pitch for Los Angeles, 2026-09-25

## Open questions to resolve before committing

1. Does "real revenue" have a minimum dollar threshold or just non-zero?
2. Are pre-orders / waitlists / free trials counted as users?
3. What's the exact requirement for using each of the six tools — passing reference or deep integration?
4. Are non-US founders eligible? (Eligibility not specified in press release.)
5. Is in-person finals in LA mandatory for shortlisted entrants?

Email XPRIZE / register and read full rules to resolve. Don't commit to a category until #1-#4 are clear.

## Status

- **Status:** scouted, not yet committed
- **Next action:** Mukunda's decision on Option A / B / C above
- **Owner:** Mukunda Katta
