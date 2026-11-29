from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class ProductModel(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String, unique=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    cost = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    previous_price = Column(Float, nullable=True)
    bundle = Column(String, nullable=True)
    sizing_flag = Column(String, nullable=True)
    updated_by = Column(String, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    margin = Column(Float, nullable=False) # (price - cost) / price
    stock = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    inventory = relationship("InventoryModel", back_populates="product", uselist=False)
    price_history = relationship("PriceHistoryModel", back_populates="product")
    reviews = relationship("ReviewModel", back_populates="product")

class InventoryModel(Base):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), unique=True)
    sku = Column(String, index=True)
    age_days = Column(Integer, default=0)
    warehouse_location = Column(String, default="Main-WH")
    updated_at = Column(DateTime, default=datetime.utcnow)

    product = relationship("ProductModel", back_populates="inventory")

class CustomerModel(Base):
    __tablename__ = "customers"
    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String, unique=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    risk_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    orders = relationship("OrderModel", back_populates="customer")

class OrderModel(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, unique=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"))
    total_amount = Column(Float, nullable=False)
    payment_method = Column(String, nullable=False) # COD or prepaid
    status = Column(String, default="completed") # pending, completed, cancelled, returned, rto_risk
    rto_risk = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    customer = relationship("CustomerModel", back_populates="orders")
    returns = relationship("ReturnModel", back_populates="order")

class ReturnModel(Base):
    __tablename__ = "returns"
    id = Column(Integer, primary_key=True, index=True)
    return_id = Column(String, unique=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    reason_text = Column(String, nullable=False)
    status = Column(String, default="requested") # requested, approved, refunded, rejected
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("OrderModel", back_populates="returns")

class ReviewModel(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(String, unique=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=False)
    is_suspicious = Column(Boolean, default=False)
    sentiment = Column(String, default="neutral")
    created_at = Column(DateTime, default=datetime.utcnow)

    product = relationship("ProductModel", back_populates="reviews")

class DailySalesModel(Base):
    __tablename__ = "daily_sales"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    sku = Column(String, index=True)
    date = Column(String, index=True) # YYYY-MM-DD
    units = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    product = relationship("ProductModel")

class CampaignModel(Base):
    __tablename__ = "campaigns"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(String, unique=True, index=True)
    name = Column(String, nullable=False)
    status = Column(String, default="active")
    budget = Column(Float, default=0.0)
    roi_estimate = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

class PriceHistoryModel(Base):
    __tablename__ = "price_history"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    old_price = Column(Float, nullable=False)
    new_price = Column(Float, nullable=False)
    changed_by = Column(String, nullable=False) # agent name
    timestamp = Column(DateTime, default=datetime.utcnow)

    product = relationship("ProductModel", back_populates="price_history")

class AuditLogModel(Base):
    __tablename__ = "audit_log"
    id = Column(Integer, primary_key=True, index=True)
    action = Column(String, nullable=False)
    agent = Column(String, nullable=False)
    details = Column(Text, nullable=False)
    status = Column(String, default="logged")
    timestamp = Column(DateTime, default=datetime.utcnow)

class ApprovalQueueModel(Base):
    __tablename__ = "approval_queue"
    id = Column(Integer, primary_key=True, index=True)
    proposal_id = Column(String, unique=True, index=True)
    agent = Column(String, nullable=False)
    action_type = Column(String, nullable=False)
    payload = Column(Text, nullable=False)
    status = Column(String, default="pending") # pending, approved, rejected, rolled_back
    created_at = Column(DateTime, default=datetime.utcnow)

class EventModel(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String, nullable=False)
    source_agent = Column(String, nullable=False)
    payload = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

class SnapshotModel(Base):
    __tablename__ = "snapshots"
    id = Column(Integer, primary_key=True, index=True)
    snapshot_key = Column(String, unique=True, index=True)
    state_data = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class NegotiationThreadModel(Base):
    __tablename__ = "negotiation_threads"
    id = Column(Integer, primary_key=True, index=True)
    thread_id = Column(String, unique=True, index=True)
    sku = Column(String, nullable=True, index=True)
    outcome = Column(String, nullable=True) # awaiting_approval, approved, escalated
    topic = Column(String, nullable=False)
    status = Column(String, default="active") # active, resolved, blocked
    created_at = Column(DateTime, default=datetime.utcnow)

    messages = relationship("NegotiationMessageModel", back_populates="thread")

class NegotiationMessageModel(Base):
    __tablename__ = "negotiation_messages"
    id = Column(Integer, primary_key=True, index=True)
    thread_id = Column(Integer, ForeignKey("negotiation_threads.id"))
    agent = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    provider = Column(String, default="mock")
    model = Column(String, default="mock-model")
    latency_ms = Column(Integer, default=15)
    timestamp = Column(DateTime, default=datetime.utcnow)

    thread = relationship("NegotiationThreadModel", back_populates="messages")
