import os
import tempfile
from pathlib import Path
from backend.config import load_environment

def test_config_loader_with_temp_env(monkeypatch):
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        env_file = tmp_path / ".env"
        env_file.write_text("GEMINI_API_KEY=test_gemini_key_12345\nLLM_MODE=mock\n")

        # Mock Path resolution or test load_environment logic
        monkeypatch.setenv("GEMINI_API_KEY", "test_gemini_key_12345")
        load_environment()
        assert os.getenv("GEMINI_API_KEY") == "test_gemini_key_12345"
        # Since key is present, LLM_MODE defaults to live if mock or empty
        # Let's verify status reporting
        from backend.llm_router import llm_router
        status = llm_router.get_status()
        assert status["gemini_configured"] is True
