import os
import joblib

from backend.services.gemini_service import call_gemini, parse_json_response

URGENCY_MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "saved_models", "triage_urgency_pipeline.joblib")
DEPT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "saved_models", "triage_dept_pipeline.joblib")

_urgency_pipe = None
_dept_pipe = None

def get_triage_pipelines():
    global _urgency_pipe, _dept_pipe
    if _urgency_pipe is None and os.path.exists(URGENCY_MODEL_PATH):
        try:
            _urgency_pipe = joblib.load(URGENCY_MODEL_PATH)
        except Exception as e:
            print("Error loading urgency pipeline:", e)
            
    if _dept_pipe is None and os.path.exists(DEPT_MODEL_PATH):
        try:
            _dept_pipe = joblib.load(DEPT_MODEL_PATH)
        except Exception as e:
            print("Error loading dept pipeline:", e)

    return _urgency_pipe, _dept_pipe

def _build_triage_result(urgency: str, confidence: float, dept: str, text: str, engine: str):
    # Action protocol based on urgency
    if urgency == "Emergency":
        action_plan = "IMMEDIATE TRIAGE: Direct to Emergency Bay / Notify Attending Medical Officer."
        priority_rank = 1
        badge_color = "rose"
    elif urgency == "Urgent":
        action_plan = "EXPEDITE CONSULTATION: Target clinical evaluation within 30-45 minutes."
        priority_rank = 2
        badge_color = "amber"
    else:
        action_plan = "STANDARD INTAKE: Scheduled elective consultation workflow."
        priority_rank = 3
        badge_color = "emerald"

    return {
        "urgency_level": urgency,
        "confidence_score": round(confidence * 100 if confidence <= 1.0 else confidence, 1),
        "recommended_department": dept,
        "action_plan": action_plan,
        "priority_rank": priority_rank,
        "badge_color": badge_color,
        "analyzed_symptoms": text,
        "engine": engine,
    }


def classify_patient_triage(symptoms: str):
    text = symptoms.strip()

    ai_raw = call_gemini(
        f"Classify clinical urgency and best department for these patient symptoms:\n{text}",
        system_instruction=(
            "You are a clinical triage classifier. Classify the patient's symptoms into one urgency_level "
            "('Emergency', 'Urgent', or 'Routine') and recommend the best department from: "
            "'Cardiovascular Care', 'Neurology & Brain Sciences', 'Pediatrics & Adolescent Care', "
            "'Orthopedics & Sports Medicine', 'Nephrology & Urology', 'Pulmonology & Chest Care', "
            "'Gastroenterology & Hepatology', 'Ophthalmology', 'General Surgery', or 'General Medicine'. "
            "Respond strictly as JSON with keys: urgency_level, confidence_score (number 50-99), "
            "recommended_department."
        ),
        response_mime_type="application/json",
    )
    ai_data = parse_json_response(ai_raw)
    if ai_data and ai_data.get("urgency_level") in ("Emergency", "Urgent", "Routine"):
        try:
            conf = float(ai_data.get("confidence_score", 90.0))
        except (TypeError, ValueError):
            conf = 90.0
        conf = max(50.0, min(99.0, conf))
        dept = str(ai_data.get("recommended_department") or "General Medicine")
        return _build_triage_result(ai_data["urgency_level"], conf, dept, text, "gemini-flash-latest")

    urgency_pipe, dept_pipe = get_triage_pipelines()

    if urgency_pipe is not None and dept_pipe is not None:
        urgency = str(urgency_pipe.predict([text])[0])
        probabilities = urgency_pipe.predict_proba([text])[0]
        confidence = float(max(probabilities))
        dept = str(dept_pipe.predict([text])[0])
        engine = "scikit-learn"
    else:
        # Fallback heuristic rules
        lower = text.lower()
        if any(w in lower for w in ["chest pain", "shortness of breath", "unconscious", "stroke", "bleeding heavily", "thunderclap"]):
            urgency = "Emergency"
            confidence = 0.94
            dept = "Cardiovascular Care" if "chest" in lower or "breath" in lower else "Neurology & Brain Sciences"
        elif any(w in lower for w in ["fever", "fracture", "migraine", "laceration", "cough", "earache", "pain"]):
            urgency = "Urgent"
            confidence = 0.85
            dept = "Pediatrics & Adolescent Care" if "child" in lower or "infant" in lower else "General Medicine"
        else:
            urgency = "Routine"
            confidence = 0.88
            dept = "General Medicine"
        engine = "local-heuristic"

    return _build_triage_result(urgency, confidence, dept, text, engine)
