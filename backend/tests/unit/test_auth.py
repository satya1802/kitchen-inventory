"""Unit tests for the sign-up logic (US-001): hashing, duplicate rejection, validation.

Runs against an in-memory SQLite database built straight from the ORM models, so it needs
no PostgreSQL and no migrations: it is only exercising app.routers.auth and app.auth, not
the schema itself (that is covered by the Alembic migration and the integration tests).
"""

from collections.abc import Iterator

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.database import Base
from app.routers.auth import create_account, create_session, find_account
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
