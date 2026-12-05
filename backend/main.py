import os
from typing import Any, Dict, Optional

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.services.assistant_service import clinical_assistant_response
from backend.services.auth_security import create_access_token, get_current_user, require_roles
from backend.services.gemini_service import is_gemini_configured
from backend.services.imaging_service import analyze_medical_document, analyze_medical_scan
from backend.services.noshow_service import predict_noshow_risk
from backend.services.risk_service import assess_disease_risk
from backend.services.sms_service import get_sms_service_status, send_phone_otp, verify_phone_otp
from backend.services.triage_service import classify_patient_triage
from backend.services.user_db import (
    authenticate_user,
    get_hospital_operations_state,
    get_user_by_id,
    list_all_users,
    list_registered_hospitals,
    register_user,
    save_hospital_operations_state,
)

app = FastAPI(
    title="PulseCare Clinical Machine Learning API",
    description="JWT-authenticated machine learning and clinical services for Health Clinic Management System (HCMS)",
    version="1.1.0",
)

_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173")
ALLOWED_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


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
    password: str = Field(..., min_length=6, description="Account password (minimum 6 characters)")
    role: str = Field(..., description="'doctor', 'patient', or 'hospital'")
    doctor_profile: Optional[Dict[str, Any]] = Field(default=None, description="Doctor-specific attributes")
    patient_profile: Optional[Dict[str, Any]] = Field(default=None, description="Patient-specific health attributes")
    hospital_profile: Optional[Dict[str, Any]] = Field(default=None, description="India-only hospital registration and trusted authorization attributes")


class HospitalOperationsPayload(BaseModel):
    operations: Dict[str, Any] = Field(..., description="Hospital operational modules state")


class LoginRequest(BaseModel):
    identifier: str = Field(..., description="Email address or phone number")
    password: Optional[str] = Field(default=None, description="Account password")
    otp_code: Optional[str] = Field(default=None, description="Optional OTP code for phone login")
    dial_code: Optional[str] = Field(default="+91", description="Country dial code for phone OTP login")


# --- Public Health & Discovery Routes ---
@app.get("/")
def root():
    return {
        "system": "PulseCare Machine Learning, Database & SMS Gateway Backend",
        "status": "online",
        "auth": "JWT Bearer (HS256)",
        "documentation": "/docs",
        "endpoints": [
            "/api/health",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/auth/me",
            "/api/v1/auth/user/{user_id}",
            "/api/v1/auth/users",
            "/api/v1/sms/status",
            "/api/v1/sms/send-otp",
            "/api/v1/sms/verify-otp",
            "/api/v1/ml/predict-noshow",
            "/api/v1/ml/classify-triage",
            "/api/v1/ml/assess-disease-risk",
            "/api/v1/ml/analyze-image",
            "/api/v1/ml/analyze-report",
            "/api/v1/ml/assistant-chat",
            "/api/v1/ml/scheduling-optimization",
        ],
    }


@app.get("/api/health")
def health_check():
    gemini_ready = is_gemini_configured()
    return {
        "status": "healthy",
        "service": "PulseCare ML Backend",
        "framework": "FastAPI + Gemini AI + scikit-learn" if gemini_ready else "FastAPI + scikit-learn",
        "gemini_ai_configured": gemini_ready,
        "auth": "JWT Bearer (HS256)",
        "connected": True,
    }


