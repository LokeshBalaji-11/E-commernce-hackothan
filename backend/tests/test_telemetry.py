import pytest
import json
from fastapi.testclient import TestClient
from backend.main import app
from seed.seed import seed_database
from backend.agent_registry import AGENT_DEFINITIONS
from backend.database import get_db
from backend.repositories import ApprovalRepository

client = TestClient(app)

def test_agents_status_and_llm_stats():
    seed_database()
    
    # Test GET /agents/status
    resp = client.get("/agents/status")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) == 5
    
    agents = [item["agent"] for item in data]
    for expected in ["Concierge", "Merchant Co-Pilot", "Ops & Pricing", "Fulfillment & CX", "Sentinel"]:
        assert expected in agents

    for item in data:
        assert "role" in item
        assert "status" in item
        assert "tools" in item
        assert isinstance(item["tools"], list)
        assert "handles_events" in item
        assert isinstance(item["handles_events"], list)

    # Test GET /llm/stats
    resp2 = client.get("/llm/stats")
    assert resp2.status_code == 200
    stats = resp2.json()
    assert "mode" in stats
    assert "providers" in stats
    assert "groq" in stats["providers"]
    assert "gemini" in stats["providers"]
    assert "cache_hits" in stats
    assert "recent" in stats
    assert isinstance(stats["recent"], list)

def test_concierge_chat_and_negotiation():
    seed_database()
    
    # Test Concierge chat
    resp = client.post("/agents/concierge/chat", json={"message": "Find me a wool overcoat"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["agent"] == "Concierge"
    assert "response" in data
    assert "provider" in data
    assert "model" in data
    assert "latency_ms" in data

    # Test Negotiation message
    resp2 = client.post("/agents/negotiation/message", json={
        "thread_id": "thr_test_01",
        "agent": "Ops & Pricing",
        "message": "Proposing 10% markdown on SKU-JKT-001"
    })
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["agent"] == "Ops & Pricing"
    assert data2["thread_id"] == "thr_test_01"
    assert "provider" in data2
    assert "model" in data2
    assert "latency_ms" in data2


def test_approval_queue_workflow():
    seed_database()
    db = next(get_db())
    
    item = ApprovalRepository.create(
        db,
        proposal_id="PROP_TEST_01",
        agent="Ops & Pricing",
        action_type="PRICE_UPDATE",
        payload=json.dumps({"sku": "SKU-JKT-001", "price": 150.0, "old_value": 199.0, "new_value": 150.0})
    )
    item_id = item.id
    db.close()

    resp = client.get("/queue")
    assert resp.status_code == 200
    queue_list = resp.json()
    found = [q for q in queue_list if q["id"] == item_id]
    assert len(found) == 1

    resp_app = client.post(f"/queue/{item_id}/approve")
    assert resp_app.status_code == 200
    app_data = resp_app.json()
    assert app_data["item"]["status"] == "approved"
    assert "audit_entry" in app_data

    prod_resp = client.get("/products")
    prod_list = prod_resp.json()
    prod = [p for p in prod_list if p["sku"] == "SKU-JKT-001"][0]
    assert prod["price"] == 150.0

    audit_resp = client.get("/audit")
    assert audit_resp.status_code == 200
    audits = audit_resp.json()
    assert len(audits) > 0
    audit_id = audits[0]["id"]

    rollback_resp = client.post(f"/audit/{audit_id}/rollback")
    assert rollback_resp.status_code == 200
    
    prod_resp2 = client.get("/products")
    prod_list2 = prod_resp2.json()
    prod2 = [p for p in prod_list2 if p["sku"] == "SKU-JKT-001"][0]
    assert prod2["price"] == 199.0

    item2 = next(get_db())
    rej_item = ApprovalRepository.create(
        item2,
        proposal_id="PROP_TEST_02",
        agent="Ops & Pricing",
        action_type="PRICE_UPDATE",
        payload=json.dumps({"sku": "SKU-JKT-002", "price": 50.0})
    )
    rej_id = rej_item.id
    item2.close()

    resp_rej = client.post(f"/queue/{rej_id}/reject", json={"reason": "Too low"})
    assert resp_rej.status_code == 200
    assert resp_rej.json()["item"]["status"] == "rejected"

    item3 = next(get_db())
    unsafe_item = ApprovalRepository.create(
        item3,
        proposal_id="PROP_TEST_UNSAFE",
        agent="Ops & Pricing",
        action_type="PRICE_UPDATE",
        payload=json.dumps({"sku": "SKU-JKT-001", "price": 51.0, "old_value": 150.0, "new_value": 51.0})
    )
    unsafe_id = unsafe_item.id
    item3.close()

    resp_unsafe = client.post(f"/queue/{unsafe_id}/approve")
    assert resp_unsafe.status_code == 409
