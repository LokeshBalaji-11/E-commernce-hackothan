import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from backend.main import app
from backend.database import SessionLocal
from backend.models import ProductModel, ReviewModel, EventModel, ApprovalQueueModel
from backend.review_intel import assign_themes_to_comment, compute_review_intel_for_product

client = TestClient(app)

def test_keyword_assignment():
    assert "Fit" in assign_themes_to_comment("The shoulders feel tight and runs small.")
    assert "Quality" in assign_themes_to_comment("The zipper broke immediately.")
    assert "Color" in assign_themes_to_comment("The color different from online.")
    assert "Shipping" in assign_themes_to_comment("Delivery was late and delayed.")
    assert "Material" in assign_themes_to_comment("Fabric is thin and cheap fabric.")

def test_trend_math_and_intel():
    db = SessionLocal()
    # Create test product & reviews
    prod = ProductModel(sku="SKU-TEST-INTEL", name="Test Item", category="Apparel", cost=10.0, price=20.0, margin=0.5, stock=10)
    db.add(prod)
    db.commit()
    db.refresh(prod)

    now = datetime.utcnow()
    # Add 10 fit reviews in last 30 days, 2 in prev 30 days -> trend "up"
    for _ in range(10):
        db.add(ReviewModel(review_id=f"REV-T1-{_}", product_id=prod.id, rating=2, comment="runs small and tight", created_at=now - timedelta(days=5)))
    for _ in range(2):
        db.add(ReviewModel(review_id=f"REV-T2-{_}", product_id=prod.id, rating=3, comment="slightly tight", created_at=now - timedelta(days=40)))
    db.commit()

    intel, spike_theme, trend_pct = compute_review_intel_for_product(db, prod.id, "SKU-TEST-INTEL")
    assert intel["total_reviews"] == 12
    fit_theme = next(t for t in intel["themes"] if t["theme"] == "Fit")
    assert fit_theme["count"] == 12
    assert fit_theme["trend"] == "up"
    assert fit_theme["trend_pct"] == 400.0 # (10 - 2) / 2 * 100
    assert len(fit_theme["quotes"]) <= 2
    assert all(len(q.split()) <= 15 for q in fit_theme["quotes"])
    assert intel["suggested_fix"] == "Add a sizing note: runs small, size up"
    db.close()

def test_review_intel_endpoints_and_spike_queue():
    # Hit endpoint for SKU-JKT-001 which has seeded spike
    response = client.get("/products/SKU-JKT-001/review-intel")
    assert response.status_code == 200
    data = response.json()
    assert data["sku"] == "SKU-JKT-001"
    assert "total_reviews" in data
    assert "themes" in data
    assert "suggested_fix" in data

    # Verify event and approval queue item generated for spike
    db = SessionLocal()
    event = db.query(EventModel).filter(EventModel.event_type == "review_theme_spike").order_by(EventModel.id.desc()).first()
    assert event is not None

    approval = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.action_type == "REVIEW_INTEL_FIX").order_by(ApprovalQueueModel.id.desc()).first()
    assert approval is not None
    db.close()

    # Test global summary endpoint
    summary_resp = client.get("/review-intel/summary")
    assert summary_resp.status_code == 200
    summary_data = summary_resp.json()
    assert "themes" in summary_data
    assert "spikes" in summary_data
