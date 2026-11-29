import yaml
import json
import asyncio
from datetime import datetime
from typing import Dict, List, Any
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import AuditLogModel, ApprovalQueueModel, EventModel
from backend.repositories import EventRepository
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
            "fraud_sentinel": {"high_risk_cod_threshold": 0.80, "suspicious_review_auto_hide": True}
        }

class SentinelGuard:
    @staticmethod
    def evaluate_price_change(sku: str, cost: float, proposed_price: float, original_price: float = None) -> Dict[str, Any]:
        policies = load_policies()
        margin_floor = policies["profit_guard"]["margin_floor"]
        max_discount_pct = policies["profit_guard"]["max_discount_pct"]

        calculated_margin = (proposed_price - cost) / proposed_price if proposed_price > 0 else 0.0
        discount_pct = (original_price - proposed_price) / original_price if original_price and original_price > 0 else 0.0

        if calculated_margin < margin_floor:
            return {
                "decision": "BLOCK",
                "reason": f"Margin {calculated_margin*100:.1f}% violates Profit Guard floor of {margin_floor*100:.1f}%",
                "evidence": {"cost": cost, "proposed_price": proposed_price, "margin": calculated_margin, "floor": margin_floor}
            }

        if discount_pct > max_discount_pct:
            return {
                "decision": "BLOCK",
                "reason": f"Discount {discount_pct*100:.1f}% exceeds max allowed discount of {max_discount_pct*100:.1f}%",
                "evidence": {"discount_pct": discount_pct, "max_discount_pct": max_discount_pct}
            }

        return {
            "decision": "APPROVE",
            "reason": f"Margin {calculated_margin*100:.1f}% and discount {discount_pct*100:.1f}% comply with Profit Guard rules.",
            "evidence": {"margin": calculated_margin, "discount_pct": discount_pct}
        }

    @staticmethod
    def evaluate_refund(refund_amount: float) -> Dict[str, Any]:
        policies = load_policies()
        max_refund = policies["profit_guard"]["max_refund_limit"]

        if refund_amount > max_refund:
            return {
                "decision": "NEEDS_HUMAN",
                "reason": f"Refund amount ${refund_amount:.2f} exceeds automatic approval limit of ${max_refund:.2f}",
                "evidence": {"refund_amount": refund_amount, "max_refund_limit": max_refund}
            }
        return {
            "decision": "APPROVE",
            "reason": f"Refund amount ${refund_amount:.2f} is within limit.",
            "evidence": {"refund_amount": refund_amount, "max_refund_limit": max_refund}
        }

    @staticmethod
    def evaluate_reorder(reorder_value: float) -> Dict[str, Any]:
        policies = load_policies()
        cap = policies.get("inventory_policy", {}).get("reorder_value_cap", 5000.0)
        if reorder_value > cap:
            return {
                "decision": "NEEDS_HUMAN",
                "reason": f"Reorder total value ${reorder_value:.2f} exceeds cap of ${cap:.2f}",
                "evidence": {"reorder_value": reorder_value, "cap": cap}
            }
        return {
            "decision": "APPROVE",
            "reason": f"Reorder total value ${reorder_value:.2f} is within cap of ${cap:.2f}",
            "evidence": {"reorder_value": reorder_value, "cap": cap}
        }

    @staticmethod
    def evaluate_fraud(rto_risk: float, is_suspicious_review: bool = False) -> Dict[str, Any]:
        policies = load_policies()
        cod_threshold = policies["fraud_sentinel"]["high_risk_cod_threshold"]

        if rto_risk >= cod_threshold:
            return {
                "decision": "BLOCK",
                "reason": f"Order RTO risk {rto_risk:.2f} exceeds high-risk COD threshold of {cod_threshold:.2f}",
                "evidence": {"rto_risk": rto_risk, "threshold": cod_threshold}
            }

        if is_suspicious_review:
            return {
                "decision": "NEEDS_HUMAN",
                "reason": "Review flagged as suspicious and requires moderation queue inspection.",
                "evidence": {"is_suspicious_review": True}
            }

        return {
            "decision": "APPROVE",
            "reason": "Fraud metrics within safe bounds.",
            "evidence": {"rto_risk": rto_risk}
        }

class AgentEngine:
    def __init__(self):
        self.activities: List[Dict[str, Any]] = []
        self.subscribers: List[asyncio.Queue] = []

    def log_activity(self, agent: str, read: List[str], wrote: List[str], handed_off_to: str, reasoning: str, provider: str = "mock", model: str = "mock-model", latency_ms: int = 0):
        activity = {
            "agent": agent,
            "read": read,
            "wrote": wrote,
            "handed_off_to": handed_off_to,
            "timestamp": datetime.utcnow().isoformat(),
            "reasoning": reasoning,
            "provider": provider,
            "model": model,
            "latency_ms": latency_ms
        }
        self.activities.append(activity)
        for q in self.subscribers:
            asyncio.create_task(q.put(activity))
        return activity

    async def broadcast_event(self, event_type: str, source_agent: str, payload: dict):
        db: Session = SessionLocal()
        try:
            EventRepository.create(db, event_type=event_type, source_agent=source_agent, payload=json.dumps(payload))
        finally:
            db.close()

        target_agent = self.route_event(event_type)
        reasoning = llm_adapter.invoke(target_agent, f"Event received: {event_type} with payload {payload}")

        self.log_activity(
            agent=target_agent,
            read=[f"events.{event_type}", "store_state"],
            wrote=[f"agent_actions.{target_agent}"],
            handed_off_to="Sentinel" if target_agent != "Sentinel" else "None",
            reasoning=reasoning,
            provider="mock",
            model="mock-model",
            latency_ms=12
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
            "price_update_proposed": "Sentinel",
            "inventory_risk": "Ops & Pricing"
        }
        return routing_map.get(event_type, "Sentinel")

engine = AgentEngine()
