from sqlalchemy.orm import Session
from backend.models import (
    ProductModel, InventoryModel, CustomerModel, OrderModel,
    ReturnModel, ReviewModel, CampaignModel, PriceHistoryModel,
    AuditLogModel, ApprovalQueueModel, EventModel, SnapshotModel,
    NegotiationThreadModel, NegotiationMessageModel
)

class ProductRepository:
    @staticmethod
    def get_all(db: Session):
        return db.query(ProductModel).all()

    @staticmethod
    def get_by_sku(db: Session, sku: str):
        return db.query(ProductModel).filter(ProductModel.sku == sku).first()

class OrderRepository:
    @staticmethod
    def get_all(db: Session):
        return db.query(OrderModel).all()

class ReturnRepository:
    @staticmethod
    def get_all(db: Session):
        return db.query(ReturnModel).all()

class EventRepository:
    @staticmethod
    def get_all(db: Session):
        return db.query(EventModel).order_by(EventModel.timestamp.desc()).all()

    @staticmethod
    def create(db: Session, event_type: str, source_agent: str, payload: str):
        event = EventModel(event_type=event_type, source_agent=source_agent, payload=payload)
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

class AuditRepository:
    @staticmethod
    def log(db: Session, action: str, agent: str, details: str, status: str = "logged"):
        entry = AuditLogModel(action=action, agent=agent, details=details, status=status)
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry

class ApprovalRepository:
    @staticmethod
    def create(db: Session, proposal_id: str, agent: str, action_type: str, payload: str):
        item = ApprovalQueueModel(proposal_id=proposal_id, agent=agent, action_type=action_type, payload=payload)
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def get_all(db: Session):
        return db.query(ApprovalQueueModel).all()
