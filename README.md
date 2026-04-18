# 🤖 AI-First CRM – HCP Module

> An AI-powered Customer Relationship Management system for pharmaceutical field representatives,
> featuring a LangGraph agent with 5 specialized tools for HCP engagement.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                          │
│  ┌──────────────┐  ┌───────────────────┐  ┌──────────────────┐  │
│  │  Structured  │  │   AI Chat (ARIA)  │  │    HCP List &    │  │
│  │    Form      │  │  LangGraph Agent  │  │   Interactions   │  │
│  └──────┬───────┘  └────────┬──────────┘  └────────┬─────────┘  │
│         │  Redux Store      │                       │            │
└─────────┼───────────────────┼───────────────────────┼────────────┘
          │                   │                       │
          ▼                   ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND (FastAPI)                           │
│  ┌─────────────┐  ┌──────────────────┐  ┌────────────────────┐  │
│  │ /api/inter  │  │   /api/chat      │  │    /api/hcps       │  │
│  │  actions    │  │  (LangGraph)     │  │                    │  │
│  └──────┬──────┘  └────────┬─────────┘  └─────────┬──────────┘  │
│         │                  │                       │             │
│  ┌──────▼──────────────────▼───────────────────────▼──────────┐  │
│  │                 LangGraph Agent (ARIA)                      │  │
│  │  ┌────────────┐ ┌──────────────┐ ┌────────────────────┐    │  │
│  │  │   agent    │→│    tools     │→│  gemma2-9b-it (Groq)│   │  │
│  │  │   node     │ │   node       │ │                    │    │  │
│  │  └────────────┘ └──────────────┘ └────────────────────┘    │  │
│  │                                                             │  │
│  │  Tools: log_interaction | edit_interaction | get_hcp_profile│  │
│  │         schedule_followup | analyze_engagement              │  │
│  └─────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PostgreSQL Database                          │
│   hcps | interactions | followups | engagement_scores           │
└─────────────────────────────────────────────────────────────────┘
```

---

## ✨ Features

- **Dual-Mode Interaction Logging**: Structured form OR conversational AI chat
- **5 LangGraph Tools**: Complete HCP engagement toolkit
- **AI Summarization**: Auto-generates summaries, extracts insights & action items
- **Sentiment Analysis**: Detects interaction sentiment (positive/neutral/negative)
- **Engagement Scoring**: 0–100 score with trend analysis and recommendations
- **HCP Directory**: Searchable, filterable HCP management
- **Follow-up Scheduling**: AI-suggested or manual scheduling

---

## 🤖 Role of the LangGraph Agent in Managing HCP Interactions

The LangGraph Agent (named ARIA - AI Representative Intelligence Assistant) acts as the intelligent core of the HCP CRM module. Its primary role is to bridge the gap between unstructured conversational data and structured CRM records. By leveraging a state graph architecture, the agent can:

1. **Contextualize Conversations:** Maintain the state of an ongoing interaction with an HCP, remembering past context and the current user intent.
2. **Dynamic Tool Execution:** Intelligently route user inputs to the appropriate tools (e.g., deciding whether a prompt is meant to log a new interaction, pull a profile, or schedule a follow-up).
3. **Data Extraction & Summarization:** Process natural language inputs from field representatives (like voice-to-text dictations) and use the LLM to extract key entities (products, sentiments, follow-up dates) and summarize clinical insights.
4. **Compliance & Accuracy:** Ensure that interactions are logged comprehensively and consistently, adhering to pharmaceutical sales best practices.

---

## 🛠️ LangGraph Agent Tools

The LangGraph agent utilizes the following 5 specific tools to manage sales-related activities:

| Tool | Description |
|------|-------------|
| **`log_interaction`** | **Captures interaction data.** This tool takes raw, natural-language notes provided by the field rep and uses the LLM to extract structured entities (e.g., products discussed, HCP sentiment, actionable next steps). It automatically generates a concise clinical summary and logs the structured data into the PostgreSQL database, ensuring consistency and completeness. |
| **`edit_interaction`** | **Modifies logged data.** This tool allows users to modify existing interaction records (e.g., appending forgotten details like sample distributions). It fetches the existing record by ID, applies the requested changes (using LLM understanding to parse what needs updating), and updates the database while maintaining an audit trail. |
| **`get_hcp_profile`** | Retrieves a comprehensive HCP profile, including their specialty, tier, and full historical interaction timeline to prepare reps before a meeting. |
| **`schedule_followup`** | Creates follow-up tasks and calendar events. It uses AI to suggest optimal follow-up timing based on the sentiment and action items extracted from recent interactions. |
| **`analyze_engagement`** | Performs deep engagement analytics, calculating a 0-100 score based on 4 factors (frequency, sentiment, responsiveness, and product interest) to flag at-risk relationships. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Redux Toolkit, Framer Motion |
| Backend | Python 3.11, FastAPI |
| AI Agent | LangGraph 0.2.x |
| LLM | Groq – gemma2-9b-it |
| Database | PostgreSQL 15 |
| Font | Google Inter |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL 15+
- Groq API Key ([Get one free](https://console.groq.com))

### 1. Clone Repository
```bash
git clone https://github.com/your-username/ai-crm-hcp.git
cd ai-crm-hcp
```

### 2. Backend Setup
```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env and add your GROQ_API_KEY and DATABASE_URL

