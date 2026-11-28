import os
import sys
import time

# Add root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.config import load_environment
load_environment()

from backend.llm_router import llm_router

def run_smoke_test():
    os.environ["LLM_MODE"] = "live"
    print("=== COMMERCEOS LIVE SMOKE TEST ===")
    status = llm_router.get_status()
    print(f"LLM Status: {status}")

    # 1. Groq completion
    print("\n--- Testing Groq Completion ---")
    start = time.time()
    try:
        res_groq = llm_router.complete("structured_extract", [{"role": "user", "content": "List 3 top fashion trends for summer 2026 as JSON."}])
        latency = int((time.time() - start) * 1000)
        print(f"Provider: {res_groq.get('provider')}")
        print(f"Model: {res_groq.get('model')}")
        print(f"Latency: {res_groq.get('latency_ms', latency)}ms")
        print(f"Response: {res_groq.get('response')}")
    except Exception as e:
        print(f"Groq test error: {e}")

    # 2. Gemini completion
    print("\n--- Testing Gemini Completion ---")
    start = time.time()
    try:
        res_gemini = llm_router.complete("agent_reasoning", [{"role": "user", "content": "Analyze demand forecasting for wool coats."}])
        latency = int((time.time() - start) * 1000)
        print(f"Provider: {res_gemini.get('provider')}")
        print(f"Model: {res_gemini.get('model')}")
        print(f"Latency: {res_gemini.get('latency_ms', latency)}ms")
        print(f"Response: {res_gemini.get('response')}")
    except Exception as e:
        print(f"Gemini test error: {e}")

    # 3. Gemini grounded search
    print("\n--- Testing Gemini Grounded Search ---")
    start = time.time()
    try:
        search_gemini = llm_router.search("latest e-commerce AI trends 2026")
        latency = int((time.time() - start) * 1000)
        print(f"Provider: {search_gemini.get('provider')}")
        print(f"Latency: {latency}ms")
        print(f"Sources Count: {len(search_gemini.get('sources', []))}")
        print(f"Answer: {search_gemini.get('answer_text')}")
    except Exception as e:
        print(f"Gemini search error: {e}")

    # 4. Groq compound search
    print("\n--- Testing Groq Compound Search ---")
    start = time.time()
    try:
        search_groq = llm_router.search("autonomous retail agents benchmark")
        latency = int((time.time() - start) * 1000)
        print(f"Provider: {search_groq.get('provider')}")
        print(f"Latency: {latency}ms")
        print(f"Sources Count: {len(search_groq.get('sources', []))}")
        print(f"Answer: {search_groq.get('answer_text')}")
    except Exception as e:
        print(f"Groq search error: {e}")

    print("\n=== SMOKE TEST COMPLETE ===")

if __name__ == "__main__":
    run_smoke_test()
