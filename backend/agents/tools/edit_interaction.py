from langchain_core.tools import tool
from typing import Optional, List, Dict, Any
from datetime import datetime
import json

from backend.database.connection import SessionLocal
from backend.database.models import Interaction, HCP


@tool
def edit_interaction(
    interaction_id: int,
    field_to_update: str,
    new_value: str,
    reason_for_edit: str = ""
) -> Dict[str, Any]:
    """
    Edit/modify an existing logged HCP interaction.
    
    This tool allows field representatives and managers to modify
    previously logged interaction data. All edits are tracked with
    the reason for modification. The LLM re-processes the summary
    if notes are updated.
    
    Args:
        interaction_id: The unique ID of the interaction to edit
        field_to_update: Which field to update. Options:
                        'raw_notes', 'interaction_type', 'duration_minutes',
                        'location', 'products_discussed', 'topics_covered',
                        'samples_provided', 'materials_shared',
                        'follow_up_required', 'follow_up_date', 'status',
                        'sentiment', 'summary'
        new_value: The new value as a string (JSON string for list/dict fields)
        reason_for_edit: Reason for modifying this field
    
    Returns:
        Dict with success status and updated interaction details
    """
    db = SessionLocal()
    try:
        # Fetch existing interaction
        interaction = db.query(Interaction).filter(
            Interaction.id == interaction_id
        ).first()
        
        if not interaction:
            return {
                "success": False,
                "error": f"Interaction #{interaction_id} not found",
                "interaction_id": interaction_id
            }

        # Define allowed fields and their types
        field_config = {
            "raw_notes": {"type": "str", "triggers_reanalysis": True},
            "interaction_type": {"type": "str", "triggers_reanalysis": False},
            "duration_minutes": {"type": "int", "triggers_reanalysis": False},
            "location": {"type": "str", "triggers_reanalysis": False},
            "products_discussed": {"type": "json_list", "triggers_reanalysis": True},
            "topics_covered": {"type": "json_list", "triggers_reanalysis": False},
            "samples_provided": {"type": "json_dict", "triggers_reanalysis": False},
            "materials_shared": {"type": "json_list", "triggers_reanalysis": False},
            "follow_up_required": {"type": "bool", "triggers_reanalysis": False},
            "follow_up_date": {"type": "datetime", "triggers_reanalysis": False},
            "status": {"type": "str", "triggers_reanalysis": False},
            "sentiment": {"type": "str", "triggers_reanalysis": False},
            "summary": {"type": "str", "triggers_reanalysis": False},
        }

        if field_to_update not in field_config:
            return {
                "success": False,
                "error": f"Field '{field_to_update}' is not editable. "
                         f"Allowed fields: {list(field_config.keys())}",
                "interaction_id": interaction_id
            }

        config = field_config[field_to_update]
        
        # Convert new_value to appropriate type
        converted_value = _convert_value(new_value, config["type"])
        if converted_value is None and new_value not in ("", "null", "none"):
            return {
                "success": False,
                "error": f"Could not convert '{new_value}' to type '{config['type']}'",
                "interaction_id": interaction_id
            }

        # Store old value for audit
        old_value = getattr(interaction, field_to_update, None)
        
        # Apply the update
        setattr(interaction, field_to_update, converted_value)
        
        # Store edit metadata in entities_extracted
        if not interaction.entities_extracted:
            interaction.entities_extracted = {}
        
        if "edit_history" not in interaction.entities_extracted:
            interaction.entities_extracted["edit_history"] = []
        
        interaction.entities_extracted["edit_history"].append({
            "field": field_to_update,
            "old_value": str(old_value),
            "new_value": str(converted_value),
            "reason": reason_for_edit,
            "edited_at": datetime.now().isoformat()
        })

        # Re-analyze if notes were updated
        if config["triggers_reanalysis"] and field_to_update == "raw_notes":
            new_summary = _regenerate_summary(
                raw_notes=new_value,
                interaction=interaction
            )
            interaction.summary = new_summary

        db.commit()
        db.refresh(interaction)

        # Fetch HCP name
        hcp = db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
        hcp_name = hcp.name if hcp else "Unknown HCP"

        return {
            "success": True,
            "interaction_id": interaction_id,
            "hcp_name": hcp_name,
            "field_updated": field_to_update,
            "old_value": str(old_value),
            "new_value": str(converted_value),
            "summary": interaction.summary,
            "message": f"Successfully updated '{field_to_update}' for interaction #{interaction_id}"
        }

    except Exception as e:
        db.rollback()
        return {
            "success": False,
            "error": str(e),
            "interaction_id": interaction_id
        }
    finally:
        db.close()


def _convert_value(value: str, type_str: str):
    """Convert string value to appropriate Python type."""
    try:
        if type_str == "str":
            return value
        elif type_str == "int":
            return int(value)
        elif type_str == "float":
            return float(value)
        elif type_str == "bool":
            return value.lower() in ("true", "1", "yes")
        elif type_str == "json_list":
            parsed = json.loads(value)
            return parsed if isinstance(parsed, list) else [parsed]
        elif type_str == "json_dict":
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        elif type_str == "datetime":
            return datetime.fromisoformat(value) if value else None
        else:
            return value
    except (ValueError, json.JSONDecodeError):
        return None


def _regenerate_summary(raw_notes: str, interaction) -> str:
    """Regenerate summary when notes are updated."""
    products = interaction.products_discussed or []
    return (
        f"[Updated] {interaction.interaction_type.title()} interaction. "
        f"Products: {', '.join(products) if products else 'None'}. "
        f"Notes: {raw_notes[:300]}{'...' if len(raw_notes) > 300 else ''}"
    )