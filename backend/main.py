import time
from fastapi import FastAPI, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from backend.database import get_db, init_db
from backend.repositories import (
    ProductRepository, OrderRepository, ReturnRepository,
    EventRepository, AuditRepository, ApprovalRepository
)
from seed.seed import seed_database

app = FastAPI(title="CommerceOS", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "commerceos-backend", "version": "0.1.0"}


@app.get("/products")
def get_products(db: Session = Depends(get_db)):
    return ProductRepository.get_all(db)


@app.get("/orders")
def get_orders(db: Session = Depends(get_db)):
    return OrderRepository.get_all(db)


@app.get("/returns")
def get_returns(db: Session = Depends(get_db)):
    return ReturnRepository.get_all(db)


@app.get("/events")
def get_events(db: Session = Depends(get_db)):
    return EventRepository.get_all(db)


@app.post("/demo/reset")
def demo_reset():
    start_time = time.time()
    seed_database()
    duration = time.time() - start_time
    return {"status": "success", "message": "Database reset successfully", "duration_seconds": round(duration, 4)}


@app.post("/demo/simulate-returns")
def simulate_returns(n: int = Query(5, ge=1, le=50), db: Session = Depends(get_db)):
    event = EventRepository.create(
        db,
        event_type="SIMULATE_RETURNS",
        source_agent="Fulfillment & CX",
        payload=f'{{"simulated_returns_count": {n}}}'
    )
    return {"status": "success", "simulated_returns": n, "event_id": event.id}


@app.post("/demo/age-inventory")
def age_inventory(days: int = Query(7, ge=1, le=365), db: Session = Depends(get_db)):
    event = EventRepository.create(
        db,
        event_type="AGE_INVENTORY",
        source_agent="Ops & Pricing",
        payload=f'{{"added_days": {days}}}'
    )
    return {"status": "success", "inventory_aged_by_days": days, "event_id": event.id}
