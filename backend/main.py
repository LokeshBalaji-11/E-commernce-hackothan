import time
import asyncio
import json
from fastapi import FastAPI, Depends, Query, Request
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from backend.config import load_environment
load_environment()

from backend.database import get_db, init_db
from backend.repositories import (
    ProductRepository, OrderRepository, ReturnRepository,
    EventRepository, AuditRepository, ApprovalRepository
)
from seed.seed import seed_database
from backend.engine import engine, SentinelGuard
from backend.llm_router import llm_router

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


@app.get("/llm/status")
def llm_status():
    return llm_router.get_status()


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


@app.post("/event-bus/publish")
async def publish_event(data: dict):
    event_type = data.get("event_type", "search")
    source_agent = data.get("source_agent", "Storefront")
    payload = data.get("payload", {})
    result = await engine.broadcast_event(event_type, source_agent, payload)
    return {"status": "success", "routed": result}


@app.post("/sentinel/evaluate-price")
def evaluate_price(data: dict):
    sku = data.get("sku", "SKU-TEST")
    cost = float(data.get("cost", 50.0))
    proposed_price = float(data.get("proposed_price", 55.0))
    original_price = float(data.get("original_price", 60.0))
    evaluation = SentinelGuard.evaluate_price_change(sku, cost, proposed_price, original_price)

    engine.log_activity(
        agent="Sentinel",
        read=[f"products.{sku}", "policies.yaml"],
        wrote=[f"approval_queue.{sku}"],
        handed_off_to="Human" if evaluation["decision"] == "BLOCK" else "None",
        reasoning=evaluation["reason"],
        provider="mock",
        model="mock-model",
        latency_ms=5
    )
    return evaluation


@app.post("/sentinel/evaluate-refund")
def evaluate_refund(data: dict):
    amount = float(data.get("amount", 50.0))
    evaluation = SentinelGuard.evaluate_refund(amount)
    return evaluation


@app.post("/sentinel/evaluate-fraud")
def evaluate_fraud(data: dict):
    rto_risk = float(data.get("rto_risk", 0.1))
    is_suspicious = bool(data.get("is_suspicious", False))
    evaluation = SentinelGuard.evaluate_fraud(rto_risk, is_suspicious)
    return evaluation


@app.get("/stream")
async def sse_stream(request: Request):
    q = asyncio.Queue()
    engine.subscribers.append(q)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'status': 'connected', 'timestamp': '2026-03-05T00:00:00Z'})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    activity = await asyncio.wait_for(q.get(), timeout=15.0)
                    yield f"data: {json.dumps(activity)}\n\n"
                except asyncio.TimeoutError:
                    yield f"data: {json.dumps({'ping': True})}\n\n"
        finally:
            if q in engine.subscribers:
                engine.subscribers.remove(q)

    return StreamingResponse(event_generator(), media_type="text/event-stream")
