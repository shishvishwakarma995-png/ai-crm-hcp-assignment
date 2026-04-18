import os
from typing import Annotated, TypedDict, List, Optional, Any, Dict
from datetime import datetime
import json

from langchain_groq import ChatGroq
from langchain_core.messages import (
    BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage
)
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langgraph.graph import StateGraph, END, START
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode
from dotenv import load_dotenv

from backend.agents.tools.log_interaction import log_interaction
from backend.agents.tools.edit_interaction import edit_interaction
from backend.agents.tools.get_hcp_profile import get_hcp_profile
from backend.agents.tools.schedule_followup import schedule_followup
from backend.agents.tools.analyze_engagement import analyze_engagement

load_dotenv()

# =============================================
# STATE DEFINITION
# =============================================

class HCPAgentState(TypedDict):
    """State for the HCP CRM Agent."""
    messages: Annotated[List[BaseMessage], add_messages]
    current_hcp_id: Optional[int]
    current_interaction_id: Optional[int]
    rep_id: str
    rep_name: str
    session_context: Dict[str, Any]
    tool_results: List[Dict[str, Any]]
    iteration_count: int


# =============================================
# LLM & TOOLS SETUP
# =============================================

def create_llm(model: str = "llama-3.3-70b-versatile") -> ChatGroq:
    """Initialize Groq LLM."""
    return ChatGroq(
        model=model,
        api_key=os.getenv("GROQ_API_KEY"),
        temperature=0.1,
        max_tokens=4096,
    )


# Register all tools
TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_profile,
    schedule_followup,
    analyze_engagement
]

TOOL_NAMES = {tool.name: tool for tool in TOOLS}


# =============================================
# SYSTEM PROMPT
# =============================================

SYSTEM_PROMPT = """You are ARIA (AI Representative Intelligence Assistant), an expert AI assistant 
for pharmaceutical field representatives managing Healthcare Professional (HCP) relationships.

You are deeply knowledgeable about:
- Life sciences and pharmaceutical sales best practices
- HCP engagement strategies and compliance requirements
- CRM data management and interaction logging
- FDA promotional compliance (PDMA guidelines)

## Your Available Tools:
1. **log_interaction** - Log new HCP interactions with AI-powered summarization
2. **edit_interaction** - Modify existing logged interactions
3. **get_hcp_profile** - Retrieve comprehensive HCP information and history
4. **schedule_followup** - Schedule follow-up activities and reminders
5. **analyze_engagement** - Deep engagement analysis with recommendations

## Core Guidelines:
- Always be professional and PDMA-compliant in your suggestions
- Proactively suggest follow-ups when action items are detected
- When logging interactions, extract key clinical and business insights
- Flag at-risk HCP relationships requiring immediate attention
- Never fabricate medical or clinical information

## Interaction Logging Best Practices:
- Capture products discussed, samples provided, and materials shared
- Note HCP's receptiveness and any objections raised
- Identify next steps and required actions
- Assess overall interaction sentiment

Current Date/Time: {current_datetime}
Field Rep: {rep_name} (ID: {rep_id})
Active HCP Session: {current_hcp_id}

Respond naturally in conversation. When a user wants to log an interaction, 
gather all necessary information before calling the log_interaction tool.
Be concise but thorough in your responses."""


# =============================================
# AGENT NODES
# =============================================

def create_agent_node(llm_with_tools):
    """Create the main agent reasoning node."""
    
    def agent_node(state: HCPAgentState) -> HCPAgentState:
        """Main LLM reasoning step."""
        system_content = SYSTEM_PROMPT.format(
            current_datetime=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            rep_name=state.get("rep_name", "Unknown Rep"),
            rep_id=state.get("rep_id", "rep_001"),
            current_hcp_id=state.get("current_hcp_id", "None selected")
        )
        
        # Build messages with system prompt
        messages = [SystemMessage(content=system_content)] + state["messages"]
        
        # Invoke LLM with tools
        response = llm_with_tools.invoke(messages)
        
        return {
            "messages": [response],
            "iteration_count": state.get("iteration_count", 0) + 1
        }
    
    return agent_node


