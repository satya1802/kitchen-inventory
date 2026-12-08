"""Password reset: request a reset email, then confirm a new password with its token.

Request always answers with the same generic confirmation whether or not the email is
registered (AC-007, AC-008, NFR-004). Confirm sets a new password from a valid,
unexpired, unused reset token and marks it used (AC-009, AC-010, NFR-003).
"""

import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.database import get_db
from app.errors import INVALID_OR_EXPIRED_RESET_TOKEN
from app.models import Account, PasswordResetToken
from app.routers.auth import find_account
from app.schemas import (
    ErrorResponse,
    PasswordResetConfirmRequest,
    PasswordResetConfirmResponse,
    PasswordResetRequest,
    PasswordResetRequestResponse,
)

router = APIRouter(prefix="/auth/password-reset", tags=["Password Reset"])

# The one message shown for every request, whether or not the email has an account.
_GENERIC_CONFIRMATION = "If that email address is registered, a reset link has been sent."

# NFR-003: how long a reset link stays usable before it must be requested again.
RESET_TOKEN_LIFETIME = timedelta(hours=1)


def create_reset_token(session: Session, account: Account) -> PasswordResetToken:
    """Issue a fresh, unused, unexpired reset token for `account`."""
    now = datetime.now(UTC)
    record = PasswordResetToken(
        token=secrets.token_urlsafe(32),
        account_id=account.id,
        created_at=now,
        expires_at=now + RESET_TOKEN_LIFETIME,
        used_at=None,
    )
    session.add(record)
    session.flush()
    return record


def find_valid_reset_token(session: Session, token: str) -> PasswordResetToken | None:
    """The token, only if it exists, is unused and is not yet expired (AC-010, NFR-003)."""
    record = session.scalars(
        select(PasswordResetToken).where(PasswordResetToken.token == token)
    ).first()
    if record is None or record.used_at is not None:
        return None
    if record.expires_at <= datetime.now(UTC):
        return None
    return record


@router.post("/request")
def request_password_reset(
    body: PasswordResetRequest, session: Annotated[Session, Depends(get_db)]
) -> PasswordResetRequestResponse:
    """AC-007, AC-008, NFR-004: same confirmation whatever the email."""
    email = body.email.strip().lower()
    account = find_account(session, email)
    if account is not None:
        create_reset_token(session, account)
        session.commit()
    return PasswordResetRequestResponse(message=_GENERIC_CONFIRMATION)


@router.post(
    "/confirm",
    responses={
        INVALID_OR_EXPIRED_RESET_TOKEN.status_code: {
            "model": ErrorResponse,
            "description": INVALID_OR_EXPIRED_RESET_TOKEN.message,
        },
    },
)
def confirm_password_reset(
    body: PasswordResetConfirmRequest, session: Annotated[Session, Depends(get_db)]
) -> PasswordResetConfirmResponse:
    """AC-009, AC-010, NFR-003: valid, unexpired, single-use token only."""
    record = find_valid_reset_token(session, body.token)
    if record is None:
        raise HTTPException(
            INVALID_OR_EXPIRED_RESET_TOKEN.status_code, INVALID_OR_EXPIRED_RESET_TOKEN.message
        )

    account = session.get(Account, record.account_id)
    if account is None:
        raise HTTPException(
            INVALID_OR_EXPIRED_RESET_TOKEN.status_code, INVALID_OR_EXPIRED_RESET_TOKEN.message
        )

    account.password_hash = hash_password(body.new_password)
    record.used_at = datetime.now(UTC)
    session.commit()

    return PasswordResetConfirmResponse(message="Your password has been updated.")
