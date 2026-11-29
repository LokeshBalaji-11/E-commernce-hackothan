# CommerceOS API & Event Contracts

This document defines the complete interface contract between the FastAPI backend and the Next.js frontend, including REST endpoints, SSE event streams, agent communication protocols, approval queue items, and demo/mock sequences.

---

## 1. REST Endpoints

### Core Store Data
- `GET /api/health` — System status check.
  - **Response:** `{"status": "ok", "service": "commerceos-backend", "version": "0.1.0"}`
- `GET /products` — List all products with cost, price, margin, and stock.
- `GET /orders` — List all orders with customer ID, total, payment method, status, and RTO risk.
- `GET /returns` — List all return requests and their processing status.
- `GET /events` — List the event bus log.

### Approval Queue & Audit
- `GET /api/approval-queue` — List pending, approved, rejected, or rolled-back mutations.
- `POST /api/approval-queue/{proposal_id}/decide` — Approve, reject, or rollback a proposed action.
  - **Body:** `{"decision": "approve" | "reject" | "rollback"}`
- `GET /api/audit-log` — Retrieve immutable audit trail records.
- `GET /llm/status` — LLM router status check.
- `POST /event-bus/publish` — Publish an event to the event bus.
- `POST /sentinel/evaluate-price` — Evaluate price change against Profit Guard rules.
- `POST /sentinel/evaluate-refund` — Evaluate refund amount against automatic approval limit.
- `POST /sentinel/evaluate-fraud` — Evaluate fraud and RTO risk.
- `GET /stream` — Server-Sent Events (SSE) stream for real-time telemetry.
- `GET /products/{sku}/review-intel` — Review intelligence breakdown, themes, quotes, and suggested fix for a product.
- `GET /review-intel/summary` — Global review intelligence summary across themes and active spikes.
- `GET /forecast/{sku}` — Demand forecasting history, 28-day forecast with confidence intervals, days of cover, stockout date, reorder quantity, MAPE, and status.
- `GET /forecast/summary` — Summary of demand forecasting status and days of cover across all SKUs.
- `GET /agents/status` — Status, roles, tools, and event handlers for all 5 agents.
- `GET /llm/stats` — LLM provider status, call metrics, cache hits, and recent telemetry summary.

### Demo & Simulation Triggers
- `POST /demo/reset` — Resets database to initial seed state.
- `POST /demo/simulate-returns` — Simulates incoming return requests (`?n=5`).
- `POST /demo/age-inventory` — Ages inventory by specified days (`?days=7`) to trigger dead stock workflows.

---

## 2. Server-Sent Events (SSE) Stream

- `GET /api/events/stream` — Real-time event bus stream.

### Event Message Payload
```json
{
  "event_id": "evt_123456",
  "event_type": "AGENT_ACTIVITY | NEGOTIATION_MESSAGE | QUEUE_CREATED | AUDIT_ROLLBACK | FINANCE_PROGRESS",
  "timestamp": "2026-11-28T12:00:00Z",
  "source_agent": "Concierge | Merchant Co-Pilot | Ops & Pricing | Fulfillment & CX | Sentinel",
  "payload": { ... }
}
```

---

## 3. Agent Activity & Negotiation Schema

### Agent Activity Record (`agent_activity`)
```json
{
  "agent": "Ops & Pricing",
  "read": "inventory_table",
  "wrote": "products.price",
  "handed_off_to": "Sentinel",
  "timestamp": "2026-11-28T12:00:00Z",
  "reasoning": "Detected 90-day dead stock SKU-8821. Proposing 15% markdown to clear inventory.",
  "provider": "mock",
  "latency_ms": 142
}
```

### Negotiation Event (`negotiation.started` / `negotiation.message`)
```json
{
  "thread_id": "thr_deadstock_01",
  "topic": "Markdown clearance for SKU-8821",
  "type": "PROPOSAL | OBJECTION | COUNTER_PROPOSAL | VALIDATION",
  "agent": "Ops & Pricing",
  "params": {
    "sku": "SKU-8821",
    "proposed_price": 42.50,
    "current_margin": 0.12
  },
  "evidence": "Inventory age > 90 days. Holding cost exceeds projected gain."
}
```

### Negotiation Resolution (`negotiation.resolved`)
```json
{
  "thread_id": "thr_deadstock_01",
  "winner": "Sentinel",
  "score_breakdown": {
    "margin_compliance": 0.0,
    "inventory_turnover": 0.9,
    "profit_guard": "VIOLATED (Margin floor 20% > Proposed 12%)"
  }
}
```

---

## 4. Approval Queue & Audit Rollback

### Queue Item (`ApprovalQueueItem`)
```json
{
  "proposal_id": "prop_price_991",
  "agent": "Ops & Pricing",
  "action_type": "PRICE_UPDATE",
  "payload": "{\"sku\": \"SKU-8821\", \"old_price\": 50.0, \"new_price\": 42.50}",
  "status": "pending",
  "created_at": "2026-11-28T12:00:00Z"
}
```

### Audit Rollback (`AuditRollbackItem`)
```json
{
  "audit_id": "aud_881",
  "action": "PRICE_CHANGE_REJECTED",
  "agent": "Sentinel",
  "details": "Profit Guard blocked markdown on SKU-8821: Margin 12% is below 20% floor.",
  "status": "rolled_back",
  "timestamp": "2026-11-28T12:00:01Z"
}
```
