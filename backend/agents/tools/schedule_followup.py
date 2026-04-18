from langchain_core.tools import tool
from typing import Dict, Any, Optional, List
from datetime import datetime

from backend.database.connection import SessionLocal
from backend.database.models import FollowUp, HCP, Interaction


@tool
def schedule_followup(
    hcp_id: int,
    title: str,
    scheduled_date: str,
    follow_up_type: str = "visit",
    priority: str = "medium",
    description: str = "",
    interaction_id: int = 0,
    ai_suggested: bool = False,
    ai_reason: str = ""
) -> Dict[str, Any]:
    """
    Schedule a follow-up activity with an HCP after an interaction.
    
    This tool creates follow-up reminders and tasks for field representatives.
    The AI can proactively suggest follow-ups based on interaction sentiment,
    product discussion stage, and HCP engagement patterns.
    
    Used by field reps to ensure timely HCP engagement and by the AI agent
    to automatically schedule follow-ups when action items are detected.
    
    Args:
        hcp_id: The HCP's unique identifier
        title: Brief title for the follow-up task
        scheduled_date: ISO format date/time for the follow-up
        follow_up_type: Type of follow-up - visit/call/email/webinar
        priority: Priority level - high/medium/low
        description: Detailed description of what to cover
        interaction_id: Optional ID of the interaction that triggered this follow-up
        ai_suggested: Whether this was AI-suggested (True) or manually created
        ai_reason: If AI-suggested, the reasoning behind the suggestion
    
    Returns:
        Dict with follow-up ID and scheduling confirmation
    """
    db = SessionLocal()
    try:
        # Verify HCP
        hcp = db.query(HCP).filter(HCP.id == hcp_id, HCP.is_active == True).first()
        if not hcp:
            return {
                "success": False,
                "error": f"HCP #{hcp_id} not found"
            }

        # Parse scheduled date
        try:
            scheduled_dt = datetime.fromisoformat(scheduled_date)
        except ValueError:
            return {
                "success": False,
                "error": f"Invalid date format: {scheduled_date}. Use ISO format."
            }

        # Validate follow-up type
        valid_types = ["visit", "call", "email", "webinar", "conference", "other"]
        if follow_up_type not in valid_types:
            follow_up_type = "visit"

        # Validate priority
        if priority not in ["high", "medium", "low"]:
            priority = "medium"

        # Verify interaction if provided
        linked_interaction_id = None
        if interaction_id > 0:
            interaction = db.query(Interaction).filter(
                Interaction.id == interaction_id
            ).first()
            if interaction:
                linked_interaction_id = interaction_id

        # Create follow-up
        followup = FollowUp(
            hcp_id=hcp_id,
            interaction_id=linked_interaction_id,
            title=title,
            description=description,
            scheduled_date=scheduled_dt,
            follow_up_type=follow_up_type,
            priority=priority,
            status="pending",
            ai_suggested=ai_suggested,
            ai_reason=ai_reason if ai_suggested else None
        )

        db.add(followup)
        db.commit()
        db.refresh(followup)

        # Format response
        days_until = (scheduled_dt.date() - datetime.now().date()).days
        
        if days_until == 0:
            timing_msg = "today"
        elif days_until == 1:
            timing_msg = "tomorrow"
        elif days_until > 0:
            timing_msg = f"in {days_until} days"
        else:
            timing_msg = f"{abs(days_until)} days ago (past due)"

        return {
            "success": True,
            "followup_id": followup.id,
            "hcp_name": hcp.name,
            "title": title,
            "scheduled_date": scheduled_dt.isoformat(),
            "timing": timing_msg,
            "follow_up_type": follow_up_type,
            "priority": priority,
            "ai_suggested": ai_suggested,
            "message": (
                f"✅ Follow-up '{title}' scheduled for {hcp.name} "
                f"({follow_up_type}) {timing_msg}. Priority: {priority.upper()}."
            )
        }

    except Exception as e:
        db.rollback()
        return {
            "success": False,
            "error": str(e)
        }
    finally:
        db.close()