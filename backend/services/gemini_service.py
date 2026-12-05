import base64
import json
import os
import urllib.error
import urllib.request
from typing import Optional

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

DEFAULT_GEMINI_MODEL = "gemini-flash-latest"
FALLBACK_GEMINI_MODELS = ("gemini-flash-latest", "gemini-3.5-flash-lite")
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ROOT_ENV_PATH = os.path.join(ROOT_DIR, ".env")
BACKEND_ENV_PATH = os.path.join(ROOT_DIR, "backend", ".env")


def _read_env_key_fallback(env_path: str, key_name: str) -> str:
    if not os.path.exists(env_path):
        return ""
    try:
        with open(env_path, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() == key_name:
                    return v.strip().strip("'\"")
    except OSError:
        return ""
    return ""


def get_gemini_api_key() -> str:
    if load_dotenv is not None:
        for path in (ROOT_ENV_PATH, BACKEND_ENV_PATH):
            if os.path.exists(path):
                load_dotenv(path, override=False)

    key = os.getenv("GEMINI_API_KEY", "").strip().strip("'\"")
    if not key:
        for path in (ROOT_ENV_PATH, BACKEND_ENV_PATH):
            key = _read_env_key_fallback(path, "GEMINI_API_KEY")
            if key:
                break

    if key and key != "your_key_here" and len(key) > 15:
        return key
    return ""


def is_gemini_configured() -> bool:
    return bool(get_gemini_api_key())


def call_gemini(
    prompt: str,
    *,
    system_instruction: str = "",
    image_bytes: Optional[bytes] = None,
    mime_type: str = "image/jpeg",
    response_mime_type: Optional[str] = None,
    model: str = DEFAULT_GEMINI_MODEL,
    timeout: int = 20,
) -> Optional[str]:
    api_key = get_gemini_api_key()
    if not api_key:
        return None

    parts = []
    if image_bytes:
        parts.append(
            {
                "inlineData": {
                    "mimeType": mime_type,
                    "data": base64.b64encode(image_bytes).decode("ascii"),
                }
            }
        )
    parts.append({"text": prompt})

    payload: dict = {
        "contents": [{"role": "user", "parts": parts}],
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
    if response_mime_type:
        payload["generationConfig"] = {"responseMimeType": response_mime_type}

    candidate_models = [model] + [m for m in FALLBACK_GEMINI_MODELS if m != model]
    for active_model in candidate_models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{active_model}:generateContent"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            resp_parts = candidates[0].get("content", {}).get("parts") or []
            text_chunks = [p.get("text", "") for p in resp_parts if p.get("text")]
            return "".join(text_chunks).strip() or None
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                continue
            return None
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
            return None

    return None


def parse_json_response(raw_text: Optional[str]) -> Optional[dict]:
    if not raw_text:
        return None
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.startswith("json"):
            cleaned = cleaned[4:].strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except ValueError:
        return None
