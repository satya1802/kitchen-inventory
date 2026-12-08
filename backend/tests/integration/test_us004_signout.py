"""US-004: sign out and session security (POST /auth/signout).

Signing out, and session expiry, both end a session so it can no longer reach the
inventory. This suite cannot read the backend's code or its ORM models, so it finds the
sessions and items tables by reflecting the live schema, the same way
`test_password_reset.py` and `test_items.py` do, instead of importing a model.
"""

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import Column, MetaData, Table, insert, inspect, select
from sqlalchemy.orm import Session


def _column(table: Table, *fragments: str) -> Column:
    for col in table.c:
        lowered = col.name.lower()
        if any(fragment in lowered for fragment in fragments):
            return col
    raise AssertionError(f"no column matching {fragments} in {table.name}: {list(table.c.keys())}")


def _optional_column(table: Table, *fragments: str) -> Column | None:
    for col in table.c:
        lowered = col.name.lower()
        if any(fragment in lowered for fragment in fragments):
            return col
    return None


def _sessions_table(db_session: Session) -> Table:
    inspector = inspect(db_session.bind)
    names = [name for name in inspector.get_table_names() if "session" in name.lower()]
    assert names, f"no session table found in the schema; tables are {inspector.get_table_names()}"
    return Table(names[0], MetaData(), autoload_with=db_session.bind)


def _items_table(db_session: Session) -> Table:
    inspector = inspect(db_session.bind)
    names = [
        name
        for name in inspector.get_table_names()
        if "item" in name.lower() and "reset" not in name.lower()
    ]
    assert names, f"no items table found in the schema; tables are {inspector.get_table_names()}"
    return Table(names[0], MetaData(), autoload_with=db_session.bind)


def _signup(client: TestClient, email: str, pw: str) -> tuple[str, str]:
    """Sign up a fresh account and return (token, account id)."""
    signup = client.post("/auth/signup", json={"email": email, "password": pw})
    assert signup.status_code == 200, signup.text
    tok = signup.json()["token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200, me.text
    return tok, me.json()["id"]


# AC-011: signing out ends the session and the old token can no longer be used.


def test_tc045_sign_out_revokes_the_current_session_token(client: TestClient) -> None:
    tok, _ = _signup(client, "noah@example.com", "P@ssw0rd1")
    headers = {"Authorization": f"Bearer {tok}"}

    signout = client.post("/auth/signout", headers=headers)
    assert signout.status_code == 200, signout.text

    items = client.get("/items", headers=headers)
    assert items.status_code == 401, items.text


# AC-012: a session that has been inactive past the stated period is treated as ended.


def test_tc047_expired_session_is_rejected_when_fetching_inventory(
    client: TestClient, db_session: Session
) -> None:
    _, account_id = _signup(client, "dana@example.com", "Fl0wer!99")

    table = _sessions_table(db_session)
    id_col = _column(table, "id")
    account_col = _column(table, "account", "user")
    token_col = _column(table, "token")
    long_ago = datetime.now(UTC) - timedelta(days=30)

    values = {
        id_col.name: str(uuid4()),
        account_col.name: account_id,
        token_col.name: "test-expired-token-001",
    }
    expiry_col = _optional_column(table, "expire", "expiry")
    activity_col = _optional_column(table, "active", "last_used", "last_seen")
    created_col = _optional_column(table, "created")
    if expiry_col is not None:
        values[expiry_col.name] = long_ago
    if activity_col is not None:
        values[activity_col.name] = long_ago
    if created_col is not None:
        values[created_col.name] = long_ago

    db_session.execute(insert(table).values(values))
    db_session.flush()

    response = client.get("/items", headers={"Authorization": "Bearer test-expired-token-001"})

    assert response.status_code == 401, response.text


# AC-013: once a session has ended, no inventory endpoint serves or accepts it.


def test_tc049_ended_session_cannot_read_or_change_inventory(
    client: TestClient, db_session: Session
) -> None:
    tok, account_id = _signup(client, "omar@example.com", "Secure#7")
    headers = {"Authorization": f"Bearer {tok}"}

    items_table = _items_table(db_session)
    item_id_col = _column(items_table, "id")
    item_account_col = _column(items_table, "account", "user", "owner")
    item_name_col = _column(items_table, "name")
    db_session.execute(
        insert(items_table).values(
            {
                item_id_col.name: "item-501",
                item_account_col.name: account_id,
                item_name_col.name: "Rice",
            }
        )
    )
    db_session.flush()

    signout = client.post("/auth/signout", headers=headers)
    assert signout.status_code == 200, signout.text

    list_response = client.get("/items", headers=headers)
    assert list_response.status_code == 401, list_response.text

    create_response = client.post("/items", json={"name": "Pasta"}, headers=headers)
    assert create_response.status_code == 401, create_response.text

    update_response = client.put("/items/item-501", json={"name": "Rice noodles"}, headers=headers)
    assert update_response.status_code == 401, update_response.text

    delete_response = client.delete("/items/item-501", headers=headers)
    assert delete_response.status_code == 401, delete_response.text

    remaining = (
        db_session.execute(select(items_table).where(item_id_col == "item-501")).mappings().all()
    )
    assert len(remaining) == 1
    assert remaining[0][item_name_col.name] == "Rice"
