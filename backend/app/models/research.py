import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, JSON, ARRAY
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base


class ResearchReport(Base):
    __tablename__ = "research_reports"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title      = Column(String, nullable=False)
    query      = Column(String, nullable=False)       # the original user query
    result     = Column(JSON, nullable=False)          # structured AI output stored as JSON
    tags       = Column(ARRAY(String), default=[])    # e.g. ["Q3 Earnings", "NVIDIA"]
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Foreign keys — BOTH user and org are stored for tenant scoping
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    org_id  = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)

    user         = relationship("User", back_populates="reports")
    organization = relationship("Organization", back_populates="reports")


class WatchlistItem(Base):
    __tablename__ = "watchlist_items"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ticker       = Column(String, nullable=False)
    company_name = Column(String, nullable=False)
    added_at     = Column(DateTime, default=datetime.utcnow)

    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    org_id  = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)

    organization = relationship("Organization", back_populates="watchlist")
