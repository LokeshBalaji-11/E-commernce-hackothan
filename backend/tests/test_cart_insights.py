import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.database import get_db, SessionLocal
from backend.models import ProductModel, ReviewModel, InventoryModel
from seed.seed import seed_database

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    seed_database()

def test_cart_insights_basic():
    response = client.post("/cart/insights", json={
        "items": [{"sku": "SKU-JKT-001", "qty": 1}]
    })
    assert response.status_code == 200
    data = response.json()
    assert "lines" in data
    assert "cart" in data
    assert "economics" in data
    assert len(data["lines"]) == 1
    assert data["lines"][0]["sku"] == "SKU-JKT-001"
    assert data["economics"]["revenue"] > 0
    assert data["economics"]["status"] == "profit"

def test_cart_insights_loss_status():
    db = SessionLocal()
    prod = db.query(ProductModel).filter(ProductModel.sku == "SKU-JKT-001").first()
    if prod:
        prod.price = 50.0  # Cost is higher (e.g. 120)
        prod.cost = 120.0
        db.commit()
    db.close()

    response = client.post("/cart/insights", json={
        "items": [{"sku": "SKU-JKT-001", "qty": 1}]
    })
    assert response.status_code == 200
    data = response.json()
    assert data["economics"]["status"] == "loss"
    assert data["economics"]["sentinel_verdict"] == "BLOCK"
