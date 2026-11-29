import pytest
from fastapi.testclient import TestClient
from backend.main import app
from seed.seed import seed_database
from backend.agent_registry import AGENT_DEFINITIONS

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
