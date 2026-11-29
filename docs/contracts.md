# CommerceOS API & Event Contracts

This document defines the complete interface contract between the FastAPI backend and the Next.js frontend, including REST endpoints, SSE event streams, agent communication protocols, approval queue items, audit logs, and dynamic negotiation engines.

---

## 1. REST Endpoints

### Core Store Data & Products
- `GET /api/health` — System status check.
  - **Response:** `{"status": "ok", "service": "commerceos-backend", "version": "0.1.0"}`
- `GET /products` — List all products with cost, price, previous_price, bundle, sizing_flag, updated_by, updated_at, margin, and stock.
- `GET /products/{sku}` — Retrieve single product details immediately reflecting applied state changes (`price`, `previous_price`, `bundle`, `sizing_flag`, `updated_by`, `updated_at`).
- `GET /orders` — List all orders with customer ID, total, payment method, status, and RTO risk.
- `GET /returns` — List all return requests and their processing status.
- `GET /events` — List the event bus log.

### Cart Insights
- `POST /cart/insights` — Computes real-time cart insights, deal scores, review-driven fit advice, return risks, stock warnings, bundle recommendations, and cart economics (revenue, cost, gross profit, margin vs floor, Profit Guard verdict). Broadcasts `cart_updated` and logs Concierge activity.
  - **Request Body:** `{\"items\": [{\"sku\": \"SKU-JKT-001\", \"size\": \"M\", \"qty\": 1}]}`
  - **Response:**
    ```json\n    {\n      \"lines\": [\n        {\n          \"sku\": \"SKU-JKT-001\",\n          \"name\": \"Aero Wool Overcoat\",\n          \"deal_score\": 85,\n          \"verdict\": \"great_deal\",\n          \"reasons\": [{\"label\": \"Benchmark price\", \"detail\": \"Compared to simulated benchmark $249.00\", \"source\": \"price\"}],\n          \"fit_advice\": null,\n          \"stock_note\": \"12 units available, aging 45 days\",\n          \"return_risk\": \"low\",\n          \"bundle\": {\"sku\": \"SKU-APP-002\", \"name\": \"Linen Shirt\", \"extra_savings\": 12.0}\n        }\n      ],\n      \"cart\": {\n        \"summary\": \"Your cart contains 1 item(s) totaling $199.00 with strong savings and estimated delivery in 2 business days. Profit Guard status is profit.\",\n        \"total_savings\": 50.0,\n        \"provider\": \"template\",\n        \"model\": \"mock-model\",\n        \"latency_ms\": 15\n      },\n      \"economics\": {\n        \"revenue\": 199.0,\n        \"cost\": 120.0,\n        \"gross_profit\": 79.0,\n        \"margin_pct\": 0.397, \n        \"floor_pct\": 0.12,\n        \"status\": \"profit\",\n        \"sentinel_verdict\": \"APPROVE\",\n        \"note\": \"Margin 39.7% vs floor 12.0%. Sentinel verdict: APPROVE.\"\n      }\n    }\n    ```

### Approval Queue, Audit, & Rollback
- `GET /queue` — List approval queue items (newest first), carrying `{id, thread_id, sku, action_type: price|bundle|sizing_note|campaign, old_value, new_value, sentinel_verdict, status, agent, created_at}`.
- `POST /queue/{id}/approve` — Re-runs Sentinel on current data. If blocked by Profit Guard rules, returns `409 Conflict`. Otherwise saves a state snapshot, applies the mutation to real tables, records an audit log entry, updates queue item status to `approved`, broadcasts SSE events (`queue.updated`, `audit.created`, `product.updated`), and returns `{item, changed_entity, audit_entry}`.
- `POST /queue/{id}/reject` — Rejects the queue item with optional reason (`{"reason": "..."}`), changes nothing in store state, writes an audit row, broadcasts SSE events (`queue.updated`, `audit.created`), and returns `{item, audit_entry}`.
- `GET /audit` — Retrieve immutable audit trail records (newest first), carrying `{id, action, agent, details, status, timestamp}`.
- `POST /audit/{id}/rollback` — Restores previous store state from the saved snapshot, marks the corresponding queue item as `rolled_back`, writes an audit log entry, broadcasts `audit.created`, and returns `{audit_entry, restored_entity}`.

