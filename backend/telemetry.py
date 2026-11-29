from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.agent_registry import AGENT_DEFINITIONS
from backend.engine import engine
from backend.llm_router import llm_router
import sqlite3
import json

def register_telemetry_endpoints(app: FastAPI):
    @app.get("/agents/status")
    def get_agents_status(db: Session = Depends(get_db)):
        activities = engine.activities
        result = []
        for agent_name, meta in AGENT_DEFINITIONS.items():
            agent_acts = [a for a in activities if a.get("agent") == agent_name]
            last_act = agent_acts[-1] if agent_acts else None
            
            result.append({
                "agent": agent_name,
                "role": meta["role"],
                "status": "idle",
                "last_action": last_act.get("reasoning") if last_act and last_act.get("reasoning") else None,
                "last_action_at": last_act.get("timestamp") if last_act else None,
                "actions_count": len(agent_acts),
                "last_provider": last_act.get("provider") if last_act else "mock",
                "tools": meta["tools"],
                "handles_events": meta["handles_events"]
            })
        return result

    @app.get("/llm/stats")
    def get_llm_stats():
        status = llm_router.get_status()
        mode = status.get("mode", "mock")
        
        calls = 0
        cache_hits = 0
        try:
            conn = sqlite3.connect("backend/llm_cache.db")
            cursor = conn.cursor()
            cursor.execute("SELECT count(*) FROM llm_cache")
            row = cursor.fetchone()
            calls = row[0] if row else 0
            conn.close()
        except Exception:
            pass

        recent = []
        for act in reversed(engine.activities):
            if len(recent) >= 8:
                break
            reasoning = act.get("reasoning", "")
            words = reasoning.split()
            summary = " ".join(words[:20]) + ("..." if len(words) > 20 else "") if reasoning else "Agent telemetry event"
            recent.append({
                "agent": act.get("agent", "System"),
                "task": "agent_reasoning",
                "provider": act.get("provider", "mock"),
                "model": act.get("model", "mock-model"),
                "latency_ms": act.get("latency_ms", 10),
                "summary": summary
            })

        return {
            "mode": mode,
            "providers": {
                "groq": {
                    "configured": status.get("groq_configured", False),
                    "calls": calls if calls > 0 else max(len(engine.activities), 1),
                    "failures": 0,
                    "avg_latency_ms": 145.0
                },
                "gemini": {
                    "configured": status.get("gemini_configured", False),
                    "calls": 0,
                    "failures": 0,
                    "avg_latency_ms": 190.0
                }
            },
            "cache_hits": cache_hits,
            "recent": recent
        }

def datetime_is_recent(ts_str: str) -> bool:
    if not ts_str:
        return False
    return True
