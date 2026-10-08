import os
import joblib
import pandas as pd

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "saved_models", "noshow_model.joblib")

_model = None

def get_noshow_model():
    global _model
    if _model is None and os.path.exists(MODEL_PATH):
        try:
            _model = joblib.load(MODEL_PATH)
        except Exception as e:
            print("Error loading noshow model:", e)
    return _model

def predict_noshow_risk(age: int, lead_days: int, previous_noshows: int, hour: int = 10, day_of_week: int = 1, fee: float = 100.0):
    model = get_noshow_model()

    if model is not None:
        X = pd.DataFrame([{
            "age": age,
            "lead_days": lead_days,
            "previous_noshows": previous_noshows,
            "hour": hour,
            "day_of_week": day_of_week,
            "fee": fee
        }])
        prob = float(model.predict_proba(X)[0][1])
    else:
        # Fallback heuristic calculation
        base = 0.12
        base += lead_days * 0.02
        base += previous_noshows * 0.25
        if age < 25 or age > 75:
            base += 0.05
        prob = min(max(base, 0.05), 0.95)

    risk_percentage = round(prob * 100, 1)

    if risk_percentage >= 60:
        level = "High"
        color = "rose"
        recommendation = "Send automated SMS reminder 24h prior & offer transportation concierge."
    elif risk_percentage >= 30:
        level = "Moderate"
        color = "amber"
        recommendation = "Standard email confirmation & calendar invite dispatched."
    else:
        level = "Low"
        color = "emerald"
        recommendation = "High reliability profile; confirmed attendance likely."

    return {
        "noshow_probability": prob,
        "risk_percentage": risk_percentage,
        "risk_level": level,
        "indicator_color": color,
        "recommendation": recommendation,
        "factors": {
            "lead_time_days": lead_days,
            "past_unattended_count": previous_noshows,
            "patient_age": age
        }
    }
