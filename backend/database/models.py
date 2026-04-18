from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Float,
    Boolean, ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from backend.database.connection import Base


class InteractionType(str, enum.Enum):
    VISIT = "visit"
    CALL = "call"
    EMAIL = "email"
    CONFERENCE = "conference"
    WEBINAR = "webinar"
    OTHER = "other"


class InteractionStatus(str, enum.Enum):
    DRAFT = "draft"
    LOGGED = "logged"
    REVIEWED = "reviewed"
    ARCHIVED = "archived"


class HCPSpecialty(str, enum.Enum):
    ONCOLOGIST = "Oncologist"
    CARDIOLOGIST = "Cardiologist"
    GENERAL_PHYSICIAN = "General Physician"
    NEUROLOGIST = "Neurologist"
    ENDOCRINOLOGIST = "Endocrinologist"
    PULMONOLOGIST = "Pulmonologist"
    RHEUMATOLOGIST = "Rheumatologist"
    PSYCHIATRIST = "Psychiatrist"
    OTHER = "Other"


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    specialty = Column(String(100), nullable=False)
    institution = Column(String(255))
    email = Column(String(255), unique=True, index=True)
    phone = Column(String(50))
    address = Column(Text)
    npi_number = Column(String(50), unique=True)
    territory = Column(String(100))
    tier = Column(String(20), default="Tier 3")  # KOL Tier
    preferred_contact_method = Column(String(50), default="email")
    notes = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    interactions = relationship("Interaction", back_populates="hcp")
    followups = relationship("FollowUp", back_populates="hcp")
    engagement_scores = relationship("EngagementScore", back_populates="hcp")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    rep_id = Column(String(100), nullable=False)  # Sales rep identifier
    rep_name = Column(String(255))
    
    # Interaction details
    interaction_type = Column(String(50), nullable=False)
    interaction_date = Column(DateTime(timezone=True), nullable=False)
    duration_minutes = Column(Integer)
    location = Column(String(255))
    
    # Content
    products_discussed = Column(JSON)  # List of product names
    topics_covered = Column(JSON)      # List of topics
    samples_provided = Column(JSON)    # Samples with quantities
    materials_shared = Column(JSON)    # Marketing materials
    
    # AI-generated content
    summary = Column(Text)             # LLM-generated summary
    sentiment = Column(String(50))     # positive/neutral/negative
    key_insights = Column(JSON)        # Extracted insights
    action_items = Column(JSON)        # Extracted action items
    entities_extracted = Column(JSON)  # Named entities from LLM
    
    # Raw data
    raw_notes = Column(Text)           # Original unprocessed notes
    chat_transcript = Column(JSON)     # If logged via chat
    
    # Status
    status = Column(String(50), default="logged")
    follow_up_required = Column(Boolean, default=False)
    follow_up_date = Column(DateTime(timezone=True))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    hcp = relationship("HCP", back_populates="interactions")
    followups = relationship("FollowUp", back_populates="interaction")


class FollowUp(Base):
    __tablename__ = "followups"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    
    title = Column(String(255), nullable=False)
    description = Column(Text)
    scheduled_date = Column(DateTime(timezone=True), nullable=False)
    follow_up_type = Column(String(50))  # call, visit, email
    priority = Column(String(20), default="medium")  # high/medium/low
    status = Column(String(50), default="pending")   # pending/completed/cancelled
    reminder_sent = Column(Boolean, default=False)
    
    ai_suggested = Column(Boolean, default=False)  # Was this AI-suggested?
    ai_reason = Column(Text)  # Why AI suggested this
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    hcp = relationship("HCP", back_populates="followups")
    interaction = relationship("Interaction", back_populates="followups")


class EngagementScore(Base):
    __tablename__ = "engagement_scores"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    
    score = Column(Float, nullable=False)  # 0-100
    trend = Column(String(20))  # increasing/stable/decreasing
    factors = Column(JSON)      # What contributed to the score
    calculated_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    hcp = relationship("HCP", back_populates="engagement_scores")