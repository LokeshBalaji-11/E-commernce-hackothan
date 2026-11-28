import os
import json

class LLMAdapter:
    def __init__(self):
        self.mode = os.getenv("LLM_MODE", "mock")
        self.api_key = os.getenv("LLM_API_KEY", "")

    def invoke(self, agent_name: str, prompt: str, context: dict = None) -> str:
        if self.mode == "live" and self.api_key:
            # Placeholder for live LLM integration
            pass

        # Deterministic Mock Mode
        mock_responses = {
            "Concierge": "Analyzed product metadata. Fit warning generated: SKU-JKT-001 has 8 returns citing tight shoulders. Recommending sizing up.",
            "Merchant Co-Pilot": "Analyzed 30 reviews. Extracted 10 suspicious reviews. Generated optimized listing copy and campaign boost for summer items.",
            "Ops & Pricing": "Analyzed inventory age and demand. Proposed price adjustment on SKU-JKT-002. Margin check required by Sentinel.",
            "Fulfillment & CX": "Scanned 214 orders. Flagged 15 risky COD orders with RTO risk > 0.80. Routing optimized for speed.",
            "Sentinel": "Profit Guard evaluated proposal. Margin floor is 12.0%. Proposal evaluated: APPROVE."
        }
        return mock_responses.get(agent_name, f"Processed request for {agent_name} successfully in mock mode.")

llm_adapter = LLMAdapter()
