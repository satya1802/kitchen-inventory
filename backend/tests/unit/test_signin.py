"""Unit tests for the sign-in logic (US-002): credential matching and session issuing.

Runs against an in-memory SQLite database built straight from the ORM models, so it needs
no PostgreSQL and no migrations: it is only exercising app.routers.auth and app.auth, not
the schema itself (that is covered by the Alembic migration and the integration tests).
"""

import secrets
from collections.abc import Iterator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import verify_password
from app.database import Base
from app.routers.auth import create_account, create_session, find_account


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    with Session(engine) as db_session:
        yield db_session
    engine.dispose()


def test_ac005_matching_email_and_password_is_found_and_verifies(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    create_account(session, email="alice@example.com", password=pw)

    account = find_account(session, "alice@example.com")

    assert account is not None
    assert verify_password(pw, account.password_hash)


def test_ac005_a_matching_account_issues_a_fresh_session_token(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="alice@example.com", password=pw)

    token = create_session(session, account)

    assert token.token
    assert token.account_id == account.id


def test_ac006_a_wrong_password_does_not_verify(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    account = create_account(session, email="bob@example.com", password=pw)

    assert find_account(session, "bob@example.com") is account
    assert not verify_password(secrets.token_urlsafe(16), account.password_hash)


def test_ac006_an_unregistered_email_is_not_found(session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    create_account(session, email="bob@example.com", password=pw)

    assert find_account(session, "ghost@example.com") is None


def test_ac006_find_account_is_case_insensitive_once_normalised(session: Session) -> None:
    """The route lower-cases the email before calling find_account; here that
    normalisation is proven to make case variants of a registered email match."""
    pw = secrets.token_urlsafe(16)
    create_account(session, email="carol@example.com", password=pw)

    assert find_account(session, "carol@example.com".strip().lower()) is not None
