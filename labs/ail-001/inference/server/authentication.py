"""
Authentication and security dependencies for AlphaForge AIL-001 Inference Service.
"""

import os
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security_scheme = HTTPBearer(auto_error=False)

def get_configured_token() -> str:
    """Retrieve the required bearer token from the environment."""
    return os.getenv("AF_INFERENCE_TOKEN", "REDACTED_SECRET")

def verify_bearer_token(
    credentials: HTTPAuthorizationCredentials = Security(security_scheme)
) -> str:
    """
    Enforces application-level Bearer token authentication.
    Returns the token if valid, raises HTTP 401 otherwise.
    """
    expected_token = get_configured_token()
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header or Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if credentials.credentials != expected_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or unauthorized bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return credentials.credentials
