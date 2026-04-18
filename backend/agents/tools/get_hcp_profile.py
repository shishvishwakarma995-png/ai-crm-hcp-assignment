from langchain_core.tools import tool
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from sqlalchemy import desc

from backend.database.connection import SessionLocal
from backend.database.models import HCP, Interaction, FollowUp, EngagementScore


@tool
def get_hcp_profile(
    hcp_id: int,
    include_interactions: bool = True,
    interaction_limit: int = 5
) -> Dict[str, Any]:
    """
    Retrieve comprehensive HCP profile with interaction history and engagement analytics.
    
    This tool fetches complete healthcare professional information including
    their specialty, institution, tier classification, recent interaction history,
    engagement score, pending follow-ups, and AI-generated relationship summary.
    
    Essential for field reps to review HCP context before a visit or call.
    
    Args:
        hcp_id: The unique identifier of the Healthcare Professional
        include_interactions: Whether to include recent interaction history
        interaction_limit: Number of recent interactions to include (max 10)
    
    Returns:
        Dict with complete HCP profile, interaction history, and engagement data
    """
    db = SessionLocal()
    try:
        # Fetch HCP
        hcp = db.query(HCP).filter(HCP.id == hcp_id, HCP.is_active == True).first()
        if not hcp:
            return {
                "success": False,
                "error": f"HCP with ID {hcp_id} not found or is inactive"
            }

        # Build base profile
        profile = {
            "success": True,
            "hcp_id": hcp.id,
            "name": hcp.name,
            "specialty": hcp.specialty,
            "institution": hcp.institution,
            "email": hcp.email,
            "phone": hcp.phone,
            "address": hcp.address,
            "npi_number": hcp.npi_number,
            "territory": hcp.territory,
            "tier": hcp.tier,
            "preferred_contact": hcp.preferred_contact_method,
            "notes": hcp.notes,
        }

        # Get latest engagement score
        latest_score = (
            db.query(EngagementScore)
            .filter(EngagementScore.hcp_id == hcp_id)
            .order_by(desc(EngagementScore.calculated_at))
            .first()
        )
        
        if latest_score:
            profile["engagement"] = {
                "score": latest_score.score,
                "trend": latest_score.trend,
                "factors": latest_score.factors,
                "calculated_at": latest_score.calculated_at.isoformat()
            }
        else:
            profile["engagement"] = {
                "score": 0,
                "trend": "new",
                "factors": [],
                "calculated_at": None
            }

        # Get interaction statistics
        total_interactions = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp_id)
            .count()
        )
        
        last_interaction = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp_id)
            .order_by(desc(Interaction.interaction_date))
            .first()
        )

        profile["interaction_stats"] = {
            "total_interactions": total_interactions,
            "last_interaction_date": (
                last_interaction.interaction_date.isoformat()
                if last_interaction else None
            ),
            "days_since_last_contact": (
                (datetime.now() - last_interaction.interaction_date).days
                if last_interaction else None
            )
        }

        # Get recent interactions
        if include_interactions:
            limit = min(interaction_limit, 10)
            recent_interactions = (
                db.query(Interaction)
                .filter(Interaction.hcp_id == hcp_id)
                .order_by(desc(Interaction.interaction_date))
                .limit(limit)
                .all()
            )
            
            profile["recent_interactions"] = [
                {
                    "id": i.id,
                    "type": i.interaction_type,
                    "date": i.interaction_date.isoformat(),
                    "duration": i.duration_minutes,
                    "products_discussed": i.products_discussed,
                    "summary": i.summary,
                    "sentiment": i.sentiment,
                    "key_insights": i.key_insights,
                    "action_items": i.action_items,
                    "status": i.status
                }
                for i in recent_interactions
            ]

        # Get pending follow-ups
        pending_followups = (
            db.query(FollowUp)
            .filter(
                FollowUp.hcp_id == hcp_id,
                FollowUp.status == "pending"
            )
            .order_by(FollowUp.scheduled_date)
            .limit(3)
            .all()
        )
        
        profile["pending_followups"] = [
            {
                "id": f.id,
                "title": f.title,
                "scheduled_date": f.scheduled_date.isoformat(),
                "type": f.follow_up_type,
                "priority": f.priority,
                "ai_suggested": f.ai_suggested,
                "ai_reason": f.ai_reason
            }
            for f in pending_followups
        ]

        # Generate relationship summary
        profile["relationship_summary"] = _generate_relationship_summary(
            hcp=hcp,
            total_interactions=total_interactions,
            last_interaction=last_interaction,
            engagement_score=latest_score.score if latest_score else 0,
            pending_followups=len(pending_followups)
        )

        return profile

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }
    finally:
        db.close()


def _generate_relationship_summary(
    hcp, total_interactions: int, last_interaction,
    engagement_score: float, pending_followups: int
) -> str:
    """Generate a natural language relationship summary."""
    days_since = None
    if last_interaction:
        days_since = (datetime.now() - last_interaction.interaction_date).days
    
    summary_parts = [
        f"Dr. {hcp.name} is a {hcp.specialty} at {hcp.institution or 'an institution'}.",
        f"Classified as {hcp.tier} with {total_interactions} total interactions.",
    ]
    
    if days_since is not None:
        if days_since == 0:
            summary_parts.append("Last contacted today.")
        elif days_since == 1:
            summary_parts.append("Last contacted yesterday.")
        elif days_since <= 30:
            summary_parts.append(f"Last contacted {days_since} days ago.")
        else:
            summary_parts.append(
                f"⚠️ No contact in {days_since} days – consider re-engaging."
            )
    
    if engagement_score >= 70:
        summary_parts.append(f"High engagement score: {engagement_score:.0f}/100.")
    elif engagement_score >= 40:
        summary_parts.append(f"Moderate engagement score: {engagement_score:.0f}/100.")
    else:
        summary_parts.append(
            f"Low engagement score: {engagement_score:.0f}/100 – needs attention."
        )
    
    if pending_followups > 0:
        summary_parts.append(f"{pending_followups} pending follow-up(s) scheduled.")

    return " ".join(summary_parts)