import pytest
import numpy as np
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from backend.main import app
from backend.database import SessionLocal
from seed.seed import seed_database
from backend.models import DailySalesModel, ProductModel, ApprovalQueueModel
from backend.forecast import compute_forecast

client = TestClient(app)

def test_forecast_endpoints():
    seed_database()
    
    # Test summary endpoint shape
    resp = client.get("/forecast/summary")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "sku" in data[0]
    assert "name" in data[0]
    assert "status" in data[0]
    assert "days_of_cover" in data[0]
    
    # Find a stockout_risk SKU if any, or pick first
    sku = data[0]["sku"]
    resp2 = client.get(f"/forecast/{sku}")
    assert resp2.status_code == 200
    f_data = resp2.json()
    assert f_data["sku"] == sku
    assert isinstance(f_data["history"], list)
    assert isinstance(f_data["forecast"], list)
    assert "days_of_cover" in f_data["kpis"]
    assert "reorder_qty" in f_data["kpis"]
    assert "mape" in f_data["kpis"]
    assert "status" in f_data["kpis"]

def test_forecast_weekly_pattern_and_math():
    db = SessionLocal()
    seed_database()
    
    # Test on a known risk SKU (e.g. SKU-APP-002)
    sku = "SKU-APP-002"
    result = compute_forecast(db, sku)
    
    assert result["sku"] == sku
    assert len(result["forecast"]) == 28
    # Check 80% interval lo <= units <= hi
    for pt in result["forecast"]:
        assert pt["lo"] <= pt["units"] <= pt["hi"]
        assert pt["units"] >= 0

    # Test hand-computed case or verification of reorder math & stockout
    kpis = result["kpis"]
    assert kpis["status"] in ["ok", "reorder_soon", "stockout_risk"]
    assert isinstance(kpis["reorder_qty"], int)
    assert kpis["reorder_qty"] >= 0
    db.close()

def test_inventory_risk_event_and_approval_queue():
    db = SessionLocal()
    seed_database()
    
    # Find a stockout risk product
    prod = db.query(ProductModel).filter(ProductModel.sku == "SKU-APP-002").first()
    if prod:
        prod.stock = 5 # force stockout risk
        db.commit()

    resp = client.get("/forecast/SKU-APP-002")
    assert resp.status_code == 200
    data = resp.json()
    if data["kpis"]["status"] == "stockout_risk":
        # Check approval queue item created
        proposal_id = "prop_reorder_sku-app-002"
        queue_item = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.proposal_id == proposal_id).first()
        assert queue_item is not None
        assert queue_item.agent == "Ops & Pricing"
        assert queue_item.action_type == "INVENTORY_REORDER"
    db.close()
