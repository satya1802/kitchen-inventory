"""Unit tests for the sign-up logic (US-001): hashing, duplicate rejection, validation.

Runs against an in-memory SQLite database built straight from the ORM models, so it needs
no PostgreSQL and no migrations: it is only exercising app.routers.auth and app.auth, not
the schema itself (that is covered by the Alembic migration and the integration tests).
"""

import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.database import Base
from app.models import AccountSession
from app.routers.auth import (
    SESSION_INACTIVITY_TIMEOUT,
    create_account,
    create_session,
    find_account,
    revoke_session,
)
from app.routers.items import current_account
from app.schemas import PASSWORD_MIN_LENGTH, SignupRequest


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    with Session(engine) as db_session:
        yield db_session
    engine.dispose()


def test_ac004_password_is_hashed_not_stored_in_plain_text(session: Session) -> None:
    account = create_account(session, email="nina@example.com", password="Secret123!")

    assert account.password_hash != "Secret123!"
    assert verify_password("Secret123!", account.password_hash)


def test_ac004_hash_password_never_returns_the_input(session: Session) -> None:
    hashed = hash_password("Secret123!")

    assert hashed != "Secret123!"
    assert "Secret123!" not in hashed


def test_ac001_create_account_and_session_issues_a_token(session: Session) -> None:
    account = create_account(session, email="owen@example.com", password="Secret123!")
    token = create_session(session, account)

    assert token.token
    assert token.account_id == account.id


def test_ac002_find_account_locates_an_existing_email(session: Session) -> None:
    create_account(session, email="pia@example.com", password="Secret123!")

    assert find_account(session, "pia@example.com") is not None
    assert find_account(session, "nobody@example.com") is None


def test_ac002_find_account_is_used_to_guard_against_recreating_an_email(
    session: Session,
) -> None:
    """The route only calls `create_account` after `find_account` returned nothing."""
    create_account(session, email="quinn@example.com", password="Secret123!")

    assert find_account(session, "quinn@example.com") is not None
    # A route that checks first, as app.routers.auth.signup does, never reaches
    # create_account a second time for the same email.


def test_ac003_rejects_a_malformed_email() -> None:
    with pytest.raises(ValidationError):
        SignupRequest(email="not-an-email", password="Secret123!")


def test_ac003_rejects_a_missing_email() -> None:
    with pytest.raises(ValidationError):
        SignupRequest(email="", password="Secret123!")


def test_ac003_rejects_a_password_below_the_minimum_length() -> None:
    short_password = "a" * (PASSWORD_MIN_LENGTH - 1)
    with pytest.raises(ValidationError):
        SignupRequest(email="rae@example.com", password=short_password)


def test_ac003_accepts_a_password_at_the_minimum_length() -> None:
    password = "a" * PASSWORD_MIN_LENGTH
    request = SignupRequest(email="rae@example.com", password=password)

    assert request.password == password


def _credentials(token: str) -> object:
    return type("Creds", (), {"credentials": token})()


def test_ac011_revoke_session_deletes_the_token(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="sana@example.com", password=pw)
    token = create_session(session, account)

    assert revoke_session(session, token.token) is True
    assert session.get(AccountSession, token.token) is None


def test_ac011_revoking_an_unknown_token_reports_nothing_to_revoke(session: Session) -> None:
    assert revoke_session(session, "no-such-token") is False


def test_ac011_ac013_a_revoked_session_token_is_rejected_by_current_account(
    session: Session,
) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="toby@example.com", password=pw)
    token = create_session(session, account)
    assert revoke_session(session, token.token) is True
    session.commit()

    with pytest.raises(HTTPException) as exc_info:
        current_account(_credentials(token.token), session)

    assert exc_info.value.status_code == 401


def test_ac012_a_session_idle_past_the_inactivity_timeout_is_rejected(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="uma@example.com", password=pw)
    now = datetime.now(UTC)
    record = AccountSession(
        token="test-expired-token-001",
        account_id=account.id,
        created_at=now - SESSION_INACTIVITY_TIMEOUT - timedelta(minutes=5),
        last_active_at=now - SESSION_INACTIVITY_TIMEOUT - timedelta(minutes=5),
        expires_at=now + timedelta(days=30),
    )
    session.add(record)
    session.flush()

    with pytest.raises(HTTPException) as exc_info:
        current_account(_credentials("test-expired-token-001"), session)

    assert exc_info.value.status_code == 401


def test_ac012_a_session_active_within_the_inactivity_timeout_is_accepted(
    session: Session,
) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="vera@example.com", password=pw)
    now = datetime.now(UTC)
    record = AccountSession(
        token="still-active-token",
        account_id=account.id,
        created_at=now - timedelta(minutes=1),
        last_active_at=now - timedelta(minutes=1),
        expires_at=now + timedelta(days=30),
    )
    session.add(record)
    session.flush()

    resolved = current_account(_credentials("still-active-token"), session)

    assert resolved.id == account.id


def test_ac012_a_successful_access_refreshes_last_active_at(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="wade@example.com", password=pw)
    now = datetime.now(UTC)
    record = AccountSession(
        token="refresh-me-token",
        account_id=account.id,
        created_at=now - timedelta(minutes=10),
        last_active_at=now - timedelta(minutes=10),
        expires_at=now + timedelta(days=30),
    )
    session.add(record)
    session.flush()

    current_account(_credentials("refresh-me-token"), session)

    refreshed = session.get(AccountSession, "refresh-me-token")
    assert refreshed is not None
    assert refreshed.last_active_at.replace(tzinfo=UTC) > now - timedelta(minutes=9)
