import time
import asyncio
import json
from typing import Optional, List
from pydantic import BaseModel
from fastapi import FastAPI, Depends, Query, Request, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime
from backend.config import load_environment
load_environment()

from backend.database import get_db, init_db
from backend.repositories import (
    ProductRepository, OrderRepository, ReturnRepository,
    EventRepository, AuditRepository, ApprovalRepository
)
from seed.seed import seed_database
from backend.engine import engine, SentinelGuard, load_policies
from backend.models import ApprovalQueueModel, NegotiationThreadModel, NegotiationMessageModel, SnapshotModel, AuditLogModel
from backend.llm_router import llm_router
from backend.review_intel import compute_review_intel_for_product, get_global_review_intel_summary, SUGGESTED_FIX_MAP
from backend.forecast import get_forecast_for_sku, get_forecast_summary
from backend.telemetry import register_telemetry_endpoints

app = FastAPI(title="CommerceOS", version="0.1.0")

register_telemetry_endpoints(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def safe_broadcast(event_type: str, source: str, payload: dict):
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(engine.broadcast_event(event_type, source, payload))
    except RuntimeError:
        pass


@app.get("/products/{sku}/review-intel")
def get_product_review_intel_endpoint(sku: str, db: Session = Depends(get_db)):
    product = ProductRepository.get_by_sku(db, sku)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    intel, spike_theme, trend_pct = compute_review_intel_for_product(db, product.id, sku)
    
    for t in intel["themes"]:
        if t["theme"].lower() == (spike_theme or "").lower() and t["count"] >= 8 and t["trend"] == "up":
            event_payload = {"sku": sku, "theme": t["theme"], "count": t["count"], "trend_pct": t["trend_pct"]}
            EventRepository.create(db, event_type="review_theme_spike", source_agent="Merchant Co-Pilot", payload=json.dumps(event_payload))
            
            fix_text = SUGGESTED_FIX_MAP.get(t["theme"].lower(), "Apply review fix recommendation")
            proposal_id = f"prop_spike_{sku.lower()}_{t['theme'].lower()}"
            
            existing_prop = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.proposal_id == proposal_id).first()
            if not existing_prop:
                ApprovalRepository.create(
                    db,
                    proposal_id=proposal_id,
                    agent="Merchant Co-Pilot",
                    action_type="REVIEW_INTEL_FIX",
                    payload=json.dumps({"sku": sku, "theme": t["theme"], "suggested_fix": fix_text})
                )
            break

    return {
        "sku": intel["sku"],
        "total_reviews": intel["total_reviews"],
        "themes": intel["themes"],
        "suggested_fix": intel["suggested_fix"]
    }

@app.get("/review-intel/summary")
def get_review_intel_summary_endpoint(db: Session = Depends(get_db)):
    return get_global_review_intel_summary(db)

@app.get("/forecast/summary")
def get_forecast_summary_endpoint(db: Session = Depends(get_db)):
    return get_forecast_summary(db)

@app.get("/forecast/{sku}")
def get_forecast_sku_endpoint(sku: str, db: Session = Depends(get_db)):
    product = ProductRepository.get_by_sku(db, sku)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    forecast_result = get_forecast_for_sku(db, product.id, sku)
    status = forecast_result["kpis"]["status"]
    reorder_qty = forecast_result["kpis"]["reorder_qty"]

    if status == "stockout_risk":
        event_payload = {"sku": sku, "days_of_cover": forecast_result["kpis"]["days_of_cover"], "reorder_qty": reorder_qty}
        EventRepository.create(db, event_type="inventory_risk", source_agent="Ops & Pricing", payload=json.dumps(event_payload))

        reorder_value = reorder_qty * product.cost
        evaluation = SentinelGuard.evaluate_reorder(reorder_value)

        proposal_id = f"prop_reorder_{sku.lower()}"
        existing_prop = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.proposal_id == proposal_id).first() if 'ApprovalQueueModel' in globals() else None
        if not existing_prop:
            ApprovalRepository.create(
                db,
                proposal_id=proposal_id,
                agent="Ops & Pricing",
                action_type="INVENTORY_REORDER",
                payload=json.dumps({
                    "sku": sku,
                    "reorder_qty": reorder_qty,
                    "reorder_value": reorder_value,
                    "sentinel_decision": evaluation["decision"],
                    "sentinel_reason": evaluation["reason"]
                })
            )

    return forecast_result


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "commerceos-backend", "version": "0.1.0"}


@app.get("/llm/status")
def llm_status():
    return llm_router.get_status()


