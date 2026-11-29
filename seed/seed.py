import os
import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from backend.database import SessionLocal, init_db, engine
from backend.models import (
    Base, ProductModel, InventoryModel, CustomerModel, OrderModel,
    ReturnModel, ReviewModel, CampaignModel, PriceHistoryModel,
    AuditLogModel, ApprovalQueueModel, EventModel, SnapshotModel, DailySalesModel
)

def seed_database():
    # Drop and recreate all tables
    Base.metadata.drop_all(bind=engine)
    init_db()
    db: Session = SessionLocal()

    print("Seeding CommerceOS database...")

    # 1. Products (28 fashion/lifestyle products)
    categories = ["Apparel", "Footwear", "Accessories", "Outerwear"]
    product_data = [
        ("SKU-JKT-001", "Aero Wool Overcoat", "Outerwear", 120.0, 199.0, 45), # 45 days unsold
        ("SKU-JKT-002", "Urban Puffer Jacket", "Outerwear", 85.0, 89.0, 12),  # Thin margin: (89-85)/89 = 4.5%
        ("SKU-JKT-003", "Classic Denim Jacket", "Outerwear", 40.0, 110.0, 52), # 52 days unsold
        ("SKU-JKT-004", "Tech Waterproof Shell", "Outerwear", 90.0, 180.0, 48), # 48 days unsold
        ("SKU-JKT-005", "Venture Leather Blazer", "Outerwear", 150.0, 299.0, 60), # 60 days unsold
        ("SKU-APP-001", "Merino Wool Turtleneck", "Apparel", 35.0, 85.0, 10),
        ("SKU-APP-002", "Organic Cotton Tee", "Apparel", 12.0, 35.0, 5),
        ("SKU-APP-003", "Pleated Midi Skirt", "Apparel", 25.0, 68.0, 15),
        ("SKU-APP-004", "Relaxed Linen Trousers", "Apparel", 30.0, 75.0, 20),
        ("SKU-APP-005", "Silk Slip Dress", "Apparel", 45.0, 120.0, 8),
        ("SKU-APP-006", "Heavyweight Hoodie", "Apparel", 28.0, 70.0, 14),
        ("SKU-APP-007", "Tailored Suit Jacket", "Apparel", 75.0, 185.0, 22),
        ("SKU-APP-008", "Cashmere Crewneck", "Apparel", 60.0, 150.0, 9),
        ("SKU-FTW-001", "Minimalist Leather Sneaker", "Footwear", 40.0, 115.0, 18),
        ("SKU-FTW-002", "Suede Chelsea Boots", "Footwear", 65.0, 160.0, 25),
        ("SKU-FTW-003", "Canvas Slip-Ons", "Footwear", 18.0, 45.0, 12),
        ("SKU-FTW-004", "Running Motion Shoes", "Footwear", 50.0, 130.0, 30),
        ("SKU-FTW-005", "Waterproof Hiking Boots", "Footwear", 70.0, 175.0, 42),
        ("SKU-ACC-001", "Structured Leather Tote", "Accessories", 55.0, 145.0, 16),
        ("SKU-ACC-002", "Silk Twill Scarf", "Accessories", 15.0, 48.0, 7),
        ("SKU-ACC-003", "Stainless Steel Watch", "Accessories", 40.0, 120.0, 11),
        ("SKU-ACC-004", "Polarized Aviator Sunglasses", "Accessories", 20.0, 65.0, 19),
        ("SKU-ACC-005", "Ribbed Cashmere Beanie", "Accessories", 14.0, 38.0, 13),
        ("SKU-ACC-006", "Woven Leather Belt", "Accessories", 16.0, 45.0, 21),
        ("SKU-ACC-007", "Crossbody Phone Pouch", "Accessories", 12.0, 35.0, 10),
        ("SKU-APP-009", "Pleated Chino Shorts", "Apparel", 20.0, 55.0, 16),
        ("SKU-APP-010", "Ribbed Tank Top", "Apparel", 8.0, 25.0, 4),
        ("SKU-FTW-006", "Classic Loafers", "Footwear", 45.0, 125.0, 28)
    ]

    products = []
    risk_skus = ["SKU-APP-002", "SKU-APP-010", "SKU-FTW-003"]
    for sku, name, cat, cost, price, age in product_data:
        margin = round((price - cost) / price, 4)
        initial_stock = 40 if sku in risk_skus else 200
        prod = ProductModel(sku=sku, name=name, category=cat, cost=cost, price=price, margin=margin, stock=initial_stock)
        db.add(prod)
        db.flush()
        products.append(prod)

        inv = InventoryModel(product_id=prod.id, sku=sku, age_days=age, warehouse_location="Main-WH")
        db.add(inv)

    db.commit()

    # 1.5. Seed 120 days of daily unit sales per SKU
    start_date = datetime.utcnow() - timedelta(days=120)
    sales_batch = []
    for prod in products:
        is_risk_sku = prod.sku in risk_skus
        base_demand = 12 if is_risk_sku else 4
        for day_offset in range(120):
            d = start_date + timedelta(days=day_offset)
            dow = d.weekday()
            weekly_boost = 3 if dow >= 5 else 0
            trend_val = day_offset * 0.03
            noise = random.randint(-1, 2)
            units = max(0, int(base_demand + weekly_boost + trend_val + noise))
            sales_batch.append(DailySalesModel(
                product_id=prod.id,
                sku=prod.sku,
                date=d.strftime("%Y-%m-%d"),
                units=units
            ))
    db.bulk_save_objects(sales_batch)
    db.commit()

    # 2. Customers (50 customers)
    customers = []
    for i in range(1, 51):
        cust = CustomerModel(
            customer_id=f"CUST-{i:03d}",
            name=f"Customer {i}",
            email=f"customer{i}@example.com",
            risk_score=round(random.uniform(0.0, 0.9), 2) if i <= 15 else round(random.uniform(0.0, 0.2), 2)
        )
        db.add(cust)
        db.flush()
        customers.append(cust)
    db.commit()

    # 3. Orders
    orders = []
    payment_methods = ["COD", "prepaid"]
    for i in range(1, 215):
        cust = random.choice(customers)
        prod = random.choice(products)
        is_risky_cod = (i <= 15)
        pm = "COD" if is_risky_cod else random.choice(payment_methods)
        rto = round(random.uniform(0.75, 0.95), 2) if is_risky_cod else round(random.uniform(0.0, 0.15), 2)
        status = "rto_risk" if is_risky_cod else "completed"

        order = OrderModel(
            order_id=f"ORD-{i:04d}",
            customer_id=cust.id,
            total_amount=prod.price,
            payment_method=pm,
            status=status,
            rto_risk=rto,
            created_at=datetime.utcnow() - timedelta(days=random.randint(1, 30))
        )
        db.add(order)
        db.flush()
        orders.append(order)
    db.commit()

    # 4. Returns
    target_jacket = products[0] # SKU-JKT-001
    return_reasons = ["tight shoulders", "too large", "wrong color", "defective zipper", "fabric quality"]

    for j in range(1, 9):
        ord_item = OrderModel(
            order_id=f"ORD-RET-{j:03d}",
            customer_id=customers[j].id,
            total_amount=target_jacket.price,
            payment_method="prepaid",
            status="returned"
        )
        db.add(ord_item)
        db.flush()

        ret = ReturnModel(
            return_id=f"RET-{j:03d}",
            order_id=ord_item.id,
            reason_text="tight shoulders",
            status="refunded"
        )
        db.add(ret)

    for j in range(9, 20):
        ord_item = OrderModel(
            order_id=f"ORD-RET-{j:03d}",
            customer_id=customers[j].id,
            total_amount=random.choice(products).price,
            payment_method="prepaid",
            status="returned"
        )
        db.add(ord_item)
        db.flush()

        ret = ReturnModel(
            return_id=f"RET-{j:03d}",
            order_id=ord_item.id,
            reason_text=random.choice(return_reasons),
            status="approved"
        )
        db.add(ret)
    db.commit()

    # 5. Seed 150+ reviews labeled synthetic across products over the last 60 days
    now = datetime.utcnow()
    
    # Target jacket SKU-JKT-001 reviews (12 fit reviews: 8 in last 30 days, 4 in prev 30 days)
    jkt1 = products[0]
    fit_comments_recent = [
        "The shoulders feel tight and runs small overall.",
        "Too small across the chest, runs tight.",
        "Snug shoulders and tight fit.",
        "Runs small, very tight fit.",
        "Too small and tight shoulders.",
        "Snug shoulders, runs small.",
        "Tight fit and runs small.",
        "Too small across shoulders."
    ]
    fit_comments_older = [
        "Slightly tight fit.",
        "Runs small in sleeves.",
        "Snug fit.",
        "A bit tight."
    ]
    
    for idx, c in enumerate(fit_comments_recent):
        rev = ReviewModel(
            review_id=f"REV-SYN-JKT1-REC-{idx:03d}",
            product_id=jkt1.id,
            rating=2,
            comment=c,
            is_suspicious=False,
            sentiment="negative",
            created_at=now - timedelta(days=random.randint(1, 15))
        )
        db.add(rev)
        
    for idx, c in enumerate(fit_comments_older):
        rev = ReviewModel(
            review_id=f"REV-SYN-JKT1-OLD-{idx:03d}",
            product_id=jkt1.id,
            rating=3,
            comment=c,
            is_suspicious=False,
            sentiment="neutral",
            created_at=now - timedelta(days=random.randint(31, 55))
        )
        db.add(rev)

    # 10 suspicious reviews explicitly flagged
    for k in range(1, 11):
        rev = ReviewModel(
            review_id=f"REV-SUSP-{k:03d}",
            product_id=random.choice(products).id,
            rating=1,
            comment="Terrible fake scam do not buy worst ever.",
            is_suspicious=True,
            sentiment="negative",
            created_at=now - timedelta(days=random.randint(1, 30))
        )
        db.add(rev)

    # General random reviews for all products to hit 150+ total reviews
    general_comments = [
        "The zipper broke after two wears.",
        "Stitching came loose on the seam.",
        "Color different from pictures shown online.",
        "Shipping was late and delayed.",
        "Fabric feels thin and cheap fabric.",
        "Price is a bit high for this quality.",
        "Good quality overall, very pleased.",
        "Amazing product best ever.",
        "Fits true to size and comfortable."
    ]

    total_added = 12 + 4 + 10 # starting count
    while total_added < 155:
        p = random.choice(products)
        c = random.choice(general_comments)
        days_ago = random.randint(1, 58)
        r_val = random.randint(1, 5)
        rev = ReviewModel(
            review_id=f"REV-SYN-GEN-{total_added:04d}",
            product_id=p.id,
            rating=r_val,
            comment=c,
            is_suspicious=False,
            sentiment="neutral" if 2 <= r_val <= 4 else ("positive" if r_val > 3 else "negative"),
            created_at=now - timedelta(days=days_ago)
        )
        db.add(rev)
        total_added += 1

    db.commit()

    # 6. Campaigns, audit logs, approval queue, events
    camp = CampaignModel(campaign_id="CAMP-001", name="Summer Flash Sale", status="active", budget=5000.0, roi_estimate=3.2)
    db.add(camp)

    audit = AuditLogModel(action="PRICE_CHANGE", agent="Ops & Pricing", details="Changed SKU-JKT-002 price", status="approved")
    db.add(audit)

    approval = ApprovalQueueModel(proposal_id="PROP-001", agent="Ops & Pricing", action_type="PRICE_UPDATE", payload='{"sku": "SKU-JKT-002", "price": 86.0}')
    db.add(approval)

    event = EventModel(event_type="DEMAND_FORECAST_UPDATED", source_agent="Ops & Pricing", payload='{"sku": "SKU-JKT-001", "forecast": "high"}')
    db.add(event)

    snapshot = SnapshotModel(snapshot_key="SNAPSHOT-INITIAL", state_data='{"store_status": "healthy"}')
    db.add(snapshot)

    db.commit()
    db.close()
    print("Database seeded successfully with 150+ reviews!")

if __name__ == "__main__":
    seed_database()
