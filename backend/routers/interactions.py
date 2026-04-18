from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc
from typing import List, Optional
import json
from datetime import datetime

from backend.database.connection import get_db
from backend.database.models import Interaction, HCP
from backend.schemas.models import (
    InteractionCreate, InteractionUpdate, InteractionResponse
)
from backend.agents.tools.log_interaction import log_interaction
from backend.agents.tools.edit_interaction import edit_interaction

router = APIRouter(prefix="/api/interactions", tags=["Interactions"])


@router.post("/", response_model=dict)
async def create_interaction(
    payload: InteractionCreate,
    db: Session = Depends(get_db)
):
    """Log a new HCP interaction via structured form."""
    result = log_interaction.invoke({
        "hcp_id": payload.hcp_id,
        "rep_id": payload.rep_id,
        "rep_name": payload.rep_name,
        "interaction_type": payload.interaction_type.value,
        "interaction_date": payload.interaction_date.isoformat(),
        "raw_notes": payload.raw_notes or "",
        "products_discussed": json.dumps(payload.products_discussed or []),
        "topics_covered": json.dumps(payload.topics_covered or []),
        "duration_minutes": payload.duration_minutes or 0,
        "location": payload.location or "",
        "samples_provided": json.dumps(payload.samples_provided or {}),
        "materials_shared": json.dumps(payload.materials_shared or []),
        "follow_up_required": payload.follow_up_required,
        "follow_up_date": payload.follow_up_date.isoformat() if payload.follow_up_date else ""
    })
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to log interaction"))
    
    return result


@router.get("/", response_model=List[dict])
async def list_interactions(
    hcp_id: Optional[int] = Query(None),
    rep_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    limit: int = Query(20, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """List interactions with optional filters."""
    query = db.query(Interaction).options(joinedload(Interaction.hcp))
    
    if hcp_id:
        query = query.filter(Interaction.hcp_id == hcp_id)
    if rep_id:
        query = query.filter(Interaction.rep_id == rep_id)
    if status:
        query = query.filter(Interaction.status == status)
    
    interactions = (
        query
        .order_by(desc(Interaction.interaction_date))
        .offset(offset)
        .limit(limit)
        .all()
    )
    
    return [
        {
            "id": i.id,
            "hcp_id": i.hcp_id,
            "hcp_name": i.hcp.name if i.hcp else None,
            "hcp_specialty": i.hcp.specialty if i.hcp else None,
            "rep_id": i.rep_id,
            "rep_name": i.rep_name,
            "interaction_type": i.interaction_type,
            "interaction_date": i.interaction_date.isoformat(),
            "duration_minutes": i.duration_minutes,
            "location": i.location,
            "products_discussed": i.products_discussed,
            "topics_covered": i.topics_covered,
            "samples_provided": i.samples_provided,
            "summary": i.summary,
            "sentiment": i.sentiment,
            "key_insights": i.key_insights,
            "action_items": i.action_items,
            "status": i.status,
            "follow_up_required": i.follow_up_required,
            "follow_up_date": i.follow_up_date.isoformat() if i.follow_up_date else None,
            "created_at": i.created_at.isoformat()
        }
        for i in interactions
    ]


@router.get("/{interaction_id}", response_model=dict)
async def get_interaction(
    interaction_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific interaction by ID."""
    interaction = (
        db.query(Interaction)
        .options(joinedload(Interaction.hcp))
        .filter(Interaction.id == interaction_id)
        .first()
    )
    
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    
    return {
        "id": interaction.id,
        "hcp_id": interaction.hcp_id,
        "hcp_name": interaction.hcp.name if interaction.hcp else None,
        "hcp_specialty": interaction.hcp.specialty if interaction.hcp else None,
        "rep_id": interaction.rep_id,
        "rep_name": interaction.rep_name,
        "interaction_type": interaction.interaction_type,
        "interaction_date": interaction.interaction_date.isoformat(),
        "duration_minutes": interaction.duration_minutes,
        "location": interaction.location,
        "products_discussed": interaction.products_discussed,
        "topics_covered": interaction.topics_covered,
        "samples_provided": interaction.samples_provided,
        "materials_shared": interaction.materials_shared,
        "raw_notes": interaction.raw_notes,
        "summary": interaction.summary,
        "sentiment": interaction.sentiment,
        "key_insights": interaction.key_insights,
        "action_items": interaction.action_items,
        "entities_extracted": interaction.entities_extracted,
        "status": interaction.status,
        "follow_up_required": interaction.follow_up_required,
        "follow_up_date": (
            interaction.follow_up_date.isoformat()
            if interaction.follow_up_date else None
        ),
        "created_at": interaction.created_at.isoformat(),
        "updated_at": (
            interaction.updated_at.isoformat()
            if interaction.updated_at else None
        )
    }


@router.patch("/{interaction_id}", response_model=dict)
async def update_interaction(
    interaction_id: int,
    payload: InteractionUpdate,
    db: Session = Depends(get_db)
):
    """Edit an existing interaction field."""
    result = edit_interaction.invoke({
        "interaction_id": interaction_id,
        "field_to_update": payload.field_to_update,
        "new_value": payload.new_value,
        "reason_for_edit": payload.reason_for_edit or ""
    })
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error"))
    
    return result


@router.delete("/{interaction_id}")
async def archive_interaction(
    interaction_id: int,
    db: Session = Depends(get_db)
):
    """Archive an interaction (soft delete)."""
    interaction = db.query(Interaction).filter(
        Interaction.id == interaction_id
    ).first()
    
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    
    interaction.status = "archived"
    db.commit()
    
    return {"message": f"Interaction #{interaction_id} archived successfully"}