# Create database
createdb ai_crm_hcp  # or use pgAdmin

# Start backend
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Seed Database (Optional but Recommended)
```bash
python -m backend.seed_data
```

### 4. Frontend Setup
```bash
cd frontend
npm install
# Create .env file
echo "REACT_APP_API_URL=http://localhost:8000" > .env
npm start
```

### 5. Docker (Alternative)
```bash
# Copy and configure .env
cp backend/.env.example .env
# Add GROQ_API_KEY to .env

docker-compose up --build
```

---

## 🌐 URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| API Docs (ReDoc) | http://localhost:8000/redoc |

---

## 📡 API Endpoints

### HCPs
```
GET    /api/hcps              - List all HCPs
POST   /api/hcps              - Create new HCP
GET    /api/hcps/{id}         - Get HCP profile
PUT    /api/hcps/{id}         - Update HCP
GET    /api/hcps/{id}/engagement - Get engagement analysis
```

### Interactions
```
GET    /api/interactions       - List interactions
POST   /api/interactions       - Log new interaction
GET    /api/interactions/{id}  - Get interaction details
PATCH  /api/interactions/{id}  - Edit interaction field
DELETE /api/interactions/{id}  - Archive interaction
```

### Chat (AI Agent)
```
POST   /api/chat               - Send message to ARIA agent
GET    /api/chat/health        - Check agent health
```

---

## 💬 Example Chat Prompts

```
"Log a 30-minute visit with HCP ID 1 today. We discussed Cardiomax and 
the doctor was very interested in the clinical trial data."

"Get the profile and engagement score for Dr. Sarah Chen (HCP 1)"

"Schedule a follow-up call with HCP 2 next Tuesday morning, high priority"

"Analyze the engagement trend for HCP ID 3 over the last 90 days"

"Edit interaction #5, update the raw_notes field to add sample details"
```

---

## 🗄️ Database Schema

```sql
hcps              - HCP master data (name, specialty, tier, territory)
interactions      - Logged interactions (AI-enriched with summary/sentiment)
followups         - Scheduled follow-up activities
engagement_scores - Historical engagement scoring records
```

---

## 📁 Project Structure

```
ai-crm-hcp/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── requirements.txt
│   ├── seed_data.py               # Demo data seeder
│   ├── .env.example
│   ├── database/
│   │   ├── connection.py          # SQLAlchemy setup
│   │   └── models.py              # DB models
│   ├── agents/
│   │   ├── hcp_agent.py           # LangGraph agent & graph
│   │   └── tools/
│   │       ├── log_interaction.py
│   │       ├── edit_interaction.py
│   │       ├── get_hcp_profile.py
│   │       ├── schedule_followup.py
│   │       └── analyze_engagement.py
│   ├── routers/
│   │   ├── interactions.py
│   │   ├── hcp.py
│   │   └── chat.py
│   └── schemas/
│       └── models.py
└── frontend/
    ├── package.json
    ├── public/index.html
    └── src/
        ├── App.js
        ├── index.js
        ├── index.css
        ├── store/
        │   ├── index.js
        │   └── slices/
        │       ├── interactionSlice.js
        │       ├── hcpSlice.js
        │       └── chatSlice.js
        └── components/
            ├── Layout/
            │   ├── Sidebar.jsx
            │   └── Header.jsx
            ├── Dashboard/
            │   └── DashboardScreen.jsx
            ├── LogInteraction/
            │   ├── LogInteractionScreen.jsx
            │   ├── StructuredForm.jsx
            │   └── ChatInterface.jsx
            ├── HCP/
            │   └── HCPListScreen.jsx
            └── Interactions/
                └── InteractionListScreen.jsx
```

---

## 🔑 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `GROQ_API_KEY` | Groq API key for LLM access | ✅ |
| `FRONTEND_URL` | Frontend URL for CORS | ✅ |
| `REACT_APP_API_URL` | Backend URL for frontend | ✅ |

---

## 👨‍💻 Development Notes

- The LangGraph agent uses `gemma2-9b-it` as primary model via Groq
- Fallback model: `llama-3.3-70b-versatile` (configurable)
- All interactions are PDMA compliant by design
- Redux manages all frontend state with async thunks
- Google Inter font used throughout UI

---

## 📜 License

MIT License – Built for AI-First CRM Assignment Round 1