# --- Protected Clinical ML Routes (JWT Required) ---
@app.post("/api/v1/ml/predict-noshow")
def predict_noshow(req: NoShowRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    return predict_noshow_risk(
        age=req.age,
        lead_days=req.lead_days,
        previous_noshows=req.previous_noshows,
        hour=req.hour,
        day_of_week=req.day_of_week,
        fee=req.fee,
    )


@app.post("/api/v1/ml/classify-triage")
def classify_triage(req: TriageRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    if not req.symptoms.strip():
        raise HTTPException(status_code=400, detail="Symptoms text cannot be empty")
    return classify_patient_triage(req.symptoms)


@app.post("/api/v1/ml/assess-disease-risk")
def assess_risk(req: DiseaseRiskRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    return assess_disease_risk(
        age=req.age,
        bp_str=req.bp,
        heart_rate_str=req.heart_rate,
        spo2_str=req.spo2,
    )


@app.post("/api/v1/ml/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Uploaded scan exceeds 10 MB limit")
    return analyze_medical_scan(contents, filename=file.filename or "scan.jpg")


@app.post("/api/v1/ml/analyze-report")
async def analyze_report(
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Uploaded report exceeds 10 MB limit")
    return analyze_medical_document(
        contents,
        filename=file.filename or "report.pdf",
        content_type=file.content_type or "",
    )


@app.post("/api/v1/ml/assistant-chat")
def assistant_chat(req: AssistantChatRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    return clinical_assistant_response(req.message)


@app.get("/api/v1/ml/scheduling-optimization")
def scheduling_optimization(current_user: Dict[str, Any] = Depends(get_current_user)):
    return {
        "recommended_staffing": {
            "peak_hours": ["09:30 AM - 11:30 AM", "02:00 PM - 03:30 PM"],
            "lowest_load_hours": ["12:30 PM - 01:30 PM", "04:30 PM - 05:30 PM"],
            "projected_daily_volume": 28,
            "department_breakdown": [
                {"department": "Cardiovascular Care", "projected_patients": 8, "capacity_utilization": "82%"},
                {"department": "Neurology & Brain Sciences", "projected_patients": 6, "capacity_utilization": "75%"},
                {"department": "Pediatrics & Adolescent Care", "projected_patients": 9, "capacity_utilization": "90%"},
                {"department": "Orthopedics & Sports Medicine", "projected_patients": 5, "capacity_utilization": "68%"},
            ],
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


# --- User Onboarding, JWT Issuance & RBAC Profile Routes ---
@app.post("/api/v1/auth/register")
def register_account(req: RegisterUserRequest):
    try:
        user = register_user(req.model_dump())
        token_bundle = create_access_token(user)
        return {
            "success": True,
            "message": f"Successfully registered as {req.role.capitalize()}",
            "user": user,
            **token_bundle,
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

    if req.otp_code:
        otp_res = verify_phone_otp(
            phone=ident,
            otp_code=req.otp_code,
            dial_code=req.dial_code or "+91",
        )
        if not otp_res.get("valid"):
            raise HTTPException(status_code=400, detail=otp_res.get("message", "Invalid verification code"))
        user = authenticate_user(identifier=ident, is_otp_verified=True)
        if not user:
            raise HTTPException(
                status_code=404,
                detail="No registered account found with this phone number. Please complete registration first.",
            )
        token_bundle = create_access_token(user)
        return {
            "success": True,
            "message": f"Welcome back, {user['full_name']}",
            "user": user,
            **token_bundle,
        }

    if not req.password:
        raise HTTPException(status_code=400, detail="Password is required")

    user = authenticate_user(identifier=ident, password=req.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please check your email/phone and password.",
        )

    token_bundle = create_access_token(user)
    return {
        "success": True,
        "message": f"Welcome back, {user['full_name']}",
        "user": user,
        **token_bundle,
    }


@app.get("/api/v1/auth/me")
def get_authenticated_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return {"user": current_user}


@app.get("/api/v1/auth/user/{user_id}")
def fetch_user_profile(user_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    if current_user["id"] != user_id and current_user.get("role") not in ("doctor", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You may only view your own profile.",
        )
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@app.get("/api/v1/auth/users")
def get_all_users(current_user: Dict[str, Any] = Depends(require_roles("doctor", "admin", "hospital"))):
    return {"users": list_all_users()}


# --- Verified Indian Hospitals Registry & Protected Hospital Operations Routes ---
@app.get("/api/v1/hospitals/registered")
def get_registered_hospitals():
    return {"hospitals": list_registered_hospitals()}


@app.get("/api/v1/hospital/operations")
def fetch_hospital_operations(current_user: Dict[str, Any] = Depends(require_roles("hospital", "admin"))):
    state = get_hospital_operations_state(current_user["id"])
    return {
        "hospital_id": current_user["id"],
        "hospital_profile": current_user.get("hospitalProfile"),
        "operations": state["operations"] if state else None,
        "updated_at": state["updatedAt"] if state else None,
    }


@app.put("/api/v1/hospital/operations")
def update_hospital_operations(
    payload: HospitalOperationsPayload,
    current_user: Dict[str, Any] = Depends(require_roles("hospital", "admin")),
):
    result = save_hospital_operations_state(current_user["id"], payload.operations)
    return {
        "success": True,
        "hospital_id": current_user["id"],
        **result,
    }