def create_tool_execution_node():
    """Create tool execution node with result tracking."""
    tool_node = ToolNode(tools=TOOLS)
    
    def tool_execution_node(state: HCPAgentState) -> HCPAgentState:
        """Execute tools and track results."""
        result = tool_node.invoke(state)
        
        # Track tool results in state
        tool_results = state.get("tool_results", [])
        for msg in result.get("messages", []):
            if isinstance(msg, ToolMessage):
                try:
                    tool_result = json.loads(msg.content)
                    tool_results.append({
                        "tool_name": msg.name if hasattr(msg, 'name') else "unknown",
                        "result": tool_result,
                        "timestamp": datetime.now().isoformat()
                    })
                    
                    # Update session context with key IDs
                    if isinstance(tool_result, dict):
                        if tool_result.get("interaction_id"):
                            result["current_interaction_id"] = tool_result["interaction_id"]
                        if tool_result.get("hcp_id"):
                            result["current_hcp_id"] = tool_result["hcp_id"]
                            
                except (json.JSONDecodeError, TypeError):
                    pass
        
        result["tool_results"] = tool_results
        return result
    
    return tool_execution_node


def should_continue(state: HCPAgentState) -> str:
    """Routing function - determine next node."""
    messages = state["messages"]
    last_message = messages[-1]
    
    # Check iteration limit to prevent infinite loops
    if state.get("iteration_count", 0) >= 10:
        return END
    
    # If last message has tool calls, go to tools
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        return "tools"
    
    # Otherwise end
    return END


# =============================================
# GRAPH CONSTRUCTION
# =============================================

def build_hcp_agent_graph() -> StateGraph:
    """Build and compile the LangGraph agent."""
    
    # Initialize LLM with tools bound
    llm = create_llm("llama-3.3-70b-versatile")
    llm_with_tools = llm.bind_tools(TOOLS)
    
    # Create nodes
    agent_node = create_agent_node(llm_with_tools)
    tool_node = create_tool_execution_node()
    
    # Build graph
    workflow = StateGraph(HCPAgentState)
    
    # Add nodes
    workflow.add_node("agent", agent_node)
    workflow.add_node("tools", tool_node)
    
    # Add edges
    workflow.add_edge(START, "agent")
    workflow.add_conditional_edges(
        "agent",
        should_continue,
        {
            "tools": "tools",
            END: END
        }
    )
    workflow.add_edge("tools", "agent")
    
    return workflow.compile()


# Singleton graph instance
_graph_instance = None


def get_hcp_agent():
    """Get or create the HCP agent graph."""
    global _graph_instance
    if _graph_instance is None:
        _graph_instance = build_hcp_agent_graph()
    return _graph_instance


async def run_agent(
    user_message: str,
    rep_id: str = "rep_001",
    rep_name: str = "Field Representative",
    hcp_id: Optional[int] = None,
    conversation_history: List[Dict] = None,
    session_context: Dict = None
) -> Dict[str, Any]:
    """
    Run the HCP agent with a user message.
    
    Args:
        user_message: The user's input message
        rep_id: Sales rep employee ID
        rep_name: Sales rep full name
        hcp_id: Current HCP context (if any)
        conversation_history: Previous messages in conversation
        session_context: Additional context data
    
    Returns:
        Dict with agent response and metadata
    """
    graph = get_hcp_agent()
    
    # Build message history
    messages = []
    if conversation_history:
        for msg in conversation_history:
            if msg.get("role") == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg.get("role") == "assistant":
                messages.append(AIMessage(content=msg["content"]))
    
    # Add current message
    messages.append(HumanMessage(content=user_message))
    
    # Initial state
    initial_state: HCPAgentState = {
        "messages": messages,
        "current_hcp_id": hcp_id,
        "current_interaction_id": None,
        "rep_id": rep_id,
        "rep_name": rep_name,
        "session_context": session_context or {},
        "tool_results": [],
        "iteration_count": 0
    }
    
    # Run graph
    try:
        final_state = await graph.ainvoke(initial_state)
        
        # Extract final AI response
        final_messages = final_state["messages"]
        ai_response = ""
        
        for msg in reversed(final_messages):
            if isinstance(msg, AIMessage) and msg.content:
                ai_response = msg.content
                break
        
        return {
            "success": True,
            "response": ai_response,
            "tool_results": final_state.get("tool_results", []),
            "current_hcp_id": final_state.get("current_hcp_id"),
            "current_interaction_id": final_state.get("current_interaction_id"),
            "iteration_count": final_state.get("iteration_count", 0),
            "messages": [
                {
                    "role": "assistant" if isinstance(m, AIMessage) else "user",
                    "content": m.content if hasattr(m, 'content') else str(m)
                }
                for m in final_messages
                if isinstance(m, (AIMessage, HumanMessage)) and m.content
            ]
        }
        
    except Exception as e:
        return {
            "success": False,
            "response": f"I encountered an error: {str(e)}. Please try again.",
            "error": str(e),
            "tool_results": [],
            "current_hcp_id": hcp_id
        }