import pytest
import os
from fastapi.testclient import TestClient
from backend.main import app
from backend.database import SessionLocal
from backend.models import EventModel
from backend.engine import engine, SentinelGuard
from backend.llm_router import llm_router

client = TestClient(app)

def test_event_persistence():
    # Publish event
    response = client.post("/event-bus/publish", json={
        "event_type": "order",
        "source_agent": "Storefront",
        "payload": {"order_id": "ORD-TEST-999"}
    })
    assert response.status_code == 200

    # Verify event is in database events table
    db = SessionLocal()
    event = db.query(EventModel).filter(EventModel.event_type == "order").order_by(EventModel.id.desc()).first()
    assert event is not None
    assert event.source_agent == "Storefront"
    db.close()

def test_sentinel_comprehensive_checks():
    # 1. Discount check (max_discount_pct: 0.35)
    # Original $100, Proposed $60 -> 40% discount -> BLOCK
    disc_block = SentinelGuard.evaluate_price_change("SKU-1", 40.0, 60.0, 100.0)
    assert disc_block["decision"] == "BLOCK"
    assert "discount" in disc_block["reason"].lower()

    # Original $100, Proposed $80 -> 20% discount & margin check -> APPROVE
    disc_approve = SentinelGuard.evaluate_price_change("SKU-1", 40.0, 80.0, 100.0)
    assert disc_approve["decision"] == "APPROVE"

    # 2. Refund limit check (max_refund_limit: $250.0)
    ref_norm = SentinelGuard.evaluate_refund(150.0)
    assert ref_norm["decision"] == "APPROVE"

    ref_human = SentinelGuard.evaluate_refund(300.0)
    assert ref_human["decision"] == "NEEDS_HUMAN"
    assert "limit" in ref_human["reason"].lower()

    # 3. Fraud flags check (high_risk_cod_threshold: 0.80)
    fraud_block = SentinelGuard.evaluate_fraud(0.85, False)
    assert fraud_block["decision"] == "BLOCK"

    fraud_human = SentinelGuard.evaluate_fraud(0.1, True)
    assert fraud_human["decision"] == "NEEDS_HUMAN"

    fraud_pass = SentinelGuard.evaluate_fraud(0.2, False)
    assert fraud_pass["decision"] == "APPROVE"

def test_agent_activity_telemetry():
    client.post("/event-bus/publish", json={
        "event_type": "search",
        "source_agent": "User",
        "payload": {"query": "wool jacket"}
    })
    assert len(engine.activities) > 0
    act = engine.activities[-1]
    assert "provider" in act
    assert "model" in act
    assert "latency_ms" in act
    assert act["provider"] == "mock"

def test_llm_status_endpoint():
    response = client.get("/llm/status")
    assert response.status_code == 200
    data = response.json()
    assert "gemini_configured" in data
    assert "groq_configured" in data
    assert "mode" in data

def test_llm_router_complete_and_replay():
    os.environ["LLM_MODE"] = "replay"
    res = llm_router.complete("agent_reasoning", [{"role": "user", "content": "hello"}])
    assert res is not None
    assert "response" in res
    os.environ["LLM_MODE"] = "mock"
