import pytest
from fastapi.testclient import TestClient
from backend.main import app
from seed.seed import seed_database

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    seed_database()
    yield

def test_dynamic_negotiation_outcomes_and_computation():
    # 1. Test SKU-JKT-001 (aging stock -> awaiting_approval)
    res1 = client.post("/demo/negotiate", json={"sku": "SKU-JKT-001"})
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["sku"] == "SKU-JKT-001"
    assert data1["outcome"] == "awaiting_approval"
    assert "thr_sku-jkt-001_awaiting_approval_" in data1["thread_id"]
    assert len(data1["messages"]) >= 4
    # Check that computed numbers appear in message text
    msg_text_combined = " ".join([m["message"] for m in data1["messages"]])
    assert "%" in msg_text_combined
    assert "$" in msg_text_combined

    # 2. Test SKU-APP-002 (new stock / healthy margin -> approved)
    res2 = client.post("/demo/negotiate", json={"sku": "SKU-APP-002"})
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["sku"] == "SKU-APP-002"
    assert data2["outcome"] == "approved"
    assert "thr_sku-app-002_approved_" in data2["thread_id"]
    assert data2["thread_id"] != data1["thread_id"]

    # 3. Test SKU-JKT-002 (thin margin / escalation -> escalated)
    res3 = client.post("/demo/negotiate", json={"sku": "SKU-JKT-002"})
    assert res3.status_code == 200
    data3 = res3.json()
    assert data3["sku"] == "SKU-JKT-002"
    assert data3["outcome"] == "escalated"
    assert "thr_sku-jkt-002_escalated_" in data3["thread_id"]

    # 4. Test GET /negotiations
    res_list = client.get("/negotiations")
    assert res_list.status_code == 200
    threads = res_list.json()
    assert len(threads) >= 3
    for t in threads:
        assert "id" in t
        assert "sku" in t
        assert "outcome" in t
        assert "created_at" in t

    # 5. Test GET /negotiations/{id}
    thread_id = data1["thread_id"]
    res_detail = client.get(f"/negotiations/{thread_id}")
    assert res_detail.status_code == 200
    detail = res_detail.json()
    assert detail["thread_id"] == thread_id
    assert detail["sku"] == "SKU-JKT-001"
    assert detail["outcome"] == "awaiting_approval"
    assert len(detail["messages"]) == len(data1["messages"])