### Dynamic Negotiations
- `POST /demo/negotiate` — Takes an optional `{"sku": "..."}` in the request body. Without an explicit SKU, rotates through aging SKUs. Builds negotiation thread dynamically from real SKU data (`cost`, `price`, `stock`, `age_days`, and margin floor from `policies.yaml`). All numbers in messages (discounts, resulting margins, floor, max safe discounts, bundle partners, blended margins) are computed dynamically. Produces one of three outcomes: `awaiting_approval`, `approved`, or `escalated`. Returns `{id, thread_id, sku, outcome, topic, status, created_at, messages}`.
- `GET /negotiations` — List all negotiation threads (newest first), carrying `{id, thread_id, sku, outcome, topic, status, created_at}`.
- `GET /negotiations/{id}` — Retrieve full negotiation thread details, messages, and computed metrics by database ID or `thread_id`.

### Agent & LLM Status / Analytics
- `GET /llm/status` — LLM router status check.
- `POST /event-bus/publish` — Publish an event to the event bus.
- `POST /sentinel/evaluate-price` — Evaluate price change against Profit Guard rules.
- `POST /sentinel/evaluate-refund` — Evaluate refund amount against automatic approval limit.
- `POST /sentinel/evaluate-fraud` — Evaluate fraud and RTO risk.
- `GET /stream` — Server-Sent Events (SSE) stream for real-time telemetry.
- `GET /products/{sku}/review-intel` — Review intelligence breakdown, themes, quotes, and suggested fix for a product.
- `GET /review-intel/summary` — Global review intelligence summary across themes and active spikes.
- `GET /forecast/{sku}` — Demand forecasting history, 28-day forecast with confidence intervals, days of cover, stockout date, reorder quantity, MAPE, and status.
- `GET /agents/status` — Status, roles, tools, and event handlers for all 5 agents.
- `GET /llm/stats` — LLM provider status, call metrics, cache hits, and recent telemetry summary.

### Demo & Simulation Triggers
- `POST /demo/reset` — Resets database to initial seed state.
- `POST /demo/simulate-returns` — Simulates incoming return requests (`?n=5`).
- `POST /demo/age-inventory` — Ages inventory by specified days (`?days=7`) to trigger dead stock workflows.

---

## 2. Server-Sent Events (SSE) Stream

- `GET /stream` — Real-time event stream.

### Event Message Types
- `queue.updated` — Broadcasted when a queue item status changes (approved/rejected).
- `audit.created` — Broadcasted when an audit entry or rollback is logged.
- `product.updated` — Broadcasted when product fields (price, bundle, sizing_flag) are modified.

---

## 3. Negotiation Schema

### Negotiation Thread Detail Response (`NegotiationThread`)
```json
{
  "id": 1,
  "thread_id": "thr_sku-jkt-001_awaiting_approval_20260305120000123456",
  "sku": "SKU-JKT-001",
  "outcome": "awaiting_approval",
  "topic": "Dynamic Pricing & Margin Negotiation for SKU-JKT-001 (Aero Wool Overcoat)",
  "status": "active",
  "created_at": "2026-03-05T12:00:00Z",
  "messages": [
    {
      "id": 1,
      "agent": "Ops & Pricing",
      "message": "Proposing 20.0% markdown on SKU SKU-JKT-001 to clear 45-day aging stock. Proposed price: $159.20 (Cost: $120.00, Margin: 24.62%).",
      "timestamp": "2026-03-05T12:00:00Z"
    },
    {
      "id": 2,
      "agent": "Sentinel",
      "message": "OBJECTION: Proposed margin 24.62% violates Profit Guard margin floor of 12.00%. Max safe discount is 18.00% (Min price: $136.36).",
      "timestamp": "2026-03-05T12:00:00Z"
    }
  ]
}
```
