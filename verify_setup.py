"""
Run this script to verify your setup is correct before starting.
python verify_setup.py
"""
import sys
import subprocess

def check(name, fn):
    try:
        result = fn()
        print(f"  [OK] {name}: {result}")
        return True
    except Exception as e:
        print(f"  [FAIL] {name}: {e}")
        return False

print("\nVerifying AI-CRM Setup...\n")

print("Python Packages:")
import importlib.metadata

def get_version(pkg):
    try:
        return importlib.metadata.version(pkg)
    except:
        return __import__(pkg.replace('-', '_')).__version__

packages = [
    ("FastAPI", lambda: get_version('fastapi')),
    ("SQLAlchemy", lambda: get_version('sqlalchemy')),
    ("LangGraph", lambda: get_version('langgraph')),
    ("LangChain-Groq", lambda: get_version('langchain-groq')),
    ("Groq", lambda: get_version('groq')),
    ("Psycopg2", lambda: get_version('psycopg2')),
]
results = [check(name, fn) for name, fn in packages]

print("\nEnvironment Variables:")
import os
from dotenv import load_dotenv
load_dotenv("backend/.env")
env_checks = [
    ("DATABASE_URL", lambda: "Set" if os.getenv("DATABASE_URL") else "[Missing]"),
    ("GROQ_API_KEY", lambda: "Set (hidden)" if os.getenv("GROQ_API_KEY") else "[Missing]"),
]
[check(name, fn) for name, fn in env_checks]

print("\nDatabase Connection:")
try:
    from backend.database.connection import engine
    with engine.connect() as conn:
        print("  [OK] PostgreSQL: Connected successfully")
except Exception as e:
        print(f"  [FAIL] PostgreSQL: {e}")

print("\nLangGraph Agent:")
check("Tools importable", lambda: f"{len(__import__('backend.agents.tools', fromlist=['TOOLS']).TOOLS)} tools loaded")

print("\n" + "="*50)
if all(results):
    print("All checks passed! Ready to run.")
    print("\nStart backend:  uvicorn backend.main:app --reload")
    print("Start frontend: cd frontend && npm start")
else:
    print("Some checks failed. Please review the errors above.")
print("="*50 + "\n")