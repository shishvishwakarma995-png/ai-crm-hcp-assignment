from backend.agents.tools.log_interaction import log_interaction
from backend.agents.tools.edit_interaction import edit_interaction
from backend.agents.tools.get_hcp_profile import get_hcp_profile
from backend.agents.tools.schedule_followup import schedule_followup
from backend.agents.tools.analyze_engagement import analyze_engagement

TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_profile,
    schedule_followup,
    analyze_engagement,
]

__all__ = [
    "log_interaction",
    "edit_interaction",
    "get_hcp_profile",
    "schedule_followup",
    "analyze_engagement",
    "TOOLS"
]