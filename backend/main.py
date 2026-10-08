from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

from backend.services.noshow_service import predict_noshow_risk
from backend.services.triage_service import classify_patient_triage
from backend.services.risk_service import assess_disease_risk
from backend.services.imaging_service import analyze_medical_scan
from backend.services.assistant_service import clinical_assistant_response
from backend.services.sms_service import send_phone_otp, verify_phone_otp, get_sms_service_status
from backend.services.user_db import register_user, authenticate_user, get_user_by_id, list_all_users

app = FastAPI(
    title="PulseCare Clinical Machine Learning API",
    description="High-value machine learning microservices for Health Clinic Management System (HCMS)",
    version="1.0.0"
)

# Enable CORS for React Frontend (Vite running on port 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Request Models ---
class NoShowRequest(BaseModel):
    age: int = Field(default=38, description="Patient age in years")
    lead_days: int = Field(default=5, description="Days between booking and appointment")
    previous_noshows: int = Field(default=0, description="Past missed appointments count")
    hour: int = Field(default=10, description="Hour of the appointment (8-17)")
    day_of_week: int = Field(default=1, description="Day of week (0=Mon, 4=Fri)")
    fee: float = Field(default=120.0, description="Consultation fee")

class TriageRequest(BaseModel):
    symptoms: str = Field(..., description="Patient chief complaint and symptoms text")

class DiseaseRiskRequest(BaseModel):
    age: int = Field(default=45, description="Patient age")
    bp: str = Field(default="128/82", description="Blood pressure string (e.g. 130/85)")
    heart_rate: str = Field(default="74", description="Heart rate in bpm")
    spo2: str = Field(default="98%", description="SpO2 percentage")

class AssistantChatRequest(BaseModel):
    message: str = Field(..., description="User message to the clinical assistant")

class SendOtpRequest(BaseModel):
    phone: str = Field(..., description="Mobile phone number")
    dial_code: Optional[str] = Field(default="+91", description="Country dial code (e.g. +91)")

class VerifyOtpRequest(BaseModel):
    phone: str = Field(..., description="Mobile phone number")
    otp_code: str = Field(..., description="6-digit verification code")
    dial_code: Optional[str] = Field(default="+91", description="Country dial code (e.g. +91)")

class RegisterUserRequest(BaseModel):
    full_name: str = Field(..., description="User's full legal name")
    email: Optional[str] = Field(default=None, description="Email address")
    phone: Optional[str] = Field(default=None, description="Mobile phone number")
    dial_code: Optional[str] = Field(default="+91", description="Country dial code")
    password: Optional[str] = Field(default="PulseCare@2026", description="Account password")
    role: str = Field(..., description="'doctor' or 'patient'")
    doctor_profile: Optional[Dict[str, Any]] = Field(default=None, description="Doctor-specific attributes")
    patient_profile: Optional[Dict[str, Any]] = Field(default=None, description="Patient-specific health attributes")

class LoginRequest(BaseModel):
    identifier: str = Field(..., description="Email address or phone number")
    password: Optional[str] = Field(default=None, description="Account password")
    otp_code: Optional[str] = Field(default=None, description="Optional OTP code for phone login")

# --- Routes ---

@app.get("/")
def root():
    return {
        "system": "PulseCare Machine Learning, Database & SMS Gateway Backend",
        "status": "online",
        "documentation": "/docs",
        "endpoints": [
            "/api/v1/ml/predict-noshow",
            "/api/v1/ml/classify-triage",
            "/api/v1/ml/assess-disease-risk",
            "/api/v1/ml/analyze-image",
            "/api/v1/ml/assistant-chat",
            "/api/v1/ml/scheduling-optimization",
            "/api/v1/sms/status",
            "/api/v1/sms/send-otp",
            "/api/v1/sms/verify-otp",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/auth/user/{user_id}",
            "/api/v1/auth/users"
        ]
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "PulseCare ML Backend",
        "framework": "FastAPI + scikit-learn",
        "connected": True
    }

@app.post("/api/v1/ml/predict-noshow")
def predict_noshow(req: NoShowRequest):
    return predict_noshow_risk(
        age=req.age,
        lead_days=req.lead_days,
        previous_noshows=req.previous_noshows,
        hour=req.hour,
        day_of_week=req.day_of_week,
        fee=req.fee
    )

