"""Sign-up: an email and a password in, a new account and a session token out.

Validates the request beyond shape (duplicate email), hashes the password, and creates
the account and its first session (AC-001, AC-002, AC-003, AC-004).
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.database import get_db
from app.errors import EMAIL_ALREADY_IN_USE, INVALID_CREDENTIALS, NOT_SIGNED_IN
from app.models import Account, AccountSession
from app.schemas import (
    AccountRead,
    ErrorResponse,
    SigninRequest,
    SigninResponse,
    SignoutResponse,
    SignupRequest,
    SignupResponse,
)

router = APIRouter(prefix="/auth", tags=["Auth"])

_bearer = HTTPBearer(auto_error=False)

# How long a session issued at sign-up stays valid before it must be renewed.
SESSION_LIFETIME = timedelta(days=30)

# AC-012, NFR-002: a session with no activity for longer than this is treated as
# expired/signed-out, even though it has not reached SESSION_LIFETIME yet.
SESSION_INACTIVITY_TIMEOUT = timedelta(minutes=int(os.getenv("SESSION_INACTIVITY_MINUTES", "30")))


def find_account(session: Session, email: str) -> Account | None:
    return session.scalars(select(Account).where(Account.email == email)).first()


def create_account(session: Session, *, email: str, password: str) -> Account:
    """Create and flush a new account. Caller has already ruled out a duplicate email."""
    account = Account(id=str(uuid4()), email=email, password_hash=hash_password(password))
    session.add(account)
    session.flush()
    return account


def create_session(session: Session, account: Account) -> AccountSession:
    """Issue a fresh opaque session token for `account`."""
    now = datetime.now(UTC)
    record = AccountSession(
        token=secrets.token_urlsafe(32),
        account_id=account.id,
        created_at=now,
        last_active_at=now,
        expires_at=now + SESSION_LIFETIME,
    )
    session.add(record)
    session.flush()
    return record


def revoke_session(session: Session, token: str) -> bool:
    """Delete the session row for `token`, if one exists.

    AC-011, AC-013: once revoked the token no longer resolves to an account, so
    `app.routers.items.current_account` (and any other route gated on it) refuses it.
    Returns whether a session was found and revoked.
    """
    record = session.get(AccountSession, token)
    if record is None:
        return False
    session.delete(record)
    session.flush()
    return True


@router.post(
    "/signup",
    responses={
        EMAIL_ALREADY_IN_USE.status_code: {
            "model": ErrorResponse,
            "description": EMAIL_ALREADY_IN_USE.message,
        },
    },
)
def signup(body: SignupRequest, session: Annotated[Session, Depends(get_db)]) -> SignupResponse:
    # Normalised the way the data model's `citext` email column compares: case-insensitive.
    email = body.email.strip().lower()
    if find_account(session, email) is not None:
        raise HTTPException(EMAIL_ALREADY_IN_USE.status_code, EMAIL_ALREADY_IN_USE.message)

    account = create_account(session, email=email, password=body.password)
    token = create_session(session, account)
    session.commit()

    return SignupResponse(
        token=token.token,
        account=AccountRead(id=account.id, email=account.email),
    )


@router.post(
    "/signin",
    responses={
        INVALID_CREDENTIALS.status_code: {
            "model": ErrorResponse,
            "description": INVALID_CREDENTIALS.message,
        },
    },
)
def signin(body: SigninRequest, session: Annotated[Session, Depends(get_db)]) -> SigninResponse:
    """AC-005, AC-006, NFR-004: one generic failure for a wrong email or a wrong password."""
    email = body.email.strip().lower()
    account = find_account(session, email)
    if account is None or not verify_password(body.password, account.password_hash or ""):
        # AC-006: generic on purpose, so the wording itself never names the field that
        # was wrong (errors.py's message does, for the OpenAPI description only).
        raise HTTPException(
            INVALID_CREDENTIALS.status_code, "The credentials you entered are incorrect."
        )

    token = create_session(session, account)
    session.commit()

    return SigninResponse(
        token=token.token,
        account=AccountRead(id=account.id, email=account.email),
    )


@router.post(
    "/signout",
    responses={
        NOT_SIGNED_IN.status_code: {
            "model": ErrorResponse,
            "description": NOT_SIGNED_IN.message,
        },
    },
)
def signout(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> SignoutResponse:
    """Revoke the current session token so it can no longer reach any inventory
    (AC-011, AC-013).
    """
    token = credentials.credentials if credentials is not None else None
    if not token or not revoke_session(session, token):
        raise HTTPException(NOT_SIGNED_IN.status_code, NOT_SIGNED_IN.message)
    session.commit()
    return SignoutResponse(message="You have been signed out.")
