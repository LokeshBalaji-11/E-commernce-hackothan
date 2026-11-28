import pytest
import asyncio
from fastapi.testclient import TestClient
from backend.main import app
from backend.engine import engine, SentinelGuard

client = TestClient(app)

def test_profit_guard_margin_floor():
    # Cost = 100, Price = 110 -> Margin = 9.0% (< 12% floor) -> BLOCK
    eval_fail = SentinelGuard.evaluate_price_change("SKU-TEST", 100.0, 110.0)
    assert eval_fail["decision"] == "BLOCK"
    assert "Margin" in eval_fail["reason"]

    # Cost = 100, Price = 130 -> Margin = 23.0% (> 12% floor) -> APPROVE
    eval_pass = SentinelGuard.evaluate_price_change("SKU-TEST", 100.0, 130.0)
    assert eval_pass["decision"] == "APPROVE"

def test_event_bus_routing():
    response = client.post("/event-bus/publish", json={
        "event_type": "return",
        "source_agent": "Customer",
        "payload": {"order_id": "ORD-0001", "reason": "tight shoulders"}
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["routed"]["target_agent"] == "Fulfillment & CX"

    # Verify activity was recorded
    assert len(engine.activities) > 0
    latest_activity = engine.activities[-1]
    assert latest_activity["agent"] == "Fulfillment & CX"
    assert "events.return" in latest_activity["read"]

def test_sentinel_endpoint():
    response = client.post("/sentinel/evaluate-price", json={
        "sku": "SKU-JKT-002",
        "cost": 85.0,
        "proposed_price": 86.0 # Margin = 1.1%
    })
    assert response.status_code == 200
    data = response.json()
    assert data["decision"] == "BLOCK"
