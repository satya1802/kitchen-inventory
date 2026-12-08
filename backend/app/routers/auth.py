"""Sign-up: an email and a password in, a new account and a session token out.

Validates the request beyond shape (duplicate email), hashes the password, and creates
the account and its first session (AC-001, AC-002, AC-003, AC-004).
"""

import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.database import get_db
from app.errors import EMAIL_ALREADY_IN_USE, INVALID_CREDENTIALS
from app.models import Account, AccountSession
from app.schemas import (
    AccountRead,
    ErrorResponse,
    SigninRequest,
    SigninResponse,
    SignupRequest,
    SignupResponse,
)

router = APIRouter(prefix="/auth", tags=["Auth"])

# How long a session issued at sign-up stays valid before it must be renewed.
SESSION_LIFETIME = timedelta(days=30)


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
