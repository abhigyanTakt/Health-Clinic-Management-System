import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Dict

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.services.user_db import get_user_by_id

try:
    from dotenv import load_dotenv

    load_dotenv()
    _backend_env = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
    if os.path.exists(_backend_env):
        load_dotenv(_backend_env)
except ImportError:
    pass

JWT_ALGORITHM = "HS256"
JWT_ISSUER = "pulsecare-api"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
_SECRET_FILE = os.path.join(_DATA_DIR, ".jwt_secret")


def _load_or_create_jwt_secret() -> str:
    """Load JWT signing secret from env or persist a generated local dev secret."""
    env_secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if len(env_secret) >= 32:
        return env_secret

    os.makedirs(_DATA_DIR, exist_ok=True)
    if os.path.exists(_SECRET_FILE):
        with open(_SECRET_FILE, "r", encoding="utf-8") as f:
            file_secret = f.read().strip()
            if len(file_secret) >= 32:
                return file_secret

    generated = secrets.token_urlsafe(48)
    with open(_SECRET_FILE, "w", encoding="utf-8") as f:
        f.write(generated)
    return generated


JWT_SECRET_KEY = _load_or_create_jwt_secret()
bearer_scheme = HTTPBearer(auto_error=False)


def create_access_token(user: Dict[str, Any]) -> Dict[str, Any]:
    """Create a signed HS256 JWT access token for an authenticated user."""
    now = datetime.now(timezone.utc)
    expires_delta = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    exp = now + expires_delta

    payload = {
        "sub": user["id"],
        "role": user["role"],
        "email": user.get("email"),
        "name": user.get("full_name") or user.get("fullName"),
        "iss": JWT_ISSUER,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "jti": uuid.uuid4().hex,
    }
    token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": int(expires_delta.total_seconds()),
    }


def decode_access_token(token: str) -> Dict[str, Any]:
    """Verify and decode a JWT access token."""
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
            issuer=JWT_ISSUER,
            options={"require": ["sub", "role", "exp", "iat", "iss"]},
        )
        return payload
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """FastAPI dependency enforcing a valid Bearer JWT and active SQLite user."""
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Missing Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    user = get_user_by_id(payload["sub"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account associated with token no longer exists.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_roles(*allowed_roles: str) -> Callable[[Dict[str, Any]], Dict[str, Any]]:
    """FastAPI dependency enforcing role-based access control (RBAC)."""

    def _role_guard(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if current_user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user

    return _role_guard
