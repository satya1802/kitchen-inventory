"""Unit tests for the inventory listing logic (US-006): name/note shown, empty state.

Runs against an in-memory SQLite database built straight from the ORM models, so it
needs no PostgreSQL and no migrations: it is only exercising app.routers.items, not the
schema itself (that is covered by the Alembic migration and the integration tests).
"""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base
from app.models import Account, AccountSession, Item
from app.routers.items import current_account, list_account_items


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    with Session(engine) as db_session:
        yield db_session
    engine.dispose()


def _make_account(session: Session, email: str = "maria@example.com") -> Account:
    account = Account(id=str(uuid4()), email=email, password_hash="not-a-real-hash")
    session.add(account)
    session.flush()
    return account


def _make_item(session: Session, account: Account, name: str, note: str | None = None) -> Item:
    now = datetime.now(UTC)
    item = Item(
        id=str(uuid4()),
        account_id=account.id,
        name=name,
        note=note,
        created_at=now,
        updated_at=now,
    )
    session.add(item)
    session.flush()
    return item


def test_ac016_lists_each_item_with_its_name_and_note(session: Session) -> None:
    account = _make_account(session)
    _make_item(session, account, "Olive oil", "Pantry")
    _make_item(session, account, "Flour", "Baking")

    items = list_account_items(session, account)

    assert [(item.name, item.note) for item in items] == [
        ("Olive oil", "Pantry"),
        ("Flour", "Baking"),
    ]


def test_ac016_an_item_with_no_note_is_still_listed(session: Session) -> None:
    account = _make_account(session)
    _make_item(session, account, "Milk", note=None)

    items = list_account_items(session, account)

    assert len(items) == 1
    assert items[0].name == "Milk"
    assert items[0].note is None


def test_ac016_only_the_signed_in_accounts_items_are_listed(session: Session) -> None:
    mine = _make_account(session, "maria@example.com")
    other = _make_account(session, "nina@example.com")
    _make_item(session, mine, "Olive oil")
    _make_item(session, other, "Sugar")

    items = list_account_items(session, mine)

    assert [item.name for item in items] == ["Olive oil"]


def test_ac017_an_account_with_no_items_gets_an_empty_list(session: Session) -> None:
    account = _make_account(session, "nina@example.com")

    assert list_account_items(session, account) == []


def test_ac016_a_valid_session_token_resolves_to_its_account(session: Session) -> None:
    account = _make_account(session)
    now = datetime.now(UTC)
    record = AccountSession(
        token="a-valid-token",
        account_id=account.id,
        created_at=now,
        last_active_at=now,
        expires_at=now + timedelta(days=1),
    )
    session.add(record)
    session.flush()

    credentials = type("Creds", (), {"credentials": "a-valid-token"})()
    resolved = current_account(credentials, session)

    assert resolved.id == account.id


def test_ac016_no_token_is_rejected(session: Session) -> None:
    with pytest.raises(HTTPException) as exc_info:
        current_account(None, session)

    assert exc_info.value.status_code == 401


def test_ac016_an_expired_session_token_is_rejected(session: Session) -> None:
    account = _make_account(session)
    now = datetime.now(UTC)
    record = AccountSession(
        token="an-expired-token",
        account_id=account.id,
        created_at=now - timedelta(days=2),
        last_active_at=now - timedelta(days=2),
        expires_at=now - timedelta(hours=1),
    )
    session.add(record)
    session.flush()

    credentials = type("Creds", (), {"credentials": "an-expired-token"})()

    with pytest.raises(HTTPException) as exc_info:
        current_account(credentials, session)

    assert exc_info.value.status_code == 401


def test_ac016_an_unknown_token_is_rejected(session: Session) -> None:
    credentials = type("Creds", (), {"credentials": "no-such-token"})()

    with pytest.raises(HTTPException) as exc_info:
        current_account(credentials, session)

    assert exc_info.value.status_code == 401
