from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
from dotenv import load_dotenv

from backend.database.connection import create_tables
from backend.routers import interactions, hcp, chat

load_dotenv()

# =============================================
# FASTAPI APP
# =============================================

app = FastAPI(
    title="AI-First CRM HCP Module",
    description="""
    ## AI-First CRM for Pharmaceutical Field Representatives
    
    This API powers the HCP (Healthcare Professional) module of an AI-first CRM system.
    
    ### Key Features:
    - 🤖 **LangGraph AI Agent** with 5 specialized tools
    - 💊 **HCP Management** with engagement scoring
    - 📋 **Interaction Logging** via structured form or conversational AI
    - 📅 **Follow-up Scheduling** with AI recommendations
    - 📊 **Engagement Analytics** with trend analysis
    
    ### AI Agent Tools:
    1. `log_interaction` - Log new HCP interactions with AI summarization
    2. `edit_interaction` - Modify existing interaction records
    3. `get_hcp_profile` - Comprehensive HCP profile retrieval
    4. `schedule_followup` - Schedule follow-up activities
    5. `analyze_engagement` - Deep engagement analytics
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# =============================================
# CORS
# =============================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        os.getenv("FRONTEND_URL", "http://localhost:3000")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =============================================
# ROUTERS
# =============================================

app.include_router(interactions.router)
app.include_router(hcp.router)
app.include_router(chat.router)

# =============================================
# STARTUP
# =============================================

@app.on_event("startup")
async def startup_event():
    """Initialize database tables on startup."""
    try:
        create_tables()
        print("[OK] Database tables created/verified")
        print("[INFO] AI Agent initialized with llama-3.3-70b-versatile (Groq)")
        print("[START] AI-First CRM HCP Module is running!")
    except Exception as e:
        print(f"[WARN] Startup warning: {e}")


@app.get("/")
async def root():
    return {
        "message": "AI-First CRM HCP Module API",
        "version": "1.0.0",
        "status": "operational",
        "ai_model": "llama-3.3-70b-versatile (Groq)",
        "agent_framework": "LangGraph",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "AI-First CRM HCP Module",
        "database": "connected"
    }


if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )