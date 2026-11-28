import yaml
import json
import asyncio
from datetime import datetime
from typing import Dict, List, Any
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import AuditLogModel, ApprovalQueueModel, EventModel
from backend.llm_adapter import llm_adapter

# Load policies.yaml
POLICIES_PATH = "backend/policies.yaml"
def load_policies():
    try:
        with open(POLICIES_PATH, "r") as f:
            return yaml.safe_load(f)
    except Exception:
        return {
            "profit_guard": {"margin_floor": 0.12, "max_discount_pct": 0.35, "max_refund_limit": 250.0},
            "fraud_sentinel": {"high_risk_cod_threshold": 0.80}
        }

class SentinelGuard:
    @staticmethod
    def evaluate_price_change(sku: str, cost: float, proposed_price: float) -> Dict[str, Any]:
        policies = load_policies()
        margin_floor = policies["profit_guard"]["margin_floor"]
        calculated_margin = (proposed_price - cost) / proposed_price if proposed_price > 0 else 0.0

        if calculated_margin < margin_floor:
            return {
                "decision": "BLOCK",
                "reason": f"Margin {calculated_margin*100:.1f}% violates Profit Guard floor of {margin_floor*100:.1f}%",
                "evidence": {"cost": cost, "proposed_price": proposed_price, "margin": calculated_margin, "floor": margin_floor}
            }
        return {
            "decision": "APPROVE",
            "reason": f"Margin {calculated_margin*100:.1f}% meets margin floor.",
            "evidence": {"margin": calculated_margin}
        }

class AgentEngine:
    def __init__(self):
        self.activities: List[Dict[str, Any]] = []
        self.subscribers: List[asyncio.Queue] = []

    def log_activity(self, agent: str, read: List[str], wrote: List[str], handed_off_to: str, reasoning: str):
        activity = {
            "agent": agent,
            "read": read,
            "wrote": wrote,
            "handed_off_to": handed_off_to,
            "timestamp": datetime.utcnow().isoformat(),
            "reasoning": reasoning
        }
        self.activities.append(activity)
        # Notify SSE subscribers
        for q in self.subscribers:
            asyncio.create_task(q.put(activity))
        return activity

    async def broadcast_event(self, event_type: str, source_agent: str, payload: dict):
        db: Session = SessionLocal()
        try:
            event_entry = EventModel(event_type=event_type, source_agent=source_agent, payload=json.dumps(payload))
            db.add(event_entry)
            db.commit()
        finally:
            db.close()

        # Route event to appropriate agent
        target_agent = self.route_event(event_type)
        reasoning = llm_adapter.invoke(target_agent, f"Event received: {event_type} with payload {payload}")

        self.log_activity(
            agent=target_agent,
            read=[f"events.{event_type}", "store_state"],
            wrote=[f"agent_actions.{target_agent}"],
            handed_off_to="Sentinel" if target_agent != "Sentinel" else "None",
            reasoning=reasoning
        )
        return {"target_agent": target_agent, "reasoning": reasoning}

    def route_event(self, event_type: str) -> str:
        routing_map = {
            "search": "Concierge",
            "cart": "Concierge",
            "order": "Fulfillment & CX",
            "return": "Fulfillment & CX",
            "review": "Merchant Co-Pilot",
            "inventory_aged": "Ops & Pricing",
            "returns_spike": "Fulfillment & CX",
            "price_update_proposed": "Sentinel"
        }
        return routing_map.get(event_type, "Sentinel")

engine = AgentEngine()
