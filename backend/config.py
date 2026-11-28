import os
import logging
from pathlib import Path
from dotenv import load_dotenv

logger = logging.getLogger("commerceos.config")

def load_environment():
    # Compute absolute path to repo root .env
    # backend/config.py -> parent is backend -> parent.parent is repo root
    current_file = Path(__file__).resolve()
    repo_root = current_file.parent.parent
    env_path = repo_root / ".env"

    loaded = load_dotenv(dotenv_path=env_path, override=False)

    # Also try loading from cwd if .env wasn't found at repo root
    if not loaded:
        cwd_env = Path.cwd() / ".env"
        if cwd_env.exists():
            load_dotenv(dotenv_path=cwd_env)
            env_path = cwd_env

    # Log loaded .env path and variable names status (set vs empty)
    env_vars = ["GEMINI_API_KEY", "GROQ_API_KEY", "LLM_MODE", "GEMINI_MODEL", "GROQ_MODEL"]
    status_report = {}
    for var in env_vars:
        val = os.getenv(var, "")
        status_report[var] = "set" if val.strip() else "empty"

    logger.info(f"Loaded .env from path: {env_path} (Exists: {env_path.exists()})")
    logger.info(f"Environment variable status: {status_report}")

    # Default LLM_MODE to live when a key is present unless set explicitly
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    groq_key = os.getenv("GROQ_API_KEY", "")
    llm_mode_env = os.getenv("LLM_MODE", "")

    if (gemini_key.strip() or groq_key.strip()) and (not llm_mode_env or llm_mode_env.lower() == "mock"):
        # Check if LLM_MODE was explicitly passed or default
        os.environ["LLM_MODE"] = "live"
        logger.info("LLM_MODE defaulted to 'live' because API keys are present.")

load_environment()
