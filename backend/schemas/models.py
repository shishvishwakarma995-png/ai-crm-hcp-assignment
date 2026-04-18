from pydantic import BaseModel, Field, validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class InteractionTypeEnum(str, Enum):
    VISIT = "visit"
    CALL = "call"
    EMAIL = "email"
    CONFERENCE = "conference"
    WEBINAR = "webinar"
    OTHER = "other"


class PriorityEnum(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


# === HCP Schemas ===

class HCPCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    specialty: str = Field(..., min_length=2)
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    npi_number: Optional[str] = None
    territory: Optional[str] = None
    tier: Optional[str] = "Tier 3"
    preferred_contact_method: Optional[str] = "email"
    notes: Optional[str] = None


class HCPResponse(BaseModel):
    id: int
    name: str
    specialty: str
    institution: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    territory: Optional[str]
    tier: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# === Interaction Schemas ===

class InteractionCreate(BaseModel):
    hcp_id: int
    rep_id: str
    rep_name: str
    interaction_type: InteractionTypeEnum
    interaction_date: datetime
    duration_minutes: Optional[int] = Field(None, ge=1, le=480)
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = []
    topics_covered: Optional[List[str]] = []
    samples_provided: Optional[Dict[str, int]] = {}
    materials_shared: Optional[List[str]] = []
    raw_notes: Optional[str] = ""
    follow_up_required: Optional[bool] = False
    follow_up_date: Optional[datetime] = None


class InteractionUpdate(BaseModel):
    field_to_update: str
    new_value: str
    reason_for_edit: Optional[str] = ""


class InteractionResponse(BaseModel):
    id: int
    hcp_id: int
    rep_id: str
    rep_name: str
    interaction_type: str
    interaction_date: datetime
    duration_minutes: Optional[int]
    location: Optional[str]
    products_discussed: Optional[List[str]]
    topics_covered: Optional[List[str]]
    samples_provided: Optional[Dict[str, Any]]
    materials_shared: Optional[List[str]]
    summary: Optional[str]
    sentiment: Optional[str]
    key_insights: Optional[List[str]]
    action_items: Optional[List[str]]
    status: str
    follow_up_required: bool
    follow_up_date: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# === Chat Schemas ===

class ChatMessage(BaseModel):
    role: str  # user/assistant
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    hcp_id: Optional[int] = None
    rep_id: str = "rep_001"
    rep_name: str = "Field Representative"
    conversation_history: Optional[List[ChatMessage]] = []
    session_context: Optional[Dict[str, Any]] = {}


class ChatResponse(BaseModel):
    success: bool
    response: str
    tool_results: Optional[List[Dict[str, Any]]] = []
    current_hcp_id: Optional[int] = None
    current_interaction_id: Optional[int] = None
    error: Optional[str] = None


# === Follow-up Schemas ===

class FollowUpCreate(BaseModel):
    hcp_id: int
    title: str = Field(..., min_length=3)
    scheduled_date: datetime
    follow_up_type: str = "visit"
    priority: PriorityEnum = PriorityEnum.MEDIUM
    description: Optional[str] = ""
    interaction_id: Optional[int] = None


class FollowUpResponse(BaseModel):
    id: int
    hcp_id: int
    title: str
    scheduled_date: datetime
    follow_up_type: str
    priority: str
    status: str
    ai_suggested: bool
    ai_reason: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True