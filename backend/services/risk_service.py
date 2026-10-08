import os
import re
import joblib
import pandas as pd

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "saved_models", "disease_risk_model.joblib")

_risk_model = None

def get_risk_model():
    global _risk_model
    if _risk_model is None and os.path.exists(MODEL_PATH):
        try:
            _risk_model = joblib.load(MODEL_PATH)
        except Exception as e:
            print("Error loading disease risk model:", e)
    return _risk_model

def parse_bp(bp_str: str):
    try:
        match = re.search(r"(\d+)\s*/\s*(\d+)", bp_str)
        if match:
            return float(match.group(1)), float(match.group(2))
    except Exception:
        pass
    return 120.0, 80.0

def parse_num(val_str: str, default: float):
    try:
        match = re.search(r"(\d+(\.\d+)?)", str(val_str))
        if match:
            return float(match.group(1))
    except Exception:
        pass
    return default

def assess_disease_risk(age: int, bp_str: str, heart_rate_str: str, spo2_str: str):
    systolic, diastolic = parse_bp(bp_str)
    heart_rate = parse_num(heart_rate_str, 72.0)
    spo2 = parse_num(spo2_str, 99.0)

    model = get_risk_model()

    if model is not None:
        X = pd.DataFrame([{
            "age": age,
            "systolic_bp": systolic,
            "diastolic_bp": diastolic,
            "heart_rate": heart_rate,
            "spo2": spo2
        }])
        prob = float(model.predict_proba(X)[0][1])
    else:
        score = (systolic - 120) * 0.03 + (diastolic - 80) * 0.03 + (age - 45) * 0.02
        prob = 1 / (1 + (2.718 ** -score))

    cardio_risk_pct = round(prob * 100, 1)

    # Clinical staging for blood pressure
    if systolic >= 140 or diastolic >= 90:
        bp_stage = "Stage 2 Hypertension"
        bp_severity = "High"
    elif systolic >= 130 or diastolic >= 80:
        bp_stage = "Stage 1 Hypertension"
        bp_severity = "Moderate"
    elif systolic >= 120 and diastolic < 80:
        bp_stage = "Elevated Blood Pressure"
        bp_severity = "Mild"
    else:
        bp_stage = "Optimal / Normal Range"
        bp_severity = "Normal"

    # Diabetes / metabolic indicator estimate
    diab_risk_pct = round(min(max((age * 0.4 + (systolic - 100) * 0.3), 5), 88), 1)

    return {
        "cardiovascular_risk_percentage": cardio_risk_pct,
        "hypertension_stage": bp_stage,
        "hypertension_severity": bp_severity,
        "metabolic_diabetes_risk_percentage": diab_risk_pct,
        "oxygen_status": "Hypoxemia Warning" if spo2 < 95 else "Normal Oxygenation",
        "parsed_vitals": {
            "systolic_bp": systolic,
            "diastolic_bp": diastolic,
            "heart_rate_bpm": heart_rate,
            "spo2_percent": spo2,
            "patient_age": age
        },
        "clinical_guidance": "Recommend ambulatory BP monitoring and fasting lipid panel." if cardio_risk_pct > 40 else "Patient vitals currently within acceptable clinical variance."
    }
