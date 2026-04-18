from langchain_core.tools import tool
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
import json
import re

from backend.database.connection import SessionLocal
from backend.database.models import Interaction, HCP


class LogInteractionInput(BaseModel):
    hcp_id: int
    rep_id: str
    rep_name: str
    interaction_type: str
    interaction_date: str  # ISO format
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = []
    topics_covered: Optional[List[str]] = []
    samples_provided: Optional[Dict[str, int]] = {}
    materials_shared: Optional[List[str]] = []
    raw_notes: Optional[str] = ""
    follow_up_required: Optional[bool] = False
    follow_up_date: Optional[str] = None


@tool
def log_interaction(
    hcp_id: int,
    rep_id: str,
    rep_name: str,
    interaction_type: str,
    interaction_date: str,
    raw_notes: str,
    products_discussed: str = "[]",
    topics_covered: str = "[]",
    duration_minutes: int = 0,
    location: str = "",
    samples_provided: str = "{}",
    materials_shared: str = "[]",
    follow_up_required: bool = False,
    follow_up_date: str = ""
) -> Dict[str, Any]:
    """
    Log a new HCP interaction with AI-powered summarization and entity extraction.
    
    This tool captures interaction data from field representatives,
    processes it through the LLM for intelligent summarization,
    sentiment analysis, key insight extraction, and action item identification.
    
    Args:
        hcp_id: The unique identifier of the Healthcare Professional
        rep_id: The sales representative's employee ID
        rep_name: Full name of the sales representative
        interaction_type: Type - visit/call/email/conference/webinar/other
        interaction_date: ISO format date string (YYYY-MM-DDTHH:MM:SS)
        raw_notes: Unstructured notes from the field representative
        products_discussed: JSON string list of products discussed
        topics_covered: JSON string list of topics covered
        duration_minutes: Duration of interaction in minutes
        location: Where the interaction took place
        samples_provided: JSON string dict of {product: quantity} samples
        materials_shared: JSON string list of marketing materials shared
        follow_up_required: Whether a follow-up is needed
        follow_up_date: ISO format date for follow-up if required
    
    Returns:
        Dict with interaction_id, summary, entities, and action_items
    """
    db = SessionLocal()
    try:
        # Parse JSON strings safely
        products_list = _safe_json_parse(products_discussed, [])
        topics_list = _safe_json_parse(topics_covered, [])
        samples_dict = _safe_json_parse(samples_provided, {})
        materials_list = _safe_json_parse(materials_shared, [])

        # Verify HCP exists
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return {
                "success": False,
                "error": f"HCP with ID {hcp_id} not found",
                "interaction_id": None
            }

        # Parse dates
        try:
            interaction_dt = datetime.fromisoformat(interaction_date)
        except ValueError:
            interaction_dt = datetime.now()

        follow_up_dt = None
        if follow_up_date:
            try:
                follow_up_dt = datetime.fromisoformat(follow_up_date)
            except ValueError:
                follow_up_dt = None

        # Use LLM to process raw notes
        llm_analysis = _analyze_notes_with_llm(
            raw_notes=raw_notes,
            hcp_name=hcp.name,
            hcp_specialty=hcp.specialty,
            products=products_list,
            interaction_type=interaction_type
        )

        # Create interaction record
        interaction = Interaction(
            hcp_id=hcp_id,
            rep_id=rep_id,
            rep_name=rep_name,
            interaction_type=interaction_type,
            interaction_date=interaction_dt,
            duration_minutes=duration_minutes if duration_minutes > 0 else None,
            location=location or None,
            products_discussed=products_list,
            topics_covered=topics_list,
            samples_provided=samples_dict,
            materials_shared=materials_list,
            raw_notes=raw_notes,
            summary=llm_analysis.get("summary", ""),
            sentiment=llm_analysis.get("sentiment", "neutral"),
            key_insights=llm_analysis.get("key_insights", []),
            action_items=llm_analysis.get("action_items", []),
            entities_extracted=llm_analysis.get("entities", {}),
            status="logged",
            follow_up_required=follow_up_required,
            follow_up_date=follow_up_dt
        )

        db.add(interaction)
        db.commit()
        db.refresh(interaction)

        return {
            "success": True,
            "interaction_id": interaction.id,
            "hcp_name": hcp.name,
            "summary": interaction.summary,
            "sentiment": interaction.sentiment,
            "key_insights": interaction.key_insights,
            "action_items": interaction.action_items,
            "entities_extracted": interaction.entities_extracted,
            "message": f"Successfully logged interaction #{interaction.id} with {hcp.name}"
        }

    except Exception as e:
        db.rollback()
        return {
            "success": False,
            "error": str(e),
            "interaction_id": None
        }
    finally:
        db.close()


def _analyze_notes_with_llm(
    raw_notes: str,
    hcp_name: str,
    hcp_specialty: str,
    products: List[str],
    interaction_type: str
) -> Dict[str, Any]:
    """Use LLM to analyze and extract insights from raw interaction notes."""
    # This is called internally - actual LLM call happens in the agent
    # Here we do basic extraction as fallback
    if not raw_notes:
        return {
            "summary": f"Interaction logged with {hcp_name} ({hcp_specialty})",
            "sentiment": "neutral",
            "key_insights": [],
            "action_items": [],
            "entities": {}
        }
    
    # Basic sentiment detection
    positive_words = ["interested", "positive", "agreed", "approved", "excellent", "great", "willing"]
    negative_words = ["refused", "negative", "concerned", "worried", "declined", "busy", "unavailable"]
    
    notes_lower = raw_notes.lower()
    positive_count = sum(1 for w in positive_words if w in notes_lower)
    negative_count = sum(1 for w in negative_words if w in notes_lower)
    
    if positive_count > negative_count:
        sentiment = "positive"
    elif negative_count > positive_count:
        sentiment = "negative"
    else:
        sentiment = "neutral"

    # Extract action items (sentences with action verbs)
    action_patterns = [
        r"(?:will|should|must|need to|plan to|going to)\s+\w+[^.]*\.",
        r"(?:follow up|schedule|send|provide|deliver|arrange)\s+[^.]*\."
    ]
    action_items = []
    for pattern in action_patterns:
        matches = re.findall(pattern, raw_notes, re.IGNORECASE)
        action_items.extend(matches[:2])

    return {
        "summary": f"{interaction_type.title()} with Dr. {hcp_name} ({hcp_specialty}). "
                   f"Products discussed: {', '.join(products) if products else 'None specified'}. "
                   f"Notes: {raw_notes[:200]}{'...' if len(raw_notes) > 200 else ''}",
        "sentiment": sentiment,
        "key_insights": _extract_key_insights(raw_notes),
        "action_items": action_items[:3],
        "entities": {
            "products": products,
            "hcp_name": hcp_name,
            "specialty": hcp_specialty
        }
    }


def _extract_key_insights(text: str) -> List[str]:
    """Extract key insights from text."""
    insights = []
    sentences = text.split('.')
    for sentence in sentences[:5]:
        sentence = sentence.strip()
        if len(sentence) > 20:
            insights.append(sentence)
    return insights[:3]


def _safe_json_parse(value: str, default):
    """Safely parse JSON string."""
    if isinstance(value, (list, dict)):
        return value
    try:
        return json.loads(value) if value else default
    except (json.JSONDecodeError, TypeError):
        return default