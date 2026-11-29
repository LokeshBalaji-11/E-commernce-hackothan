
# CommerceOS

**One shared brain for the whole store: five AI agents that negotiate, check each other, and never act without a human.**

Unified Multi-Agent Operating System for End-to-End E-Commerce
Subject: Submission Update – Team Irregulars (Team No. 40) | Deployment Issue

Subject: Submission Update – Team Irregulars (Team No. 40) | Deployment & Post-Deadline Commit Note

Hi [Organizer Name / Team],

Our project (CommerceOS) is completely functional and tested on localhost, with all code pushed to our GitHub repository. However, we ran into a cloud deployment failure right before the deadline, and troubleshooting the hosting environment took longer than the remaining submission window.

Please also note that we pushed a couple of frontend fix commits slightly after the deadline while trying to resolve the deployment build error in the repository. If hackathon rules require strict cutoff enforcement, please feel free to evaluate the commit state prior to the deadline—the core application works locally either way.

We have included our complete codebase, documentation, and local setup instructions in the repo. Please let us know if we can share a screen recording of the localhost build or walk through it live during judging.

Thank you,

M. Lokesh Balaji

Team Irregulars (




---

## Table of contents

1. [The problem](#the-problem)
2. [Our solution](#our-solution)
3. [What makes it different](#what-makes-it-different)
4. [Features](#features)
5. [How it works](#how-it-works)
6. [Guardrails and responsible AI](#guardrails-and-responsible-ai)
7. [Real vs simulated](#real-vs-simulated)
8. [Tech stack](#tech-stack)
9. [Getting started](#getting-started)
10. [API overview](#api-overview)
11. [Testing](#testing)
12. [Deployment](#deployment)
13. [Roadmap](#roadmap)
14. [Team and acknowledgements](#team-and-acknowledgements)

---

## The problem

Online retailers add separate bots for search, support, pricing, and fraud. Because those tools never share context, **what one department learns never fixes the root cause in another.** The numbers cited in our pitch deck (source: Baymard Institute checkout research) show how expensive that is:

| Metric | Value | What it means |
|---|---|---|
| Cart abandonment | **70.22%** | About $260B in recoverable orders across the US and EU alone |
| Stockout drop-off | **65%** | Shoppers leave immediately when the item they want is unavailable |
| Return-policy friction | **58%** | Unclear sizing and return policies block purchase confidence |

Three silos cause most of the damage:

| Silo | What happens today | Business consequence |
|---|---|---|
| Support is disconnected from the catalog | Support logs dozens of fit-related returns, but product pages stay unchanged | Repeat returns, wasted reverse-logistics spend, lost trust |
| Inventory is disconnected from marketing | Aging stock sits unsold while marketing runs generic discounts | Dead stock ties up cash; blanket markdowns destroy margin |
| Fraud and COD rules are blind | Rigid checkout filters miss fake reviews and risky Cash-on-Delivery orders | High return-to-origin (RTO) losses and false declines on genuine shoppers |

## Our solution

CommerceOS is an **AI control plane that sits on top of a storefront.** Five specialized agents read from and write to the **same live store state**, hand work to each other, and, when they disagree, **negotiate in the open** before anything changes. A guardrail agent, **Sentinel**, enforces hard profit and fraud rules that no other agent can override, and every change lands in a **human approval queue** with a full audit log and one-click rollback.

| Agent | Domain | What it does |
|---|---|---|
| **Concierge** | Discovery and shopping | Chat advice, return-driven fit and sizing warnings, bundle suggestions, cart insights |
| **Merchant Co-Pilot** | Seller tools and marketing | Drafts sizing warnings, product-page fixes and flash-bundle campaigns; summarizes review complaints |
| **Ops and Pricing** | Inventory and pricing | Flags dead stock, forecasts demand and stockouts, proposes margin-safe discounts |
| **Fulfillment and CX** | Logistics and support | Detects recurring returns and turns them into signals for other agents |
| **Sentinel** | Fraud and governance | Profit Guard rules, fraud flags, approval queue, audit log, rollback |

## What makes it different

1. **One shared state, not five chatbots.** Agents never call each other directly. They read and write the same store state through an event bus, so every insight becomes an action somewhere else.
2. **Visible agent conflict resolution.** Agents propose, object, counter-propose and validate with evidence, and the whole thread is shown live. Example: Ops proposes a 15% discount, Sentinel rejects it because the margin would fall below the merchant's floor, Merchant counters with a bundle, and Sentinel validates it.
3. **Closed loops.** A return pattern found by Fulfillment becomes a sizing warning drafted by Merchant, validated by Sentinel, and spoken to shoppers by the Concierge.
4. **Governance first.** Hard limits cannot be overridden, nothing changes without a human approval, every action is audited, and every change can be rolled back.
5. **Resilient AI layer.** A multi-provider router (Gemini and Groq) with fallbacks, caching and a replay mode keeps the system working when a provider is slow, rate limited or offline.

## Features

**Status key:** **Working** = demonstrated and tested. **Beta** = functional, still being polished. **Planned** = on the roadmap.

| Feature | What it does | Status |
|---|---|---|
| Shared-state multi-agent engine | Five LangGraph agent nodes on one shared state, an event bus, and a live activity stream (SSE) | Working |
| Sentinel Profit Guard | Margin floor, maximum discount, refund limit and fraud flags. Returns approve, block (with the exact numbers) or needs-human | Working |
| Agent Conflict Resolution | Proposal, objection, counter-proposal, validation and scored resolution within at most three rounds; live negotiation timeline with replay | Working |
| Multi-provider LLM router | Gemini and Groq with ordered fallbacks, timeouts, retries, response caching and a deterministic replay mode | Working |
| Storefront | Product grid with filters, product detail, cart drawer and Concierge chat | Working |
| Control plane | Slide-over panel with overview, agent graph, activity feed, approvals, audit log, reviews and forecast | Working |
| Approval queue with audit and rollback | Each proposed change shows an old-to-new diff and the Sentinel verdict; Approve, Reject, Rollback update the store and the audit log | Beta |
| Closed loops (Return-to-Catalog, Dead-Stock-to-Marketing) | Cross-agent workflows from detection to a validated storefront change | Beta |
| Review Intelligence | Groups recurring complaints into themes with counts, trend and a suggested fix | Beta |
| Demand forecasting | Explainable statistical forecast (trend plus weekly seasonality) with a prediction band, backtest error, stockout date and reorder quantity | Beta |
| AI cart advisor | Per-item deal score, fit advice, stock urgency and bundle savings for the shopper; profit, thin-margin or loss status with Sentinel's verdict for the merchant | Beta |
| Simulated live store feed | Orders, revenue and viewers ticker so the store feels alive (clearly labelled as simulated) | Working |

<!--
## Screenshots

| <img width="1532" height="682" alt="image" src="https://github.com/user-attachments/assets/d6838289-2dcf-4843-b44c-acc45c3ffdf3" />
| <img width="1533" height="693" alt="image" src="https://github.com/user-attachments/assets/5c709dbe-3872-4ee9-ad32-3fc6e2a7113c" />
 |
|---|---|
| <img width="1535" height="695" alt="image" src="https://github.com/user-attachments/assets/3c11a5f0-6363-46aa-89f8-852f3da9de20" />
 | <img width="1532" height="687" alt="image" src="https://github.com/user-attachments/assets/b6433d86-16c9-4758-b500-d152a8d8fad3" />
 |

| Forecast | Cart advisor |
|---|---|
| ![Forecast](docs/screenshots/forecast.png) | ![Cart](docs/screenshots/cart.png) |
-->


## How it works

### Architecture

```mermaid
flowchart LR
    subgraph FE["Frontend - Next.js"]
        SF["Storefront"]
        CP["Control plane"]
    end

    subgraph BE["Backend - FastAPI"]
        BUS["Event bus"]
        ORCH["LangGraph orchestrator"]
        subgraph AG["Agents"]
            CON["Concierge"]
            MER["Merchant Co-Pilot"]
            OPS["Ops and Pricing"]
            FUL["Fulfillment and CX"]
            SEN["Sentinel"]
        end
        Q["Approval queue and audit log"]
        DB[("Shared store state - SQLite")]
        LLM["LLM router - Gemini and Groq"]
    end

    SF -- "events" --> BUS
    BUS --> ORCH --> AG
    AG <--> DB
    AG --> LLM
    AG -- "proposals" --> SEN
    SEN -- "validated changes" --> Q
    CP -- "approve / reject / rollback" --> Q
    Q -- "applies change" --> DB
    BE -- "live stream (SSE)" --> CP
```

### The negotiation protocol

```mermaid
sequenceDiagram
    participant O as Ops and Pricing
    participant S as Sentinel
    participant M as Merchant Co-Pilot
    participant H as Human

    O->>S: PROPOSAL - 15% discount on an aging SKU
    S-->>O: OBJECTION - margin below floor (exact numbers)
    O->>S: COUNTER - maximum safe discount
    M->>S: COUNTER - bundle with a fast mover
    S-->>M: VALIDATION - margin above floor
    S->>H: RESOLUTION - best option, scored
    H->>S: Approve (or reject)
    S->>S: Apply change, write audit entry, keep snapshot for rollback
```

Rules of the protocol: Sentinel's hard constraints can never be overridden; threads end within three rounds, either in a resolution or an escalation to a human; only validated proposals are scored; and the winner still goes through the approval queue.

### Closed loops

| Loop | Detection | Cross-agent action | Storefront result |
|---|---|---|---|
| Return-to-Catalog | Fulfillment sees repeated returns citing "tight shoulders" | Merchant drafts a sizing warning; Sentinel validates | After approval, the product page shows the warning and the Concierge advises "size up" |
| Dead-Stock-to-Marketing | Ops flags a SKU unsold for 45+ days | Merchant builds a flash-bundle campaign; Sentinel checks the margin floor | An approved bundle goes live; unsafe discounts never reach the store |
| Conflict Resolution | Ops proposes a discount | Sentinel objects; Merchant counters; Sentinel validates | The winning option waits for human approval |

## Guardrails and responsible AI

- **Hard limits that agents cannot override:** margin floor, maximum discount, refund limit and fraud flags live in a policy file and are enforced by Sentinel.
- **Human in the loop:** every change to the store goes through the approval queue.
- **Audit and rollback:** each action writes an audit entry and a snapshot, so any change can be undone.
- **Numbers come from code, not from the model.** Prices, margins, forecasts, deal scores and savings are computed from store data. The language model writes explanations from those computed facts and falls back to a deterministic template if it fails.
- **No personal data.** The demo uses synthetic data only.
- **Transparent AI use.** The interface shows which provider produced an output (Groq, Gemini, cache, or template) and whether the system is running live or in replay mode.

## Real vs simulated

We would rather be clear than impressive.

| Real today | Simulated or not built yet |
|---|---|
| The multi-agent architecture and LangGraph orchestration | Products, orders, returns, reviews and sales history (synthetic seed data) |
| Sentinel's rules, approvals, audit log and rollback | The live ticker numbers (labelled as simulated) |
| Calls to Gemini and Groq through our router | Forecast and review models are simple, explainable methods trained on synthetic data; they demonstrate the method, not proven accuracy |
| The storefront and control-plane interface | Benchmark prices in the cart advisor (labelled as simulated) |
| The tests and the code | A real store connection, real payments and real customers (not built yet) |

CommerceOS is an architecture proven on a simulated store. It is **not** a production system.

## Tech stack

| Area | Technology |
|---|---|
| Frontend | Next.js, React, Tailwind CSS, React Flow (agent graph), Framer Motion and GSAP (animation) |
| Backend | FastAPI, LangGraph, SQLAlchemy with SQLite (PostgreSQL-ready), server-sent events for the live stream |
| AI | Gemini and Groq behind one router: ordered fallbacks, timeouts, retries, response cache, replay mode |
| Testing | Pytest (backend), Playwright (end-to-end) |
| Hosting | Vercel (frontend), Render (backend) |
| Development | AI-assisted with Claude Code, from our own architecture, with tests and manual verification |

## Getting started

### Prerequisites

- Python 3.11 or newer
- Node.js 20 or newer
- Optional: a Gemini API key and a Groq API key (without keys the app runs in a scripted demo mode)

### 1. Clone and configure

```bash
git clone <REPO_URL>
cd <REPO_FOLDER>
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Open `.env` and add your keys. **Never commit `.env`.** The file `.env.example` documents every variable.

### 2. Start the backend (from the repository root)

```bash
python -m venv .venv
source .venv/bin/activate    # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --port 8000
```

The database seeds itself on first start. Check `http://127.0.0.1:8000/health` and the interactive API docs at `http://127.0.0.1:8000/docs`.

> Start the server from the repository root, not from inside `backend/`, because the code imports the `backend` package.

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000/demo`. First visit shows a short preloader; add `?nopreloader=1` to skip it or `?preloader=1` to replay it.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `GEMINI_API_KEY`, `GROQ_API_KEY` | backend | Provider keys (optional) |
| `GEMINI_MODEL`, `GEMINI_VISION_MODEL`, `GROQ_MODEL`, `GROQ_SEARCH_MODEL` | backend | Model names, kept in config so they can change without code edits |
| `LLM_MODE` | backend | `live`, `replay` or `mock` |
| `DATABASE_URL` | backend | Defaults to a local SQLite file |
| `ALLOWED_ORIGINS` | backend | Comma-separated list of frontend origins allowed by CORS |
| `WRITE_MODE` | backend | `dry_run` (default) or `live`; used by the planned Shopify connector |
| `NEXT_PUBLIC_API_BASE` | frontend | Backend URL |
| `NEXT_PUBLIC_USE_MOCKS` | frontend | `1` forces fixture data (development only); keep `0` otherwise |

### LLM modes

| Mode | Behavior |
|---|---|
| `live` | Calls Gemini and Groq with fallbacks, caching and retries |
| `replay` | Serves recorded responses with no network calls (deterministic demos) |
| `mock` | Scripted, deterministic outputs with no keys needed |

Check the active mode with `GET /llm/status` (it never returns secrets).

## API overview

The full request and response shapes are in [`docs/contracts.md`](docs/contracts.md). Main routes:

| Route | Purpose |
|---|---|
| `GET /health` | Service status |
| `GET /llm/status` | Active LLM mode and which providers are configured |
| `GET /stream` | Live agent activity (server-sent events) |
| `POST /event-bus/publish` | Publish an event to the agents |
| `POST /sentinel/evaluate-price` | Run the Profit Guard on a proposed price |
| `POST /demo/negotiate`, `GET /negotiations` | Start and list agent negotiations |
| `GET /queue`, `POST /queue/{id}/approve`, `POST /queue/{id}/reject` | Approval queue |
| `GET /audit`, `POST /audit/{id}/rollback` | Audit log and rollback |
| `GET /products`, `GET /products/{sku}` | Catalog with applied agent changes |
| `GET /products/{sku}/review-intel` | Review themes, counts, trend and suggested fix |
| `GET /forecast/summary`, `GET /forecast/{sku}` | Demand forecast and stockout risk |
| `POST /cart/insights` | Deal scores, fit advice and order economics |
| `POST /demo/reset` | Rebuild the demo data |

## Testing

```bash
# backend
pytest backend -q

# frontend build check and end-to-end tests (servers running)
cd frontend
npm run build
npx playwright test
```

## Deployment

- **Backend:** Render web service. Build command `pip install -r backend/requirements.txt`; start command `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`; set the environment variables in the Render dashboard (never in the repository).
- **Frontend:** Vercel project with the root directory set to `frontend` and `NEXT_PUBLIC_API_BASE` pointing at the Render URL. Redeploy after changing any `NEXT_PUBLIC_*` variable.

Known free-tier behavior: the backend sleeps after about 15 minutes of inactivity and takes about a minute to wake, and its local database is recreated on each restart (the app seeds itself automatically and offers a Reset button).

## Roadmap

| Next | Why |
|---|---|
| **Real Shopify connection** via the official Admin API: read products and orders, write approved price and note changes back (dry-run by default, development store first), live webhooks | Move from simulated to a real store |
| Customer Journey Intelligence | Show where shoppers drop off and the revenue at risk |
| Fulfillment risk scoring, warehouse routing and refunds in a payment test mode | Complete the Fulfillment agent |
| Revenue Recovery loop and fake-review detection | Close more loops under Sentinel's rules |
| Loans, EMI and insurance advisor with sourced web search | Embedded finance at checkout |
| Real public datasets and sourced market prices | Replace synthetic data where possible |
| MCP server with Sentinel checking permissions on every tool call | Let outside AI agents use the store safely |

## Team and acknowledgements

**Team Irregulars - Team No. 40**

- M. Lokesh Balaji, builder and presenter

Thanks to the hackathon organizers and mentors. The headline statistics come from Baymard Institute checkout and cart-abandonment research as cited in our pitch deck. All product, order and review data in this repository is synthetic.

Built with the help of AI coding tools; the architecture, product decisions, testing and verification are ours.

## License
MIT
