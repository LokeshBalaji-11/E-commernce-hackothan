import numpy as np
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from backend.models import DailySalesModel, ProductModel

def compute_forecast(db: Session, sku: str):
    sales_records = db.query(DailySalesModel).filter(DailySalesModel.sku == sku).order_by(DailySalesModel.date.asc()).all()
    if not sales_records:
        return {
            "sku": sku,
            "history": [],
            "forecast": [],
            "kpis": {
                "days_of_cover": 999.0,
                "stockout_date": None,
                "reorder_qty": 0,
                "mape": 0.0,
                "status": "ok"
            }
        }

    history = [{"date": r.date, "units": r.units} for r in sales_records]
    y = np.array([r.units for r in sales_records], dtype=float)
    n = len(y)
    dates = [datetime.strptime(r.date, "%Y-%m-%d") for r in sales_records]

    train_end_idx = n - 14 if n >= 14 else max(1, n - 2)
    y_train = y[:train_end_idx]
    y_test = y[train_end_idx:]

    def fit_and_predict(y_data, horizon):
        nt = len(y_data)
        t = np.arange(nt, dtype=float)
        if nt > 1:
            b, a = np.polyfit(t, y_data, 1)
        else:
            a, b = y_data[0], 0.0

        trend_train = a + b * t
        detrended = y_data - trend_train

        dow_sum = np.zeros(7)
        dow_count = np.zeros(7)
        for i in range(nt):
            dow = (dates[i].weekday()) % 7
            dow_sum[dow] += detrended[i]
            dow_count[dow] += 1
        
        seasonal = np.zeros(7)
        for d in range(7):
            if dow_count[d] > 0:
                seasonal[d] = dow_sum[d] / dow_count[d]
        seasonal -= np.mean(seasonal)
        return a, b, seasonal

    a_tr, b_tr, seas_tr = fit_and_predict(y_train, len(y_test))
    test_preds = []
    for i, test_idx in enumerate(range(train_end_idx, n)):
        t_val = test_idx
        dow = (dates[test_idx].weekday()) % 7
        pred = max(0.0, a_tr + b_tr * t_val + seas_tr[dow])
        test_preds.append(pred)
    
    test_preds = np.array(test_preds)
    actuals = y[train_end_idx:]
    if len(actuals) > 0:
        non_zero_mask = actuals > 0
        if np.any(non_zero_mask):
            mape = float(np.mean(np.abs((actuals[non_zero_mask] - test_preds[non_zero_mask]) / actuals[non_zero_mask])) * 100)
        else:
            mape = 0.0
    else:
        mape = 0.0

    a_all, b_all, seas_all = fit_and_predict(y, n)
    fitted_all_vals = np.array([max(0.0, a_all + b_all * i + seas_all[(dates[i].weekday()) % 7]) for i in range(n)])
    residuals = y - fitted_all_vals
    resid_std = float(np.std(residuals)) if len(residuals) > 1 else 1.0

    last_date = dates[-1]
    forecast = []
    cum_demand = 0.0
    
    product = db.query(ProductModel).filter(ProductModel.sku == sku).first()
    stock = product.stock if product else 50

    stockout_date = None
    forecast_daily_units = []

    for step in range(1, 29):
        f_date = last_date + timedelta(days=step)
        t_val = n + step - 1
        dow = (f_date.weekday()) % 7
        pred_val = max(0.0, a_all + b_all * t_val + seas_all[dow])
        forecast_daily_units.append(pred_val)
        
        lo = max(0.0, pred_val - 1.28 * resid_std)
        hi = pred_val + 1.28 * resid_std

        forecast.append({
            "date": f_date.strftime("%Y-%m-%d"),
            "units": round(float(pred_val), 2),
            "lo": round(float(lo), 2),
            "hi": round(float(hi), 2)
        })

        cum_demand += pred_val
        if stockout_date is None and cum_demand >= stock:
            stockout_date = f_date.strftime("%Y-%m-%d")

    avg_forecast_demand = float(np.mean(forecast_daily_units)) if forecast_daily_units else 1.0
    if avg_forecast_demand <= 0:
        avg_forecast_demand = 0.1

    days_of_cover = round(float(stock / avg_forecast_demand), 1)

    lead_time_demand = sum(forecast_daily_units[:14])
    safety_stock = 1.28 * resid_std * np.sqrt(14)
    reorder_qty = int(max(0, np.ceil(lead_time_demand + safety_stock - stock)))

    if days_of_cover < 10:
        status = "stockout_risk"
    elif days_of_cover <= 21:
        status = "reorder_soon"
    else:
        status = "ok"

    return {
        "sku": sku,
        "history": history,
        "forecast": forecast,
        "kpis": {
            "days_of_cover": days_of_cover,
            "stockout_date": stockout_date,
            "reorder_qty": reorder_qty,
            "mape": round(mape, 2),
            "status": status
        }
    }

def get_forecast_for_sku(db: Session, product_id: int, sku: str):
    return compute_forecast(db, sku)

def get_forecast_summary(db: Session):
    products = db.query(ProductModel).all()
    summary = []
    for p in products:
        res = compute_forecast(db, p.sku)
        summary.append({
            "sku": p.sku,
            "name": p.name,
            "status": res["kpis"]["status"],
            "days_of_cover": res["kpis"]["days_of_cover"]
        })
    return summary
