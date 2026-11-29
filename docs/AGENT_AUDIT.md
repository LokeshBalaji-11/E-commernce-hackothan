# CommerceOS Agent & AI Architecture Audit

## Part A: Agent Audit Matrix

| Agent | (a) LangGraph Node | (b) Prompt & Tools | (c) Routed Events | (d) LLM Router / Tasks | (e) Activity Records | (f) Demo Action & Tests | (g) Frontend Representation |
|---|---|---|---|---|---|---|---|
| **Concierge** | MISSING (No LangGraph node; uses event routing in `backend/engine.py` line 140) | Prompt: Implicit in `llm_adapter.py` / `llm_router.py`. Tools: None (Deterministic search & product lookup). | `search`, `cart` | Deterministic mock / LLM router task `agent_reasoning` | YES (`agent: "Concierge"` via `engine.log_activity`) | Endpoint: `GET /products`, Chat widget. Test: `test_engine.py` | YES (`AgentGraph.tsx`, `ActivityFeed.tsx`, color teal) |
| **Merchant Co-Pilot** | MISSING (No LangGraph node) | Prompt: Implicit. Tools: None. | `review`, `review_theme_spike` | Deterministic mock / `agent_reasoning` | YES (`agent: "Merchant Co-Pilot"`) | Endpoint: `GET /products/{sku}/review-intel`. Test: `test_review_intel.py` | YES (`AgentGraph.tsx`, `ActivityFeed.tsx`, color blue) |
| **Ops & Pricing** | MISSING (No LangGraph node) | Prompt: Implicit. Tools: None. | `inventory_aged`, `inventory_risk` | Deterministic mock / `agent_reasoning` | YES (`agent: "Ops & Pricing"`) | Endpoint: `GET /forecast/{sku}`, `POST /demo/age-inventory`. Test: `test_forecast.py` | YES (`AgentGraph.tsx`, `ActivityFeed.tsx`, color amber) |
| **Fulfillment & CX** | MISSING (No LangGraph node) | Prompt: Implicit. Tools: None. | `order`, `return`, `returns_spike`, `SIMULATE_RETURNS` | Deterministic mock / `agent_reasoning` | YES (`agent: "Fulfillment & CX"`) | Endpoint: `POST /demo/simulate-returns`, `GET /returns`. Test: `test_audit_and_router.py` | YES (`AgentGraph.tsx`, `ActivityFeed.tsx`, color purple) |
| **Sentinel** | MISSING (No LangGraph node) | Prompt: Rule-based `SentinelGuard` in `backend/engine.py`. Tools: `evaluate_price_change`, `evaluate_refund`, `evaluate_fraud`, `evaluate_reorder`. | `price_update_proposed`, default route | Deterministic rule execution via `SentinelGuard` | YES (`agent: "Sentinel"`) | Endpoint: `POST /sentinel/evaluate-price`. Test: `test_engine.py` | YES (`AgentGraph.tsx`, `ActivityFeed.tsx`, color red/emerald) |

---

## Part B: AI Audit

1. **Current LLM_MODE and Provider Keys:**
   - `LLM_MODE`: `mock`
   - `GEMINI_API_KEY` configured: `False`
   - `GROQ_API_KEY` configured: `False`

2. **LLM Call Sites & Task Names:**
   - `LLMRouter.complete()` in `backend/llm_router.py` handles tasks: `agent_reasoning`, `structured_extract`, `vision`, `web_search`.
   - Used for agent reasoning generation (`llm_adapter.invoke()`) and structured data extraction.

3. **Mode Differences (Live vs Replay vs Mock):**
   - **Mock Mode:** Returns canned/deterministic mock responses without calling external APIs or incurring cost.
   - **Replay Mode:** Reads from local SQLite cache (`backend/llm_cache.db`), returning cached outputs or cache miss error.
   - **Live Mode:** Calls real Groq / Gemini APIs using configured keys, caching results locally.

4. **Demo Run Counts & Latency (LLM_MODE=live):**
   - In `mock` mode: 0 external LLM calls, latency < 15ms per agent invocation.
   - In `live` mode (without keys): Skipped; falls back to mock responses.

5. **UI AI Evidence & Gaps:**
   - **Today:** Agent graph nodes, activity feed with agent attribution, reasoning snippets, and status badges.
   - **Missing:** Live token usage meters, provider latency breakdown per agent, prompt inspection modal in frontend.

---

## Part C: Ranked Gap List

1. **Actual LangGraph Multi-Agent Runtime Integration** — **MISSING**
   - *Fix:* Replace static event routing in `engine.py` with an actual compiled LangGraph StateGraph connecting the 5 agents.
2. **Dedicated Agent System Prompts & Tool Execution Engine** — **MISSING**
   - *Fix:* Define explicit system prompt markdown files per agent and equip them with tool execution runtimes.
3. **Live LLM Fallback & Graceful Degraded Error Handling** — **PARTIAL**
   - *Fix:* Implement robust fallback from Live to Mock mode upon API rate limits or missing keys.
4. **Agent-to-Agent Negotiation Graph Visualization** — **PARTIAL**
   - *Fix:* Connect `NegotiationThreadModel` live state to frontend `NegotiationPanel.tsx` via SSE.
5. **Token Consumption & Cost Telemetry Dashboard** — **MISSING**
   - *Fix:* Add a billing/token usage stats endpoint tracking prompt/completion tokens across providers.
