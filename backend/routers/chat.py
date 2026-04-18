from fastapi import APIRouter, HTTPException
from typing import Dict, Any

from backend.schemas.models import ChatRequest, ChatResponse
from backend.agents.hcp_agent import run_agent

router = APIRouter(prefix="/api/chat", tags=["AI Chat"])


@router.post("/", response_model=ChatResponse)
async def chat_with_agent(payload: ChatRequest):
    """
    Send a message to the HCP AI Agent.
    
    The agent can:
    - Log new interactions via natural language
    - Edit existing interactions
    - Retrieve HCP profiles and history
    - Schedule follow-ups
    - Analyze engagement patterns
    """
    try:
        # Convert Pydantic models to dicts
        history = [
            {"role": msg.role, "content": msg.content}
            for msg in (payload.conversation_history or [])
        ]
        
        result = await run_agent(
            user_message=payload.message,
            rep_id=payload.rep_id,
            rep_name=payload.rep_name,
            hcp_id=payload.hcp_id,
            conversation_history=history,
            session_context=payload.session_context or {}
        )
        
        return ChatResponse(
            success=result.get("success", False),
            response=result.get("response", ""),
            tool_results=result.get("tool_results", []),
            current_hcp_id=result.get("current_hcp_id"),
            current_interaction_id=result.get("current_interaction_id"),
            error=result.get("error")
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health")
async def check_agent_health():
    """Verify agent is operational."""
    try:
        result = await run_agent(
            user_message="Hello, are you operational?",
            rep_id="health_check",
            rep_name="System"
        )
        return {
            "status": "healthy",
            "agent_response": result.get("response", ""),
            "model": "llama-3.3-70b-versatile"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }