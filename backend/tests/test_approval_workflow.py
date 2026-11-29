import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.database import SessionLocal, init_db
from backend.models import ApprovalQueueModel, AuditLogModel, ProductModel
from seed.seed import seed_database

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    seed_database()
    yield

def test_approval_workflow_lifecycle():
    db = SessionLocal()
    # Create a pending queue item for price update
    prod = db.query(ProductModel).first()
    sku = prod.sku
    old_price = prod.price
    cost = prod.cost
    
    # Propose valid price update (e.g., small markup/markdown complying with profit guard)
    new_price = round(cost / (1.0 - 0.20), 2) # 20% margin
    
    queue_item = ApprovalQueueModel(
        proposal_id=f"prop_test_{sku}",
        agent="Ops & Pricing",
        action_type="price",
        payload=f'{{"sku": "{sku}", "old_value": {old_price}, "new_value": {new_price}, "thread_id": "thr_test_1"}}',
        status="pending"
    )
    db.add(queue_item)
    db.commit()
    db.refresh(queue_item)
    q_id = queue_item.id
    db.close()

    # 1. Test GET /queue
    res = client.get("/queue")
    assert res.status_code == 200
    items = res.json()
    target_item = next((i for i in items if i["id"] == q_id), None)
    assert target_item is not None
    assert target_item["action_type"] == "price"
    assert target_item["sku"] == sku

    # 2. Test POST /queue/{id}/approve
    res_approve = client.post(f"/queue/{q_id}/approve")
    assert res_approve.status_code == 200
    app_data = res_approve.json()
    assert app_data["item"]["status"] == "approved"
    assert "changed_entity" in app_data
    assert "audit_entry" in app_data

    # 3. Test GET /products/{sku} reflects change immediately
    res_prod = client.get(f"/products/{sku}")
    assert res_prod.status_code == 200
    p_data = res_prod.json()
    assert p_data["price"] == new_price
    assert p_data["previous_price"] == old_price
    assert p_data["updated_by"] == "Ops & Pricing"
    assert p_data["updated_at"] is not None

    # 4. Test GET /audit has entry
    res_audit = client.get("/audit")
    assert res_audit.status_code == 200
    audits = res_audit.json()
    assert len(audits) > 0
    latest_audit = audits[0]
    audit_id = latest_audit["id"]

    # 5. Test POST /audit/{id}/rollback
    res_rollback = client.post(f"/audit/{audit_id}/rollback")
    assert res_rollback.status_code == 200
    rb_data = res_rollback.json()
    assert "audit_entry" in rb_data
    assert "restored_entity" in rb_data

    # Verify price is restored
    res_prod_restored = client.get(f"/products/{sku}")
    assert res_prod_restored.json()["price"] == old_price


def test_unsafe_approve_refusal():
    db = SessionLocal()
    prod = db.query(ProductModel).first()
    sku = prod.sku
    cost = prod.cost
    
    # Propose severe markdown violating margin floor (e.g., price below cost or extremely low margin)
    bad_price = cost * 0.9 # below cost!
    
    queue_item = ApprovalQueueModel(
        proposal_id=f"prop_unsafe_{sku}",
        agent="Ops & Pricing",
        action_type="price",
        payload=f'{{"sku": "{sku}", "old_value": {prod.price}, "new_value": {bad_price}, "thread_id": "thr_unsafe"}}',
        status="pending"
    )
    db.add(queue_item)
    db.commit()
    db.refresh(queue_item)
    q_id = queue_item.id
    db.close()

    # Try to approve unsafe price change -> should return 409 Conflict
    res = client.post(f"/queue/{q_id}/approve")
    assert res.status_code == 409
    assert "sentinel blocked" in res.json()["detail"].lower()


def test_reject_queue_item():
    db = SessionLocal()
    prod = db.query(ProductModel).first()
    sku = prod.sku
    
    queue_item = ApprovalQueueModel(
        proposal_id=f"prop_reject_{sku}",
        agent="Merchant Co-Pilot",
        action_type="bundle",
        payload=f'{{"sku": "{sku}", "bundle": "Summer Kit", "thread_id": "thr_reject"}}',
        status="pending"
    )
    db.add(queue_item)
    db.commit()
    db.refresh(queue_item)
    q_id = queue_item.id
    db.close()

    res = client.post(f"/queue/{q_id}/reject", json={"reason": "Not profitable enough"})
    assert res.status_code == 200
    data = res.json()
    assert data["item"]["status"] == "rejected"
    assert "audit_entry" in data
