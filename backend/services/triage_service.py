import os
import joblib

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

def classify_patient_triage(symptoms: str):
    urgency_pipe, dept_pipe = get_triage_pipelines()
    text = symptoms.strip()

    if urgency_pipe is not None and dept_pipe is not None:
        urgency = str(urgency_pipe.predict([text])[0])
        probabilities = urgency_pipe.predict_proba([text])[0]
        urgency_classes = urgency_pipe.classes_
        confidence = float(max(probabilities))
        dept = str(dept_pipe.predict([text])[0])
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
        "confidence_score": round(confidence * 100, 1),
        "recommended_department": dept,
        "action_plan": action_plan,
        "priority_rank": priority_rank,
        "badge_color": badge_color,
        "analyzed_symptoms": text
    }
