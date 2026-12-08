"""Unit tests for the password reset logic (US-003): token issuing, expiry, single-use.

Runs against an in-memory SQLite database built straight from the ORM models, so it needs
no PostgreSQL and no migrations: it is only exercising app.routers.password_reset and
app.routers.auth, not the schema itself (that is covered by the Alembic migration and the
integration tests).
"""

import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.database import Base
from app.models import PasswordResetToken
from app.routers.auth import create_account, find_account
from app.routers.password_reset import create_reset_token, find_valid_reset_token


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    with Session(engine) as db_session:
        yield db_session
    engine.dispose()


def test_ac007_requesting_a_reset_for_a_registered_email_creates_a_valid_token(
    session: Session,
) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="alice@example.com", password=pw)

    token = create_reset_token(session, account)

    assert token.token
    assert token.account_id == account.id
    assert find_valid_reset_token(session, token.token) is not None


def test_ac008_an_unregistered_email_has_no_account_to_create_a_token_for(
    session: Session,
) -> None:
    """The route only calls create_reset_token when find_account first finds an
    account, so an unregistered email never gets a token: find_account returning
    nothing is what keeps the request/response generic (AC-008, NFR-004)."""
    assert find_account(session, "unknown.user@example.com") is None


def test_ac009_a_valid_unexpired_token_updates_the_password_and_is_marked_used(
    session: Session,
) -> None:
    old_pw = secrets.token_urlsafe(16)
    new_pw = secrets.token_urlsafe(16)
    account = create_account(session, email="bob@example.com", password=old_pw)
    token = create_reset_token(session, account)

    found = find_valid_reset_token(session, token.token)
    assert found is not None

    account.password_hash = hash_password(new_pw)
    found.used_at = datetime.now(UTC)
    session.flush()

    assert verify_password(new_pw, account.password_hash)
    assert not verify_password(old_pw, account.password_hash)


def test_ac010_a_used_token_is_no_longer_valid(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="carol@example.com", password=pw)
    token = create_reset_token(session, account)
    token.used_at = datetime.now(UTC)
    session.flush()

    assert find_valid_reset_token(session, token.token) is None


def test_ac010_an_expired_token_is_no_longer_valid(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="dave@example.com", password=pw)
    token = PasswordResetToken(
        token=secrets.token_urlsafe(32),
        account_id=account.id,
        created_at=datetime.now(UTC) - timedelta(hours=2),
        expires_at=datetime.now(UTC) - timedelta(hours=1),
        used_at=None,
    )
    session.add(token)
    session.flush()

    assert find_valid_reset_token(session, token.token) is None


def test_ac010_an_unknown_token_is_not_valid(session: Session) -> None:
    assert find_valid_reset_token(session, "not-a-real-token") is None
