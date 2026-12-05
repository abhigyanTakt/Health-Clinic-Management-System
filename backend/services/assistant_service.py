import re

from backend.services.gemini_service import call_gemini, parse_json_response

CLINICAL_KNOWLEDGE_BASE = [
    {
        "keywords": ["chest pain", "heart", "palpitation", "angina", "pulse"],
        "reply": "Chest pain or irregular heart palpitations require careful evaluation. If accompanied by shortness of breath, left-arm radiation, or dizziness, please seek immediate emergency care. For ongoing cardiovascular management, we recommend scheduling an encounter with our cardiologist, Dr. Sarah Lin.",
        "suggested_dept": "Cardiovascular Care",
        "urgency": "High"
    },
    {
        "keywords": ["headache", "migraine", "dizziness", "aura", "seizure", "numbness"],
        "reply": "Headaches accompanied by light sensitivity (photophobia) or visual aura frequently point toward migraine or neuropathic headache syndromes. Dr. Marcus Vance in Neurology & Brain Sciences specializes in advanced migraine management and neurological diagnostics.",
        "suggested_dept": "Neurology & Brain Sciences",
        "urgency": "Moderate"
    },
    {
        "keywords": ["child", "infant", "toddler", "baby", "pediatric", "vaccine", "immunization"],
        "reply": "For infant checkups, school immunizations, or childhood fever management, our Pediatrics specialist Dr. Elena Rostova provides comprehensive pediatric care and immunization tracking.",
        "suggested_dept": "Pediatrics & Adolescent Care",
        "urgency": "Routine"
    },
    {
        "keywords": ["knee", "joint", "fracture", "sprain", "bone", "back pain", "arthritis"],
        "reply": "Joint swelling, acute sprains, or bone mobility issues should be evaluated to prevent long-term cartilage degradation. Dr. David Chen specializes in sports injury rehabilitation, joint injections, and orthopedic mobility therapy.",
        "suggested_dept": "Orthopedics & Sports Medicine",
        "urgency": "Moderate"
    },
    {
        "keywords": ["hours", "timings", "open", "schedule", "when are you open"],
        "reply": "PulseCare Clinic is open Monday through Saturday from 08:30 AM to 05:30 PM. Emergency triage is monitored 24/7. You can book an appointment directly through our Appointments Roster tab.",
        "suggested_dept": "General Medicine",
        "urgency": "Routine"
    },
    {
        "keywords": ["insurance", "cost", "fee", "bill", "price", "pay"],
        "reply": "We accept all major insurance plans, UPI, cards, and cashless mediclaim. Standard specialist consultation fees range from ₹950 to ₹1,400. You can view, reconcile, and download itemized billing statements under the Billing tab.",
        "suggested_dept": "Billing",
        "urgency": "Routine"
    }
]

def clinical_assistant_response(message: str):
    system_instruction = (
        "You are the PulseCare Clinical AI Assistant for an Indian multi-specialty clinic. "
        "Available clinic specialists include: Dr. Sarah Lin (Cardiovascular Care, ₹1,200), "
        "Dr. Marcus Vance (Neurology & Brain Sciences, ₹1,400), "
        "Dr. Elena Rostova (Pediatrics & Adolescent Care, ₹950), and "
        "Dr. David Chen (Orthopedics & Sports Medicine, ₹1,300). "
        "Clinic hours are Mon-Sat 08:30 AM - 05:30 PM with 24/7 emergency triage. "
        "Always advise immediate emergency care for red-flag symptoms (chest pain, breathing trouble, stroke signs). "
        "Keep answers concise, empathetic, and medically responsible (do not claim to diagnose definitively). "
        "Respond strictly as JSON with keys: response (string), suggested_department (string), "
        "triage_urgency (one of: High, Moderate, Routine), action_suggestion (string)."
    )

    ai_raw = call_gemini(
        f"Patient/user inquiry: {message.strip()}",
        system_instruction=system_instruction,
        response_mime_type="application/json",
    )
    ai_data = parse_json_response(ai_raw)
    if ai_data and ai_data.get("response"):
        urgency = str(ai_data.get("triage_urgency", "Routine")).strip().title()
        if urgency not in ("High", "Moderate", "Routine"):
            urgency = "Routine"
        return {
            "response": str(ai_data["response"]),
            "suggested_department": str(ai_data.get("suggested_department") or "General Medicine"),
            "triage_urgency": urgency,
            "action_suggestion": str(
                ai_data.get("action_suggestion")
                or "You can schedule a visit via the Appointments tab or locate a specialty hospital in the Hospital Map."
            ),
            "engine": "gemini-flash-latest",
        }

    msg_lower = message.lower()

    for entry in CLINICAL_KNOWLEDGE_BASE:
        for kw in entry["keywords"]:
            if re.search(r"\b" + re.escape(kw) + r"\b", msg_lower):
                return {
                    "response": entry["reply"],
                    "suggested_department": entry["suggested_dept"],
                    "triage_urgency": entry["urgency"],
                    "action_suggestion": "You can schedule this visit right now via the Appointments tab."
                }

    # Default friendly medical assistant fallback
    return {
        "response": "Thank you for reaching out to PulseCare Clinical Intelligence. Could you describe any symptoms you are experiencing, such as when they began, their severity, or any medications you are currently taking? I will direct you to the optimal specialist.",
        "suggested_department": "General Medicine",
        "triage_urgency": "Routine",
        "action_suggestion": "Feel free to type your symptoms or question above."
    }
