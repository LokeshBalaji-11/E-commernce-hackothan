import time
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func
from backend.main import app
from backend.database import SessionLocal
from backend.models import ProductModel, OrderModel, ReturnModel, ReviewModel, InventoryModel
from seed.seed import seed_database

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_seed():
    seed_database()

def test_products_count_and_unsold():
    db = SessionLocal()
    products = db.query(ProductModel).all()
    assert len(products) >= 25, f"Expected at least 25 products, got {len(products)}"

    # Check 4 SKUs unsold 45+ days
    unsold_45 = db.query(InventoryModel).filter(InventoryModel.age_days >= 45).all()
    assert len(unsold_45) >= 4, f"Expected at least 4 SKUs unsold 45+ days, got {len(unsold_45)}"
    db.close()

def test_orders_count_and_cod():
    db = SessionLocal()
    orders = db.query(OrderModel).all()
    assert len(orders) >= 200, f"Expected at least 200 orders, got {len(orders)}"

    risky_cod = db.query(OrderModel).filter(OrderModel.payment_method == "COD", OrderModel.status == "rto_risk").all()
    assert len(risky_cod) >= 15, f"Expected at least 15 risky COD orders, got {len(risky_cod)}"
    db.close()

def test_jacket_tight_shoulders_returns():
    db = SessionLocal()
    tight_returns = db.query(ReturnModel).filter(ReturnModel.reason_text == "tight shoulders").all()
    assert len(tight_returns) >= 8, f"Expected at least 8 returns citing 'tight shoulders', got {len(tight_returns)}"
    db.close()

def test_suspicious_reviews():
    db = SessionLocal()
    suspicious = db.query(ReviewModel).filter(ReviewModel.is_suspicious == True).all()
    assert len(suspicious) >= 10, f"Expected at least 10 suspicious reviews, got {len(suspicious)}"
    db.close()

def test_demo_reset_speed():
    start = time.time()
    response = client.post("/demo/reset")
    duration = time.time() - start
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["duration_seconds"] < 3.0, f"Reset took {data['duration_seconds']}s, exceeding 3s limit"
