import hmac
import json
import os
import re
import secrets
import time
import urllib.error
import urllib.request
from typing import Any, Dict

try:
    from dotenv import load_dotenv

    load_dotenv()
    backend_env = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
    if os.path.exists(backend_env):
        load_dotenv(backend_env)
except ImportError:
    pass

_OTP_CACHE: Dict[str, Dict[str, Any]] = {}
OTP_TTL_SECONDS = 300
MAX_OTP_ATTEMPTS = 5


def get_fast2sms_api_key() -> str:
    try:
        from dotenv import load_dotenv

        backend_env = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
        if os.path.exists(backend_env):
            load_dotenv(backend_env, override=True)
        else:
            load_dotenv(override=True)
    except Exception:
        pass
    key = os.getenv("FAST2SMS_API_KEY", "").strip().strip("'\"")
    if key and key != "YOUR_FAST2SMS_API_KEY" and len(key) > 8:
        return key
    return ""


def get_sms_service_status() -> Dict[str, Any]:
    api_key = get_fast2sms_api_key()
    return {
        "provider": "Fast2SMS (India OTP Route)",
        "configured": bool(api_key),
        "target_region": "India (+91)",
        "status": "ready" if api_key else "simulator_fallback",
        "instructions": (
            "Fast2SMS is active and will dispatch real cellular SMS to Indian numbers."
            if api_key
            else "FAST2SMS_API_KEY is not configured in backend/.env. Instant on-screen simulator will be used."
        ),
    }


def _dispatch_fast2sms(api_key: str, phone_10_digits: str, otp: str) -> Dict[str, Any]:
    payload = json.dumps(
        {
            "route": "otp",
            "variables_values": otp,
            "numbers": phone_10_digits,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        "https://www.fast2sms.com/dev/bulkV2",
        data=payload,
        headers={
            "authorization": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))


def send_phone_otp(phone: str, dial_code: str = "+91") -> Dict[str, Any]:
    clean_digits = re.sub(r"\D", "", phone)
    if not clean_digits or len(clean_digits) < 5:
        return {"success": False, "message": "Invalid phone number format."}

    normalized_key = f"{dial_code}{clean_digits}"
    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = time.time() + OTP_TTL_SECONDS

    _OTP_CACHE[normalized_key] = {
        "otp": otp,
        "expires_at": expires_at,
        "attempts": 0,
        "created_at": time.time(),
    }

    api_key = get_fast2sms_api_key()
    if api_key and dial_code == "+91" and len(clean_digits) >= 10:
        try:
            res = _dispatch_fast2sms(api_key, clean_digits[-10:], otp)
            if res.get("return"):
                return {
                    "success": True,
                    "channel": "carrier_sms",
                    "provider": "Fast2SMS",
                    "phone": f"{dial_code} {clean_digits}",
                    "message": f"Verification SMS dispatched to {dial_code} {clean_digits}.",
                    "expires_in_seconds": OTP_TTL_SECONDS,
                }
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
            return {
                "success": True,
                "channel": "carrier_sms_failed",
                "provider": "PulseCare Telecom Gateway (Fallback)",
                "phone": f"{dial_code} {clean_digits}",
                "otp": otp,
                "error": str(exc),
                "message": f"Fast2SMS dispatch failed; simulator OTP generated for {dial_code} {clean_digits}.",
                "expires_in_seconds": OTP_TTL_SECONDS,
            }

    return {
        "success": True,
        "channel": "simulator",
        "provider": "PulseCare Telecom Gateway",
        "phone": f"{dial_code} {clean_digits}",
        "otp": otp,
        "message": f"Verification code dispatched for {dial_code} {clean_digits}.",
        "expires_in_seconds": OTP_TTL_SECONDS,
    }


def verify_phone_otp(phone: str, otp_code: str, dial_code: str = "+91") -> Dict[str, Any]:
    clean_digits = re.sub(r"\D", "", phone)
    normalized_key = f"{dial_code}{clean_digits}"
    code = otp_code.strip()

    if not code or len(code) != 6 or not code.isdigit():
        return {"valid": False, "message": "Verification code must be a 6-digit number."}

    matched_key = None
    cached = _OTP_CACHE.get(normalized_key)
    if cached:
        matched_key = normalized_key
    elif len(clean_digits) >= 10:
        for key, val in _OTP_CACHE.items():
            if key.endswith(clean_digits[-10:]):
                matched_key = key
                cached = val
                break

    if not cached or not matched_key:
        return {
            "valid": False,
            "message": "No active verification code found for this phone number. Please request a new code.",
        }

    if time.time() > cached.get("expires_at", 0):
        _OTP_CACHE.pop(matched_key, None)
        return {
            "valid": False,
            "message": "Verification code has expired. Please request a new code.",
        }

    attempts = cached.get("attempts", 0)
    if attempts >= MAX_OTP_ATTEMPTS:
        _OTP_CACHE.pop(matched_key, None)
        return {
            "valid": False,
            "message": "Too many failed verification attempts. Please request a new code.",
        }

    if hmac.compare_digest(cached.get("otp", ""), code):
        _OTP_CACHE.pop(matched_key, None)
        return {
            "valid": True,
            "message": "Phone number successfully verified!",
            "phone": matched_key,
        }

    cached["attempts"] = attempts + 1
    return {
        "valid": False,
        "message": "Incorrect verification code. Please check the code and try again.",
    }
