# CommerceOS — Multi-Agent AI E-Commerce Control Plane

**Team:** Irregulars  
**Hackathon Theme:** AI in E-Commerce

## Overview

CommerceOS is a multi-agent control plane where 5 AI agents share ONE live store state.
Agents communicate exclusively via shared state and an event bus — never by calling each other directly.
Every store mutation flows through Sentinel → audit log → approval queue (Approve / Reject / Rollback).

## Agents

| Agent | Responsibilities |
|---|---|
| **Concierge** | Product discovery, fit warnings, bundling suggestions |
| **Merchant Co-Pilot** | Listing copy generation, review insights, campaign suggestions |
| **Ops & Pricing** | Demand forecasting, margin-safe pricing adjustments |
| **Fulfillment & CX** | Returns, refunds, routing optimization, RTO risk scoring |
| **Sentinel** | Fraud detection, Profit Guard margin policy, approval queue, rollback |

## Headline Features

- **Smart Demand Forecasting** — predictive inventory and pricing signals
- **Review Intelligence** — sentiment extraction and actionable insights from reviews
- **Profit Guard** — hard margin floor enforced by Sentinel on every price change
- **Customer Journey Intelligence** — cross-session behaviour tracking and recommendations
- **Agent Conflict Resolution** — agents visibly negotiate before any action executes

## Architecture Rules

1. Agents never call each other directly; they use shared state + the event bus only.
2. Every store mutation goes through Sentinel → audit log → approval queue (Approve / Reject / Rollback).
3. Sentinel's hard constraints can **never** be overridden by another agent.
4. One command starts everything: `make dev`.

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | Next.js 15, Tailwind CSS 4, React Flow, GSAP, Framer Motion |
| Backend | FastAPI, LangGraph, SQLite, SQLAlchemy |
| Realtime | SSE (Server-Sent Events) |
| LLM | Env-var configurable, with deterministic MOCK MODE for offline use |

## Project Structure

```
/backend    — FastAPI + LangGraph agents, SQLAlchemy models, SSE endpoints
/frontend   — Next.js app with React Flow agent graph, Tailwind, animations
/seed       — Synthetic seed data (products, reviews, orders, customers)
/docs       — Architecture diagrams, API specs, agent interaction docs
Makefile    — `make dev` starts everything
```

## Definition of Done

- [ ] `make dev` starts both backend (FastAPI :8000) and frontend (Next.js :3000) with one command
- [ ] Health endpoints respond: GET /api/health (backend), / (frontend)
- [ ] All 5 agents exist and can propose actions via the event bus
- [ ] Sentinel intercepts every mutation; approval queue is visible in the UI
- [ ] Profit Guard rejects price changes below margin floor
- [ ] Agent negotiation is visible in the React Flow graph
- [ ] SSE streams live events to the frontend
- [ ] Mock mode works fully offline with deterministic outputs
- [ ] Seed data loads on first boot

## Simulated vs Real

**All data in this project is synthetic.**

- Products, reviews, orders, and customers are generated fixtures in `/seed`.
- LLM responses in mock mode are deterministic canned outputs — no API calls.
- Demand forecasts use simple statistical models on synthetic history.
- Fraud scores are rule-based heuristics on synthetic transactions.
- No real payment processing, no real customer data, no real inventory.

Mock mode is the **default**. Set `LLM_MODE=live` and provide `LLM_API_KEY` to use a real LLM.

## Environment Variables

See `.env.example` for the full list. Key variables:

| Variable | Default | Description |
|---|---|---|
| `LLM_MODE` | `mock` | `mock` for offline deterministic, `live` for real LLM |
| `LLM_API_KEY` | — | API key when LLM_MODE=live |
| `BACKEND_PORT` | `8000` | FastAPI port |
| `FRONTEND_PORT` | `3000` | Next.js port |
| `DATABASE_URL` | `sqlite:///./commerceos.db` | SQLAlchemy database URL |

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.
