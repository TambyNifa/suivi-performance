import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import HTTPException, status
from jwt import InvalidTokenError

JWT_ALGORITHM = "HS256"
COOKIE_NAME = "access_token"
PASSWORD_HASHER = PasswordHasher()
DUMMY_PASSWORD_HASH = PASSWORD_HASHER.hash(secrets.token_urlsafe(32))


def verify_and_upgrade_password(password: str, stored_password: str) -> tuple[bool, str | None]:
    if stored_password.startswith("$argon2"):
        try:
            PASSWORD_HASHER.verify(stored_password, password)
            return True, None
        except VerifyMismatchError:
            return False, None
        except (VerificationError, InvalidHashError):
            pass

    password_matches = hmac.compare_digest(
        password.encode("utf-8"),
        stored_password.encode("utf-8"),
    )
    if password_matches:
        return True, PASSWORD_HASHER.hash(password)
    verify_dummy_password(password)
    return False, None


def verify_dummy_password(password: str) -> None:
    try:
        PASSWORD_HASHER.verify(DUMMY_PASSWORD_HASH, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        pass


def create_access_token(user_id: int) -> tuple[str, int]:
    secret_key = os.getenv("JWT_SECRET_KEY", "")
    if len(secret_key.encode("utf-8")) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT_SECRET_KEY doit contenir au moins 32 octets.",
        )

    try:
        expires_in = int(os.getenv("JWT_ACCESS_TOKEN_MINUTES", "30"))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT_ACCESS_TOKEN_MINUTES doit être un nombre entier positif.",
        ) from exc

    if not 1 <= expires_in <= 1440:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT_ACCESS_TOKEN_MINUTES doit être compris entre 1 et 1440.",
        )

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=expires_in)
    token = jwt.encode(
        {"sub": str(user_id), "iat": now, "exp": expires_at},
        secret_key,
        algorithm=JWT_ALGORITHM,
    )
    return token, expires_in * 60


def decode_access_token(token: str) -> int:
    secret_key = os.getenv("JWT_SECRET_KEY", "")
    if len(secret_key.encode("utf-8")) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="La configuration JWT du serveur est invalide.",
        )

    try:
        payload = jwt.decode(
            token,
            secret_key,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        return int(payload["sub"])
    except (InvalidTokenError, TypeError, ValueError, KeyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalide ou expirée.",
        ) from exc
