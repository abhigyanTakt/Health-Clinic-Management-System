import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

# Create directory for saved models
MODELS_DIR = os.path.join(os.path.dirname(__file__), "saved_models")
os.makedirs(MODELS_DIR, exist_ok=True)

def train_noshow_model():
    print("Training Appointment No-Show Prediction Model...")
    np.random.seed(42)
    n_samples = 2500

    # Synthetic realistic distribution based on healthcare benchmarks
    age = np.random.randint(18, 85, size=n_samples)
    lead_days = np.random.exponential(scale=7, size=n_samples).astype(int)
    previous_noshows = np.random.choice([0, 1, 2, 3, 4], size=n_samples, p=[0.7, 0.18, 0.07, 0.03, 0.02])
    hour = np.random.choice([9, 10, 11, 14, 15, 16], size=n_samples)
    day_of_week = np.random.choice([0, 1, 2, 3, 4], size=n_samples) # Mon-Fri
    fee = np.random.choice([50, 95, 120, 130, 140], size=n_samples)

    # Probability of no-show increases with lead days and previous no-shows
    z = (
        -2.2
        + 0.08 * lead_days
        + 0.85 * previous_noshows
        - 0.01 * age
        + (0.3 if np.random.rand() > 0.5 else 0.0)
    )
    prob = 1 / (1 + np.exp(-z))
    is_noshow = (np.random.rand(n_samples) < prob).astype(int)

    X = pd.DataFrame({
        "age": age,
        "lead_days": lead_days,
        "previous_noshows": previous_noshows,
        "hour": hour,
        "day_of_week": day_of_week,
        "fee": fee,
    })
    y = is_noshow

    model = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    model.fit(X, y)

    joblib.dump(model, os.path.join(MODELS_DIR, "noshow_model.joblib"))
    print(f"Appointment No-Show model saved (Accuracy: {model.score(X, y):.3f})")

def train_triage_model():
    print("Training Patient Urgency Triage NLP Model...")
    
    # Representative clinical dataset of symptoms
    data = [
        # Emergency
        ("Crushing chest pain radiating to left arm and jaw", "Emergency", "Cardiovascular Care"),
        ("Acute shortness of breath, cyanosis, unable to speak full sentences", "Emergency", "Cardiovascular Care"),
        ("Sudden facial drooping, arm weakness, and slurred speech", "Emergency", "Neurology & Brain Sciences"),
        ("Severe anaphylactic reaction after peanut exposure with throat swelling", "Emergency", "General Medicine"),
        ("Unconscious infant with high fever and respiratory stridor", "Emergency", "Pediatrics & Adolescent Care"),
        ("Compound fracture with heavy active bleeding after motorcycle accident", "Emergency", "Orthopedics & Sports Medicine"),
        ("Severe sudden onset thunderclap headache with stiff neck", "Emergency", "Neurology & Brain Sciences"),
        ("Rapid heart palpitation, dizziness, systolic blood pressure over 190", "Emergency", "Cardiovascular Care"),
        
        # Urgent
        ("Persistent high fever 103F for 3 days with intense shivering", "Urgent", "General Medicine"),
        ("Suspected closed ankle fracture after twisting foot during soccer", "Urgent", "Orthopedics & Sports Medicine"),
        ("Acute migraine with visual aura, photophobia, and nausea", "Urgent", "Neurology & Brain Sciences"),
        ("Child with barking cough, 101F fever, and labored breathing", "Urgent", "Pediatrics & Adolescent Care"),
        ("Deep laceration on forearm requiring stitches, bleeding controlled", "Urgent", "General Medicine"),
        ("Hypertension checkup with BP 155/95 and persistent morning headache", "Urgent", "Cardiovascular Care"),
        ("Severe acute back spasm preventing walking or standing upright", "Urgent", "Orthopedics & Sports Medicine"),
        ("Toddler with earache, crying constantly and pulling at left ear", "Urgent", "Pediatrics & Adolescent Care"),

        # Routine
        ("Annual cardiovascular review and routine blood pressure check", "Routine", "Cardiovascular Care"),
        ("Renewal of daily blood pressure and cholesterol medication", "Routine", "General Medicine"),
        ("Routine pediatric vaccination and developmental milestone checkup", "Routine", "Pediatrics & Adolescent Care"),
        ("Mild seasonal allergic rhinitis with sneezing and itchy watery eyes", "Routine", "General Medicine"),
        ("Follow up for chronic knee osteoarthritis and physical therapy review", "Routine", "Orthopedics & Sports Medicine"),
        ("Discussion of routine blood lab results and dietary guidance", "Routine", "General Medicine"),
        ("Periodic neurological follow up for stable chronic epilepsy", "Routine", "Neurology & Brain Sciences"),
        ("Child school sports clearance physical examination", "Routine", "Pediatrics & Adolescent Care"),
    ]

    # Augment dataset with variations
    expanded_texts = []
    expanded_urgency = []
    expanded_depts = []

    for text, urgency, dept in data:
        expanded_texts.append(text)
        expanded_urgency.append(urgency)
        expanded_depts.append(dept)
        # Add basic paraphrased variants
        expanded_texts.append(f"Patient reports: {text.lower()}")
        expanded_urgency.append(urgency)
        expanded_depts.append(dept)
        expanded_texts.append(f"Symptoms include {text.lower()} since yesterday")
        expanded_urgency.append(urgency)
        expanded_depts.append(dept)

    urgency_pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
        ("clf", LogisticRegression(C=5.0, max_iter=200, random_state=42))
    ])
    urgency_pipeline.fit(expanded_texts, expanded_urgency)

    dept_pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
        ("clf", LogisticRegression(C=5.0, max_iter=200, random_state=42))
    ])
    dept_pipeline.fit(expanded_texts, expanded_depts)

    joblib.dump(urgency_pipeline, os.path.join(MODELS_DIR, "triage_urgency_pipeline.joblib"))
    joblib.dump(dept_pipeline, os.path.join(MODELS_DIR, "triage_dept_pipeline.joblib"))
    print("Patient Urgency & Department Triage pipelines saved.")

def train_disease_risk_model():
    print("Training Cardiovascular & Metabolic Disease Risk Model...")
    np.random.seed(42)
    n_samples = 2000

    age = np.random.randint(25, 80, size=n_samples)
    systolic_bp = np.random.normal(loc=128, scale=18, size=n_samples)
    diastolic_bp = np.random.normal(loc=82, scale=11, size=n_samples)
    heart_rate = np.random.normal(loc=74, scale=12, size=n_samples)
    spo2 = np.random.normal(loc=98.5, scale=1.5, size=n_samples)
    spo2 = np.clip(spo2, 90, 100)

    # Risk function based on clinical indicators
    risk_score = (
        (age - 50) * 0.04
        + (systolic_bp - 120) * 0.05
        + (diastolic_bp - 80) * 0.04
        + (heart_rate - 72) * 0.02
        + (98 - spo2) * 0.3
    )
    prob = 1 / (1 + np.exp(-risk_score))
    high_risk = (np.random.rand(n_samples) < prob).astype(int)

    X = pd.DataFrame({
        "age": age,
        "systolic_bp": systolic_bp,
        "diastolic_bp": diastolic_bp,
        "heart_rate": heart_rate,
        "spo2": spo2,
    })
    y = high_risk

    model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model.fit(X, y)

    joblib.dump(model, os.path.join(MODELS_DIR, "disease_risk_model.joblib"))
    print("Disease Risk model saved.")

if __name__ == "__main__":
    train_noshow_model()
    train_triage_model()
    train_disease_risk_model()
    print("All ML models trained and saved to backend/saved_models/")
