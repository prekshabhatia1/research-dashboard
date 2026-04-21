import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Enum, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base


class Organization(Base):
    __tablename__ = "organizations"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name       = Column(String, nullable=False)
    invite_code = Column(String, unique=True, nullable=False)  # simple join mechanism
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    users    = relationship("User", back_populates="organization")
    reports  = relationship("ResearchReport", back_populates="organization")
    watchlist = relationship("WatchlistItem", back_populates="organization")


class User(Base):
    __tablename__ = "users"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email           = Column(String, unique=True, nullable=False, index=True)
    name            = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role            = Column(Enum("admin", "analyst", name="user_role"), default="analyst")
    is_active       = Column(Boolean, default=True)
    created_at      = Column(DateTime, default=datetime.utcnow)

    # Every user belongs to exactly one org — this is the tenant key
    org_id       = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    organization = relationship("Organization", back_populates="users")
    reports      = relationship("ResearchReport", back_populates="user")