def serialize_product(product):
    return {
        "id": product.id,
        "sku": product.sku,
        "name": product.name,
        "category": product.category,
        "cost": product.cost,
        "price": product.price,
        "previous_price": product.previous_price,
        "bundle": product.bundle,
        "sizing_flag": product.sizing_flag,
        "updated_by": product.updated_by,
        "updated_at": product.updated_at.isoformat() if product.updated_at else None,
        "margin": product.margin,
        "stock": product.stock,
        "created_at": product.created_at.isoformat() if product.created_at else None
    }


@app.get("/products")
def get_products(db: Session = Depends(get_db)):
    products = ProductRepository.get_all(db)
    return [serialize_product(p) for p in products]


@app.get("/products/{sku}")
def get_product_by_sku(sku: str, db: Session = Depends(get_db)):
    product = ProductRepository.get_by_sku(db, sku)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(product)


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
        payload=json.dumps({"simulated_returns_count": n})
    )
    return {"status": "success", "simulated_returns": n, "event_id": event.id}


@app.post("/demo/age-inventory")
def age_inventory(days: int = Query(7, ge=1, le=365), db: Session = Depends(get_db)):
    event = EventRepository.create(
        db,
        event_type="AGE_INVENTORY",
        source_agent="Ops & Pricing",
        payload=json.dumps({"added_days": days})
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


@app.post("/agents/concierge/chat")
def concierge_chat(data: dict, db: Session = Depends(get_db)):
    user_msg = data.get("message", "Hello")
    start_time = time.time()
    res = llm_router.complete("agent_reasoning", [{"role": "user", "content": user_msg}])
    latency = res.get("latency_ms", int((time.time() - start_time) * 1000))
    provider = res.get("provider", "mock")
    model = res.get("model", "mock-model")
    response_obj = res.get("response", {})
    response_text = response_obj.get("result", str(response_obj)) if isinstance(response_obj, dict) else str(response_obj)

    engine.log_activity(
        agent="Concierge",
        read=["product_catalog", "store_state"],
        wrote=["concierge_chat"],
        handed_off_to="None",
        reasoning=response_text,
        provider=provider,
        model=model,
        latency_ms=latency
    )
    return {
        "agent": "Concierge",
        "response": response_text,
        "provider": provider,
        "model": model,
        "latency_ms": latency
    }


@app.post("/agents/negotiation/message")
def negotiation_message(data: dict, db: Session = Depends(get_db)):
    thread_id = data.get("thread_id", "thr_default")
    agent_name = data.get("agent", "Ops & Pricing")
    msg_text = data.get("message", "Proposing pricing adjustment.")

    start_time = time.time()
    res = llm_router.complete("agent_reasoning", [{"role": "user", "content": msg_text}])
    latency = res.get("latency_ms", int((time.time() - start_time) * 1000))
    provider = res.get("provider", "mock")
    model = res.get("model", "mock-model")

    thread = db.query(NegotiationThreadModel).filter(NegotiationThreadModel.thread_id == thread_id).first()
    if not thread:
        thread = NegotiationThreadModel(thread_id=thread_id, topic=data.get("topic", "Pricing & Margin Negotiation"), status="active")
        db.add(thread)
        db.commit()
        db.refresh(thread)

    msg = NegotiationMessageModel(
        thread_id=thread.id,
        agent=agent_name,
        message=msg_text,
        provider=provider,
        model=model,
        latency_ms=latency
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    engine.log_activity(
        agent=agent_name,
        read=[f"negotiation.{thread_id}"],
        wrote=[f"negotiation_messages.{thread_id}"],
        handed_off_to="Sentinel",
        reasoning=msg_text,
        provider=provider,
        model=model,
        latency_ms=latency
    )

    return {
        "id": msg.id,
        "thread_id": thread_id,
        "agent": agent_name,
        "message": msg_text,
        "provider": provider,
        "model": model,
        "latency_ms": latency,
        "timestamp": msg.timestamp.isoformat()
    }


# --- Approval Queue, Audit, & Rollback Endpoints ---

@app.get("/queue")
def get_approval_queue(db: Session = Depends(get_db)):
    items = db.query(ApprovalQueueModel).order_by(ApprovalQueueModel.created_at.desc()).all()
    result = []
    for item in items:
        try:
            payload_data = json.loads(item.payload) if isinstance(item.payload, str) else item.payload
        except Exception:
            payload_data = {}
        
        raw_action = (item.action_type or "price").lower()
        if "price" in raw_action:
            action_type = "price"
        elif "bundle" in raw_action:
            action_type = "bundle"
        elif "sizing" in raw_action or "size" in raw_action:
            action_type = "sizing_note"
        elif "campaign" in raw_action:
            action_type = "campaign"
        else:
            action_type = raw_action

        result.append({
            "id": item.id,
            "thread_id": payload_data.get("thread_id", f"thr_{item.id}"),
            "sku": payload_data.get("sku"),
            "action_type": action_type,
            "old_value": payload_data.get("old_value"),
            "new_value": payload_data.get("new_value") or payload_data.get("price") or payload_data.get("bundle") or payload_data.get("sizing_note") or payload_data.get("reorder_qty"),
            "sentinel_verdict": payload_data.get("sentinel_decision", "PENDING"),
            "proposal_id": item.proposal_id,
            "agent": item.agent,
            "payload": payload_data,
            "status": item.status,
            "created_at": item.created_at.isoformat() if item.created_at else None
        })
    return result

@app.post("/queue/{id}/approve")
def approve_queue_item(id: int, db: Session = Depends(get_db)):
    item = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.id == id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Queue item not found")
    
    try:
        payload = json.loads(item.payload) if isinstance(item.payload, str) else item.payload
    except Exception:
        payload = {}
    
    sku = payload.get("sku")
    raw_action = (item.action_type or "").lower()
    
    if "price" in raw_action and sku:
        product = ProductRepository.get_by_sku(db, sku)
        if product:
            new_price = float(payload.get("new_value") or payload.get("price") or product.price)
            evaluation = SentinelGuard.evaluate_price_change(sku, product.cost, new_price, product.price)
            if evaluation["decision"] == "BLOCK":
                raise HTTPException(status_code=409, detail=f"Sentinel blocked approval: {evaluation['reason']}")
    
    state_snapshot = {
        "queue_item_id": item.id,
        "status": item.status,
        "payload": payload
    }
    if sku:
        p = ProductRepository.get_by_sku(db, sku)
        if p:
            state_snapshot["product_sku"] = sku
            state_snapshot["old_price"] = p.price
            state_snapshot["old_previous_price"] = p.previous_price
            state_snapshot["old_bundle"] = p.bundle
            state_snapshot["old_sizing_flag"] = p.sizing_flag
            state_snapshot["old_updated_by"] = p.updated_by

    snapshot_key = f"snapshot_queue_{item.id}_{int(time.time())}"
    snapshot_model = SnapshotModel(snapshot_key=snapshot_key, state_data=json.dumps(state_snapshot))
    db.add(snapshot_model)
    db.commit()

    changed_entity = {}
    if sku:
        product = ProductRepository.get_by_sku(db, sku)
        if product:
            changed_entity["sku"] = sku
            changed_entity["old_price"] = product.price
            
            if "price" in raw_action or "new_value" in payload or "price" in payload:
                new_p = float(payload.get("new_value") or payload.get("price") or product.price)
                product.previous_price = product.price
                product.price = new_p
                product.margin = (new_p - product.cost) / new_p if new_p > 0 else 0.0
                changed_entity["new_price"] = new_p
            
            if "bundle" in raw_action or "bundle" in payload:
                new_bundle = payload.get("bundle") or payload.get("new_value")
                product.bundle = new_bundle
                changed_entity["bundle"] = new_bundle

            if "sizing" in raw_action or "size" in raw_action or "sizing_note" in payload:
                new_sizing = payload.get("sizing_note") or payload.get("new_value")
                product.sizing_flag = new_sizing
                changed_entity["sizing_flag"] = new_sizing

            product.updated_by = item.agent
            product.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(product)
            changed_entity["product"] = serialize_product(product)

    item.status = "approved"
    db.commit()

    audit_entry = AuditLogModel(
        action=f"QUEUE_APPROVED_{item.action_type.upper()}",
        agent=item.agent or "Sentinel",
        details=f"Approved proposal {item.proposal_id} for SKU {sku}. Snapshot key: {snapshot_key}",
        status="approved"
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)

    safe_broadcast("queue.updated", "Sentinel", {"id": item.id, "status": "approved"})
    safe_broadcast("audit.created", "Sentinel", {"audit_id": audit_entry.id, "action": audit_entry.action})
    if sku:
        safe_broadcast("product.updated", "Sentinel", {"sku": sku})

    return {
        "item": {
            "id": item.id,
            "proposal_id": item.proposal_id,
            "status": item.status,
            "action_type": raw_action,
            "sku": sku
        },
        "changed_entity": changed_entity,
        "audit_entry": {
            "id": audit_entry.id,
            "action": audit_entry.action,
            "details": audit_entry.details,
            "timestamp": audit_entry.timestamp.isoformat() if audit_entry.timestamp else None
        }
    }

@app.post("/queue/{id}/reject")
def reject_queue_item(id: int, request_data: dict = None, db: Session = Depends(get_db)):
    item = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.id == id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Queue item not found")
    
    reason = (request_data or {}).get("reason", "Rejected by user / Sentinel")
    item.status = "rejected"
    db.commit()

    audit_entry = AuditLogModel(
        action="QUEUE_REJECTED",
        agent=item.agent or "Sentinel",
        details=f"Rejected proposal {item.proposal_id}: {reason}",
        status="rejected"
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)

    safe_broadcast("queue.updated", "Sentinel", {"id": item.id, "status": "rejected"})
    safe_broadcast("audit.created", "Sentinel", {"audit_id": audit_entry.id, "action": audit_entry.action})

    return {
        "item": {
            "id": item.id,
            "proposal_id": item.proposal_id,
            "status": item.status
        },
        "audit_entry": {
            "id": audit_entry.id,
            "action": audit_entry.action,
            "details": audit_entry.details,
            "timestamp": audit_entry.timestamp.isoformat() if audit_entry.timestamp else None
        }
    }

@app.get("/audit")
def get_audit_log(db: Session = Depends(get_db)):
    logs = db.query(AuditLogModel).order_by(AuditLogModel.timestamp.desc()).all()
    result = []
    for log in logs:
        result.append({
            "id": log.id,
            "action": log.action,
            "agent": log.agent,
            "details": log.details,
            "status": log.status,
            "timestamp": log.timestamp.isoformat() if log.timestamp else None
        })
    return result

@app.post("/audit/{id}/rollback")
def rollback_audit(id: int, db: Session = Depends(get_db)):
    audit_item = db.query(AuditLogModel).filter(AuditLogModel.id == id).first()
    if not audit_item:
        raise HTTPException(status_code=404, detail="Audit entry not found")
    
    snapshot = db.query(SnapshotModel).order_by(SnapshotModel.created_at.desc()).first()
    restored_entity = {}
    if snapshot:
        try:
            state = json.loads(snapshot.state_data)
            sku = state.get("product_sku")
            old_price = state.get("old_price")
            old_previous_price = state.get("old_previous_price")
            old_bundle = state.get("old_bundle")
            old_sizing_flag = state.get("old_sizing_flag")
            old_updated_by = state.get("old_updated_by")

            if sku:
                product = ProductRepository.get_by_sku(db, sku)
                if product:
                    if old_price is not None:
                        product.price = old_price
                        product.margin = (old_price - product.cost) / old_price if old_price > 0 else 0.0
                    if old_previous_price is not None:
                        product.previous_price = old_previous_price
                    if old_bundle is not None:
                        product.bundle = old_bundle
                    if old_sizing_flag is not None:
                        product.sizing_flag = old_sizing_flag
                    product.updated_by = old_updated_by
                    db.commit()
                    db.refresh(product)
                    restored_entity = serialize_product(product)
            
            if "queue_item_id" in state:
                q_item = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.id == state["queue_item_id"]).first()
                if q_item:
                    q_item.status = "rolled_back"
                    db.commit()
        except Exception:
            pass

    rollback_audit_entry = AuditLogModel(
        action="AUDIT_ROLLBACK",
        agent="Sentinel",
        details=f"Rolled back audit entry {id}. Restored state from snapshot.",
        status="rolled_back"
    )
    db.add(rollback_audit_entry)
    db.commit()
    db.refresh(rollback_audit_entry)

    safe_broadcast("audit.created", "Sentinel", {"audit_id": rollback_audit_entry.id, "action": rollback_audit_entry.action})

    return {
        "audit_entry": {
            "id": rollback_audit_entry.id,
            "action": rollback_audit_entry.action,
            "details": rollback_audit_entry.details,
            "timestamp": rollback_audit_entry.timestamp.isoformat() if rollback_audit_entry.timestamp else None
        },
        "restored_entity": restored_entity
    }



# --- Dynamic Negotiation Endpoints ---

@app.post("/demo/negotiate")
def demo_negotiate(request_data: dict = None, db: Session = Depends(get_db)):
    request_data = request_data or {}
    sku = request_data.get("sku")

    products = ProductRepository.get_all(db)
    if not products:
        raise HTTPException(status_code=404, detail="No products found")

    if sku:
        product = ProductRepository.get_by_sku(db, sku)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
    else:
        count = db.query(NegotiationThreadModel).count()
        product = products[count % len(products)]
        sku = product.sku

    inventory = product.inventory
    age_days = inventory.age_days if inventory else 10
    cost = float(product.cost)
    price = float(product.price)
    current_margin = (price - cost) / price if price > 0 else 0.0

    policies = load_policies()
    margin_floor = float(policies.get("profit_guard", {}).get("margin_floor", 0.12))
    max_discount_pct = float(policies.get("profit_guard", {}).get("max_discount_pct", 0.35))

    min_price_at_floor = cost / (1.0 - margin_floor) if margin_floor < 1.0 else cost
    max_safe_discount = max(0.0, (price - min_price_at_floor) / price)

    if age_days <= 15 and current_margin >= margin_floor + 0.03:
        outcome = "approved"
    elif current_margin < margin_floor + 0.02 or (age_days > 50 and product.stock > 100 and current_margin < margin_floor + 0.06):
        outcome = "escalated"
    else:
        outcome = "awaiting_approval"

    timestamp_str = datetime.utcnow().strftime("%Y%m%d%H%M%S%f")
    thread_id = f"thr_{sku.lower()}_{outcome}_{timestamp_str}"
    topic = f"Dynamic Pricing & Margin Negotiation for {sku} ({product.name})"

    thread = NegotiationThreadModel(
        thread_id=thread_id,
        sku=sku,
        outcome=outcome,
        topic=topic,
        status="resolved" if outcome == "approved" else ("active" if outcome == "awaiting_approval" else "blocked")
    )
    db.add(thread)
    db.commit()
    db.refresh(thread)

    messages_to_add = []
    if outcome == "approved":
        messages_to_add = [
            ("Ops & Pricing", f"Proposing inventory review for SKU {sku}. Current price is ${price:.2f} at cost ${cost:.2f} (Margin: {current_margin*100:.2f}%). Age: {age_days} days. No markdown needed."),
            ("Sentinel", f"Profit Guard check passed. Current margin {current_margin*100:.2f}% satisfies required floor of {margin_floor*100:.2f}%. Maximum safe discount allowed is {max_safe_discount*100:.2f}%. Approved automatically with no objections.")
        ]
    elif outcome == "escalated":
        proposed_discount = min(0.40, max_safe_discount + 0.10)
        proposed_price = round(price * (1.0 - proposed_discount), 2)
        proposed_margin = (proposed_price - cost) / proposed_price if proposed_price > 0 else 0.0
        messages_to_add = [
            ("Ops & Pricing", f"Urgent markdown proposal for SKU {sku} (Stock: {product.stock}, Age: {age_days} days). Proposed price ${proposed_price:.2f} (Margin: {proposed_margin*100:.2f}%)."),
            ("Sentinel", f"OBJECTION: Proposed margin {proposed_margin*100:.2f}% violates Profit Guard floor of {margin_floor*100:.2f}%. Min price at floor is ${min_price_at_floor:.2f} (Max safe discount: {max_safe_discount*100:.2f}%)."),
            ("Ops & Pricing", f"Counter-proposal: Even at max safe discount ({max_safe_discount*100:.2f}%), projected demand remains suppressed due to {age_days}-day inventory aging."),
            ("Sentinel", f"ESCALATION: No pricing or bundling configuration can satisfy Profit Guard floor of {margin_floor*100:.2f}% while clearing aging stock. Escalating to human merchandise manager.")
        ]
    else:
        proposed_discount = 0.20
        proposed_price = round(price * (1.0 - proposed_discount), 2)
        proposed_margin = (proposed_price - cost) / proposed_price if proposed_price > 0 else 0.0
        bundle_partner = "SKU-ACC-002"
        partner_margin = 0.50
        blended_margin = round((proposed_margin + partner_margin) / 2.0, 4)

        messages_to_add = [
            ("Ops & Pricing", f"Proposing {proposed_discount*100:.1f}% markdown on SKU {sku} to clear {age_days}-day aging stock. Proposed price: ${proposed_price:.2f} (Cost: ${cost:.2f}, Margin: {proposed_margin*100:.2f}%)."),
            ("Sentinel", f"OBJECTION: Proposed margin {proposed_margin*100:.2f}% violates Profit Guard margin floor of {margin_floor*100:.2f}%. Max safe discount is {max_safe_discount*100:.2f}% (Min price: ${min_price_at_floor:.2f})."),
            ("Ops & Pricing", f"Counter-proposal: Bundling with accessory partner SKU {bundle_partner} (partner margin {partner_margin*100:.2f}%), achieving blended margin of {blended_margin*100:.2f}%, complying with floor {margin_floor*100:.2f}%."),
            ("Sentinel", f"VALIDATION: Blended margin {blended_margin*100:.2f}% satisfies Profit Guard floor of {margin_floor*100:.2f}%. Proposal queued for human approval.")
        ]
        proposal_id = f"prop_neg_{sku.lower()}_{int(time.time() * 1000)}"
        existing_q = db.query(ApprovalQueueModel).filter(ApprovalQueueModel.proposal_id == proposal_id).first()
        if not existing_q:
            ApprovalRepository.create(
                db,
                proposal_id=proposal_id,
                agent="Ops & Pricing",
                action_type="bundle",
                payload=json.dumps({
                    "sku": sku,
                    "old_value": price,
                    "new_value": proposed_price,
                    "bundle": f"{sku} + {bundle_partner}",
                    "thread_id": thread_id,
                    "sentinel_decision": "APPROVE_WITH_BUNDLE",
                    "sentinel_reason": f"Blended margin {blended_margin*100:.2f}% meets floor {margin_floor*100:.2f}%"
                })
            )

    msg_objs = []
    for agent_name, text in messages_to_add:
        msg = NegotiationMessageModel(
            thread_id=thread.id,
            agent=agent_name,
            message=text,
            provider="mock",
            model="mock-model",
            latency_ms=15
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)
        msg_objs.append({
            "id": msg.id,
            "agent": msg.agent,
            "message": msg.message,
            "timestamp": msg.timestamp.isoformat() if msg.timestamp else None
        })

    return {
        "id": thread.id,
        "thread_id": thread.thread_id,
        "sku": sku,
        "outcome": outcome,
        "topic": thread.topic,
        "status": thread.status,
        "created_at": thread.created_at.isoformat() if thread.created_at else None,
        "messages": msg_objs
    }

@app.get("/negotiations")
def get_negotiations(db: Session = Depends(get_db)):
    threads = db.query(NegotiationThreadModel).order_by(NegotiationThreadModel.created_at.desc()).all()
    result = []
    for t in threads:
        result.append({
            "id": t.id,
            "thread_id": t.thread_id,
            "sku": t.sku,
            "outcome": t.outcome,
            "topic": t.topic,
            "status": t.status,
            "created_at": t.created_at.isoformat() if t.created_at else None
        })
    return result

@app.get("/negotiations/{thread_id}")
def get_negotiation_detail(thread_id: str, db: Session = Depends(get_db)):
    thread = None
    if thread_id.isdigit():
        thread = db.query(NegotiationThreadModel).filter(NegotiationThreadModel.id == int(thread_id)).first()
    if not thread:
        thread = db.query(NegotiationThreadModel).filter(NegotiationThreadModel.thread_id == thread_id).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Negotiation thread not found")
    
    msgs = []
    for m in thread.messages:
        msgs.append({
            "id": m.id,
            "agent": m.agent,
            "message": m.message,
            "timestamp": m.timestamp.isoformat() if m.timestamp else None
        })

    return {
        "id": thread.id,
        "thread_id": thread.thread_id,
        "sku": thread.sku,
        "outcome": thread.outcome,
        "topic": thread.topic,
        "status": thread.status,
        "created_at": thread.created_at.isoformat() if thread.created_at else None,
        "messages": msgs
    }


class CartItemInput(BaseModel):
    sku: str
    size: Optional[str] = "M"
    qty: int = 1

class CartInsightsRequest(BaseModel):
    items: List[CartItemInput]

@app.post("/cart/insights")
def get_cart_insights(req: CartInsightsRequest, db: Session = Depends(get_db)):
    policies = load_policies()
    margin_floor = policies["profit_guard"]["margin_floor"]

    lines = []
    total_revenue = 0.0
    total_cost = 0.0
    total_savings = 0.0

    all_products = {p.sku: p for p in ProductRepository.get_all(db)}

    for item_in in req.items:
        sku = item_in.sku
        qty = item_in.qty
        prod = all_products.get(sku)
        if not prod:
            continue

        price = prod.price
        cost = prod.cost
        compare_at = prod.previous_price if prod.previous_price and prod.previous_price > price else price * 1.25
        savings_per_item = max(0.0, compare_at - price)
        total_savings += savings_per_item * qty

        line_rev = price * qty
        line_cost = cost * qty
        total_revenue += line_rev
        total_cost += line_cost

        reviews = prod.reviews
        total_reviews = len(reviews)
        fit_complaints = 0
        for r in reviews:
            if "size" in r.comment.lower() or "fit" in r.comment.lower() or "small" in r.comment.lower() or "large" in r.comment.lower():
                fit_complaints += 1
        
        fit_share = (fit_complaints / total_reviews) if total_reviews > 0 else 0.0
        return_risk = "high" if fit_share > 0.3 else ("medium" if fit_share > 0.1 else "low")
        fit_advice = "Runs small, size up" if fit_share > 0.15 else None

        inv = prod.inventory
        age_days = inv.age_days if inv else 0
        stock = prod.stock
        stock_note = f"Only {stock} left, selling fast" if stock <= 5 else (f"{stock} units available, aging {age_days} days" if age_days > 45 else None)

        margin = (price - cost) / price if price > 0 else 0.0
        deal_score = int(min(100, max(20, (savings_per_item / compare_at) * 100 + 32)))
        verdict = "great_deal" if deal_score >= 75 else ("fair" if deal_score >= 50 else "pricey")

        reasons = [
            {"label": "Benchmark price", "detail": f"Compared to simulated benchmark ${compare_at:.2f}", "source": "price"},
            {"label": "Rating & reviews", "detail": f"{total_reviews} reviews analyzed", "source": "reviews"}
        ]
        if fit_advice:
            reasons.append({"label": "Fit warning", "detail": fit_advice, "source": "rating"})

        best_bundle = None
        for bp_sku, bp in all_products.items():
            if bp_sku != sku and bp.category == prod.category:
                best_bundle = {"sku": bp.sku, "name": bp.name, "extra_savings": round(bp.price * 0.15, 2)}
                break

        lines.append({
            "sku": sku,
            "name": prod.name,
            "deal_score": deal_score,
            "verdict": verdict,
            "reasons": reasons,
            "fit_advice": fit_advice,
            "stock_note": stock_note,
            "return_risk": return_risk,
            "bundle": best_bundle
        })

    gross_profit = total_revenue - total_cost
    margin_pct = (gross_profit / total_revenue) if total_revenue > 0 else 0.0

    econ_status = "profit"
    if total_revenue < total_cost:
        econ_status = "loss"
    elif margin_pct < margin_floor:
        econ_status = "thin"

    sentinel_eval = SentinelGuard.evaluate_price_change("CART", total_cost, total_revenue)
    sentinel_verdict = "APPROVE" if sentinel_eval["decision"] == "APPROVE" else ("BLOCK" if sentinel_eval["decision"] == "BLOCK" else "NEEDS_HUMAN")

    summary_text = f"Your cart contains {len(lines)} item(s) totaling ${total_revenue:.2f} with strong savings and estimated delivery in 2 business days. Profit Guard status is {econ_status}."
    provider = "template"
    model = "mock-model"
    latency_ms = 15

    engine.log_activity(
        agent="Concierge",
        read=[f"products.{i.sku}" for i in req.items],
        wrote=["cart.insights"],
        handed_off_to="Sentinel",
        reasoning=f"Computed cart insights for {len(req.items)} items with margin {margin_pct*100:.1f}%.",
        provider=provider,
        model=model,
        latency_ms=latency_ms
    )

    safe_broadcast("cart_updated", "Concierge", {"items_count": len(req.items), "revenue": total_revenue, "margin_pct": margin_pct})

    return {
        "lines": lines,
        "cart": {
            "summary": summary_text,
            "total_savings": round(total_savings, 2),
            "provider": provider,
            "model": model,
            "latency_ms": latency_ms
        },
        "economics": {
            "revenue": round(total_revenue, 2),
            "cost": round(total_cost, 2),
            "gross_profit": round(gross_profit, 2),
            "margin_pct": round(margin_pct, 4),
            "floor_pct": margin_floor,
            "status": econ_status,
            "sentinel_verdict": sentinel_verdict,
            "note": f"Margin {margin_pct*100:.1f}% vs floor {margin_floor*100:.1f}%. Sentinel verdict: {sentinel_verdict}."
        }
    }


class CartItemInput(BaseModel):
    sku: str
    size: Optional[str] = "M"
    qty: int = 1

class CartInsightsRequest(BaseModel):
    items: List[CartItemInput]

@app.post("/cart/insights")
def get_cart_insights(req: CartInsightsRequest, db: Session = Depends(get_db)):
    policies = load_policies()
    margin_floor = policies["profit_guard"]["margin_floor"]

    lines = []
    total_revenue = 0.0
    total_cost = 0.0
    total_savings = 0.0

    all_products = {p.sku: p for p in ProductRepository.get_all(db)}

    for item_in in req.items:
        sku = item_in.sku
        qty = item_in.qty
        prod = all_products.get(sku)
        if not prod:
            continue

        price = prod.price
        cost = prod.cost
        compare_at = prod.previous_price if prod.previous_price and prod.previous_price > price else price * 1.25
        savings_per_item = max(0.0, compare_at - price)
        total_savings += savings_per_item * qty

        line_rev = price * qty
        line_cost = cost * qty
        total_revenue += line_rev
        total_cost += line_cost

        reviews = prod.reviews
        total_reviews = len(reviews)
        fit_complaints = 0
        for r in reviews:
            if "size" in r.comment.lower() or "fit" in r.comment.lower() or "small" in r.comment.lower() or "large" in r.comment.lower():
                fit_complaints += 1
        
        fit_share = (fit_complaints / total_reviews) if total_reviews > 0 else 0.0
        return_risk = "high" if fit_share > 0.3 else ("medium" if fit_share > 0.1 else "low")
        fit_advice = "Runs small, size up" if fit_share > 0.15 else None

        inv = prod.inventory
        age_days = inv.age_days if inv else 0
        stock = prod.stock
        stock_note = f"Only {stock} left, selling fast" if stock <= 5 else (f"{stock} units available, aging {age_days} days" if age_days > 45 else None)

        deal_score = int(min(100, max(20, (savings_per_item / compare_at) * 100 + 32)))
        verdict = "great_deal" if deal_score >= 75 else ("fair" if deal_score >= 50 else "pricey")

        reasons = [
            {"label": "Benchmark price", "detail": f"Compared to benchmark (simulated) ${compare_at:.2f}", "source": "price"},
            {"label": "Rating & reviews", "detail": f"{total_reviews} reviews analyzed", "source": "reviews"}
        ]
        if fit_advice:
            reasons.append({"label": "Fit warning", "detail": fit_advice, "source": "rating"})

        best_bundle = None
        for bp_sku, bp in all_products.items():
            if bp_sku != sku and bp.category == prod.category:
                best_bundle = {"sku": bp.sku, "name": bp.name, "extra_savings": round(bp.price * 0.15, 2)}
                break

        lines.append({
            "sku": sku,
            "name": prod.name,
            "deal_score": deal_score,
            "verdict": verdict,
            "reasons": reasons,
            "fit_advice": fit_advice,
            "stock_note": stock_note,
            "return_risk": return_risk,
            "bundle": best_bundle
        })

    gross_profit = total_revenue - total_cost
    margin_pct = (gross_profit / total_revenue) if total_revenue > 0 else 0.0

    econ_status = "profit"
    if total_revenue < total_cost:
        econ_status = "loss"
    elif margin_pct < margin_floor:
        econ_status = "thin"

    sentinel_eval = SentinelGuard.evaluate_price_change("CART", total_cost, total_revenue)
    sentinel_verdict = "APPROVE" if sentinel_eval["decision"] == "APPROVE" else ("BLOCK" if sentinel_eval["decision"] == "BLOCK" else "NEEDS_HUMAN")

    summary_text = f"Your cart contains {len(lines)} item(s) totaling ${total_revenue:.2f} with strong savings and estimated delivery in 2 business days. Profit Guard status is {econ_status}."
    provider = "template"
    model = "mock-model"
    latency_ms = 15

    engine.log_activity(
        agent="Concierge",
        read=[f"products.{i.sku}" for i in req.items],
        wrote=["cart.insights"],
        handed_off_to="Sentinel",
        reasoning=f"Computed cart insights for {len(req.items)} items with margin {margin_pct*100:.1f}%.",
        provider=provider,
        model=model,
        latency_ms=latency_ms
    )

    safe_broadcast("cart_updated", "Concierge", {"items_count": len(req.items), "revenue": total_revenue, "margin_pct": margin_pct})

    return {
        "lines": lines,
        "cart": {
            "summary": summary_text,
            "total_savings": round(total_savings, 2),
            "provider": provider,
            "model": model,
            "latency_ms": latency_ms
        },
        "economics": {
            "revenue": round(total_revenue, 2),
            "cost": round(total_cost, 2),
            "gross_profit": round(gross_profit, 2),
            "margin_pct": round(margin_pct, 4),
            "floor_pct": margin_floor,
            "status": econ_status,
            "sentinel_verdict": sentinel_verdict,
            "note": f"Margin {margin_pct*100:.1f}% vs floor {margin_floor*100:.1f}%. Sentinel verdict: {sentinel_verdict}."
        }
    }
