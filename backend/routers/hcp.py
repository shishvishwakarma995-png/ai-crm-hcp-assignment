from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from typing import List, Optional
from datetime import datetime

from backend.database.connection import get_db
from backend.database.models import HCP, Interaction, EngagementScore
from backend.schemas.models import HCPCreate, HCPResponse
from backend.agents.tools.get_hcp_profile import get_hcp_profile
from backend.agents.tools.analyze_engagement import analyze_engagement

router = APIRouter(prefix="/api/hcps", tags=["HCPs"])


@router.post("/", response_model=dict)
async def create_hcp(
    payload: HCPCreate,
    db: Session = Depends(get_db)
):
    """Create a new HCP record."""
    # Check for duplicate email
    if payload.email:
        existing = db.query(HCP).filter(HCP.email == payload.email).first()
        if existing:
            raise HTTPException(
                status_code=409,
                detail=f"HCP with email {payload.email} already exists"
            )
    
    hcp = HCP(
        name=payload.name,
        specialty=payload.specialty,
        institution=payload.institution,
        email=payload.email,
        phone=payload.phone,
        address=payload.address,
        npi_number=payload.npi_number,
        territory=payload.territory,
        tier=payload.tier or "Tier 3",
        preferred_contact_method=payload.preferred_contact_method or "email",
        notes=payload.notes
    )
    
    db.add(hcp)
    db.commit()
    db.refresh(hcp)
    
    return {
        "success": True,
        "id": hcp.id,
        "name": hcp.name,
        "specialty": hcp.specialty,
        "message": f"HCP Dr. {hcp.name} created successfully"
    }


@router.get("/", response_model=List[dict])
async def list_hcps(
    search: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    territory: Optional[str] = Query(None),
    tier: Optional[str] = Query(None),
    limit: int = Query(20, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """List HCPs with search and filter capabilities."""
    query = db.query(HCP).filter(HCP.is_active == True)
    
    if search:
        query = query.filter(
            or_(
                HCP.name.ilike(f"%{search}%"),
                HCP.institution.ilike(f"%{search}%"),
                HCP.specialty.ilike(f"%{search}%")
            )
        )
    
    if specialty:
        query = query.filter(HCP.specialty.ilike(f"%{specialty}%"))
    if territory:
        query = query.filter(HCP.territory == territory)
    if tier:
        query = query.filter(HCP.tier == tier)
    
    hcps = query.offset(offset).limit(limit).all()
    
    result = []
    for hcp in hcps:
        # Get quick stats
        interaction_count = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp.id)
            .count()
        )
        
        last_interaction = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp.id)
            .order_by(desc(Interaction.interaction_date))
            .first()
        )
        
        latest_score = (
            db.query(EngagementScore)
            .filter(EngagementScore.hcp_id == hcp.id)
            .order_by(desc(EngagementScore.calculated_at))
            .first()
        )
        
        result.append({
            "id": hcp.id,
            "name": hcp.name,
            "specialty": hcp.specialty,
            "institution": hcp.institution,
            "email": hcp.email,
            "phone": hcp.phone,
            "territory": hcp.territory,
            "tier": hcp.tier,
            "preferred_contact_method": hcp.preferred_contact_method,
            "interaction_count": interaction_count,
            "last_interaction_date": (
                last_interaction.interaction_date.isoformat()
                if last_interaction else None
            ),
            "engagement_score": latest_score.score if latest_score else None,
            "engagement_trend": latest_score.trend if latest_score else None,
            "is_active": hcp.is_active
        })
    
    return result


@router.get("/{hcp_id}", response_model=dict)
async def get_hcp(
    hcp_id: int,
    include_interactions: bool = Query(True),
    db: Session = Depends(get_db)
):
    """Get comprehensive HCP profile."""
    result = get_hcp_profile.invoke({
        "hcp_id": hcp_id,
        "include_interactions": include_interactions,
        "interaction_limit": 5
    })
    
    if not result.get("success"):
        raise HTTPException(status_code=404, detail=result.get("error"))
    
    return result


@router.get("/{hcp_id}/engagement", response_model=dict)
async def get_hcp_engagement(
    hcp_id: int,
    period_days: int = Query(90, ge=30, le=365),
    db: Session = Depends(get_db)
):
    """Get engagement analysis for an HCP."""
    result = analyze_engagement.invoke({
        "hcp_id": hcp_id,
        "analysis_period_days": period_days
    })
    
    if not result.get("success"):
        raise HTTPException(status_code=404, detail=result.get("error"))
    
    return result


@router.put("/{hcp_id}", response_model=dict)
async def update_hcp(
    hcp_id: int,
    payload: HCPCreate,
    db: Session = Depends(get_db)
):
    """Update HCP information."""
    hcp = db.query(HCP).filter(HCP.id == hcp_id, HCP.is_active == True).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    
    for field, value in payload.dict(exclude_none=True).items():
        setattr(hcp, field, value)
    
    db.commit()
    db.refresh(hcp)
    
    return {
        "success": True,
        "id": hcp.id,
        "message": f"HCP Dr. {hcp.name} updated successfully"
    }