@app.post("/api/v1/ml/classify-triage")
def classify_triage(req: TriageRequest):
    if not req.symptoms.strip():
        raise HTTPException(status_code=400, detail="Symptoms text cannot be empty")
    return classify_patient_triage(req.symptoms)

@app.post("/api/v1/ml/assess-disease-risk")
def assess_risk(req: DiseaseRiskRequest):
    return assess_disease_risk(
        age=req.age,
        bp_str=req.bp,
        heart_rate_str=req.heart_rate,
        spo2_str=req.spo2
    )

@app.post("/api/v1/ml/analyze-image")
async def analyze_image(file: UploadFile = File(...)):
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    return analyze_medical_scan(contents, filename=file.filename or "scan.jpg")

@app.post("/api/v1/ml/assistant-chat")
def assistant_chat(req: AssistantChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    return clinical_assistant_response(req.message)

@app.get("/api/v1/ml/scheduling-optimization")
def scheduling_optimization():
    return {
        "recommended_staffing": {
            "peak_hours": ["09:30 AM - 11:30 AM", "02:00 PM - 03:30 PM"],
            "lowest_load_hours": ["12:30 PM - 01:30 PM", "04:30 PM - 05:30 PM"],
            "projected_daily_volume": 28,
            "department_breakdown": [
                {"department": "Cardiovascular Care", "projected_patients": 8, "capacity_utilization": "82%"},
                {"department": "Neurology & Brain Sciences", "projected_patients": 6, "capacity_utilization": "75%"},
                {"department": "Pediatrics & Adolescent Care", "projected_patients": 9, "capacity_utilization": "90%"},
                {"department": "Orthopedics & Sports Medicine", "projected_patients": 5, "capacity_utilization": "68%"}
            ]
        }
    }

# --- Fast2SMS & Telecom OTP Verification Routes ---
@app.get("/api/v1/sms/status")
def sms_gateway_status():
    return get_sms_service_status()

@app.post("/api/v1/sms/send-otp")
def dispatch_otp(req: SendOtpRequest):
    if not req.phone.strip():
        raise HTTPException(status_code=400, detail="Phone number cannot be empty")
    return send_phone_otp(phone=req.phone, dial_code=req.dial_code or "+91")

@app.post("/api/v1/sms/verify-otp")
def confirm_otp(req: VerifyOtpRequest):
    if not req.phone.strip() or not req.otp_code.strip():
        raise HTTPException(status_code=400, detail="Phone number and OTP code are required")
    result = verify_phone_otp(phone=req.phone, otp_code=req.otp_code, dial_code=req.dial_code or "+91")
    if not result.get("valid"):
        raise HTTPException(status_code=400, detail=result.get("message", "Invalid or expired OTP code"))
    return result

# --- User Onboarding, Database Persistence & Authentication Routes ---
@app.post("/api/v1/auth/register")
def register_account(req: RegisterUserRequest):
    try:
        user = register_user(req.dict())
        return {
            "success": True,
            "message": f"Successfully registered as {req.role.capitalize()}",
            "user": user
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")

@app.post("/api/v1/auth/login")
def login_account(req: LoginRequest):
    ident = req.identifier.strip()
    if not ident:
        raise HTTPException(status_code=400, detail="Email or phone number is required")

    # If logging in via Phone OTP
    if req.otp_code:
        otp_res = verify_phone_otp(phone=ident, otp_code=req.otp_code)
        if not otp_res.get("valid"):
            raise HTTPException(status_code=400, detail="Invalid verification code")
        user = authenticate_user(identifier=ident, is_otp_verified=True)
        if not user:
            raise HTTPException(
                status_code=404, 
                detail="No registered account found with this phone number. Please complete registration first."
            )
        return {
            "success": True,
            "message": f"Welcome back, {user['full_name']}",
            "user": user
        }

    # Logging in via Password
    if not req.password:
        raise HTTPException(status_code=400, detail="Password is required")

    user = authenticate_user(identifier=ident, password=req.password)
    if not user:
        raise HTTPException(
            status_code=401, 
            detail="Invalid credentials. Please check your email/phone and password."
        )

    return {
        "success": True,
        "message": f"Welcome back, {user['full_name']}",
        "user": user
    }

@app.get("/api/v1/auth/user/{user_id}")
def fetch_user_profile(user_id: str):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.get("/api/v1/auth/users")
def get_all_users():
    return {"users": list_all_users()}


