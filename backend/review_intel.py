import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from backend.models import ReviewModel, ProductModel, ApprovalQueueModel

THEME_KEYWORDS = {
    "fit": ["tight", "runs small", "too small", "snug shoulders"],
    "quality": ["zipper", "broke", "stitching"],
    "color": ["color different", "faded"],
    "shipping": ["late", "delayed"],
    "material": ["thin", "cheap fabric"],
    "price": ["expensive", "price", "cost"]
}

SUGGESTED_FIX_MAP = {
    "fit": "Add a sizing note: runs small, size up",
    "quality": "Inspect batch quality control and reinforced stitching",
    "color": "Update product imagery to accurately reflect color swatch",
    "shipping": "Switch fulfillment carrier for faster routing",
    "material": "Review fabric GSM specs with supplier",
    "price": "Evaluate competitive pricing tier"
}

def assign_themes_to_comment(comment: str) -> list:
    comment_lower = comment.lower()
    matched = []
    for theme, keywords in THEME_KEYWORDS.items():
        if any(kw in comment_lower for kw in keywords):
            matched.append(theme.capitalize())
    return matched

def compute_review_intel_for_product(db: Session, product_id: int, sku: str):
    reviews = db.query(ReviewModel).filter(ReviewModel.product_id == product_id).all()
    total_reviews = len(reviews)
    
    now = datetime.utcnow()
    thirty_days_ago = now - timedelta(days=30)
    sixty_days_ago = now - timedelta(days=60)
    
    theme_stats = {t.capitalize(): {"count": 0, "last_30": 0, "prev_30": 0, "quotes": []} for t in THEME_KEYWORDS.keys()}
    
    for rev in reviews:
        matched = assign_themes_to_comment(rev.comment)
        created = rev.created_at or now
        is_last_30 = created >= thirty_days_ago
        
        for t in matched:
            if t in theme_stats:
                theme_stats[t]["count"] += 1
                if is_last_30:
                    theme_stats[t]["last_30"] += 1
                else:
                    theme_stats[t]["prev_30"] += 1
                
                # collect short quotes under 15 words
                words = rev.comment.split()
                if len(words) <= 15 and len(theme_stats[t]["quotes"]) < 2:
                    if rev.comment not in theme_stats[t]["quotes"]:
                        theme_stats[t]["quotes"].append(rev.comment)

    themes_result = []
    top_spike_theme = None
    max_trend_pct = -999.0
    
    for theme_name, data in theme_stats.items():
        count = data["count"]
        share = round(count / total_reviews, 2) if total_reviews > 0 else 0.0
        last_30 = data["last_30"]
        prev_30 = data["prev_30"]
        
        # trend math
        if prev_30 > 0:
            trend_pct = round(((last_30 - prev_30) / prev_30) * 100.0, 1)
        else:
            trend_pct = 100.0 if last_30 > 0 else 0.0
            
        if last_30 > prev_30:
            trend = "up"
        elif last_30 < prev_30:
            trend = "down"
        else:
            trend = "flat"
            
        quotes = data["quotes"]
        if not quotes:
            quotes = [f"Standard feedback regarding {theme_name.lower()}."]
            
        themes_result.append({
            "theme": theme_name,
            "count": count,
            "share": share,
            "trend": trend,
            "trend_pct": trend_pct,
            "quotes": quotes
        })
        
        if count >= 8 and trend == "up" and trend_pct > max_trend_pct:
            max_trend_pct = trend_pct
            top_spike_theme = theme_name

    suggested_fix = None
    if top_spike_theme and top_spike_theme.lower() in SUGGESTED_FIX_MAP:
        suggested_fix = SUGGESTED_FIX_MAP[top_spike_theme.lower()]
        
    return {
        "sku": sku,
        "total_reviews": total_reviews,
        "themes": themes_result,
        "suggested_fix": suggested_fix
    }, top_spike_theme, max_trend_pct

def get_global_review_intel_summary(db: Session):
    products = db.query(ProductModel).all()
    theme_agg = {t.capitalize(): {"count": 0, "skus": set()} for t in THEME_KEYWORDS.keys()}
    spikes = []
    
    for prod in products:
        intel, spike_theme, trend_pct = compute_review_intel_for_product(db, prod.id, prod.sku)
        for t_obj in intel["themes"]:
            t_name = t_obj["theme"]
            cnt = t_obj["count"]
            if cnt > 0 and t_name in theme_agg:
                theme_agg[t_name]["count"] += cnt
                theme_agg[t_name]["skus"].add(prod.sku)
                
        if spike_theme and t_obj["count"] >= 8:
            spikes.append({
                "sku": prod.sku,
                "theme": spike_theme,
                "count": t_obj["count"],
                "trend_pct": t_obj["trend_pct"]
            })
            
    themes_summary = [
        {"theme": k, "count": v["count"], "skus": list(v["skus"])}
        for k, v in theme_agg.items() if v["count"] > 0
    ]
    
    return {
        "themes": themes_summary,
        "spikes": spikes
    }
