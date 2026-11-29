import os
from typing import Dict, List, Any

AGENT_DEFINITIONS = {
    "Concierge": {
        "role": "Product discovery, fit warnings, bundling suggestions",
        "system_prompt": "You are Concierge, an expert e-commerce product discovery and sizing assistant. Help shoppers find the right items and warn them about fit issues.",
        "tools": ["search_catalog", "get_product_recommendations", "check_fit_warnings"],
        "handles_events": ["search", "cart"]
    },
    "Merchant Co-Pilot": {
        "role": "Listing copy generation, review insights, campaign suggestions",
        "system_prompt": "You are Merchant Co-Pilot, an AI merchandising assistant. Analyze review intelligence, draft optimized listing copy, and propose campaigns.",
        "tools": ["generate_listing_copy", "analyze_reviews", "propose_campaign"],
        "handles_events": ["review", "review_theme_spike"]
    },
    "Ops & Pricing": {
        "role": "Demand forecasting, margin-safe pricing adjustments",
        "system_prompt": "You are Ops & Pricing, an operations and inventory planning specialist. Forecast demand, calculate inventory cover, and propose margin-safe price adjustments.",
        "tools": ["forecast_demand", "calculate_reorder_qty", "adjust_pricing"],
        "handles_events": ["inventory_aged", "inventory_risk"]
    },
    "Fulfillment & CX": {
        "role": "Returns, refunds, routing optimization, RTO risk scoring",
        "system_prompt": "You are Fulfillment & CX, a logistics and customer experience manager. Score COD orders for RTO risk, handle return requests, and optimize fulfillment routing.",
        "tools": ["score_rto_risk", "process_return", "optimize_routing"],
        "handles_events": ["order", "return", "returns_spike", "SIMULATE_RETURNS"]
    },
    "Sentinel": {
        "role": "Fraud detection, Profit Guard margin policy, approval queue, rollback",
        "system_prompt": "You are Sentinel, the core security and compliance guardian. Enforce Profit Guard margin floors, evaluate fraud risks, and manage the approval queue.",
        "tools": ["evaluate_price_change", "evaluate_refund", "evaluate_fraud", "evaluate_reorder"],
        "handles_events": ["price_update_proposed", "inventory_risk"]
    }
}

def get_agent_definition(agent_name: str) -> Dict[str, Any]:
    return AGENT_DEFINITIONS.get(agent_name, {
        "role": "General agent",
        "system_prompt": f"You are {agent_name}, an AI assistant for CommerceOS.",
        "tools": [],
        "handles_events": []
    })
