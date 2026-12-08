"""US-006: view the kitchen inventory list (GET /items).

This story's contract only lists items (there is no POST /items yet), so a test that
needs existing items has to put them in the database directly. Like
`test_password_reset.py`, this file cannot import the backend's ORM models, so
`_items_table` and `_column` find the items table and its columns by reflecting the live
schema instead.
"""

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import Column, MetaData, Table, insert, inspect
from sqlalchemy.orm import Session


def _items_table(db_session: Session) -> Table:
    inspector = inspect(db_session.bind)
    names = [
        name
        for name in inspector.get_table_names()
        if "item" in name.lower() and "reset" not in name.lower()
    ]
    assert names, f"no items table found in the schema; tables are {inspector.get_table_names()}"
    return Table(names[0], MetaData(), autoload_with=db_session.bind)


def _column(table: Table, *fragments: str) -> Column:
    for col in table.c:
        lowered = col.name.lower()
        if any(fragment in lowered for fragment in fragments):
            return col
    raise AssertionError(f"no column matching {fragments} in {table.name}: {list(table.c.keys())}")


def _account_id(auth_client: TestClient) -> str:
    me = auth_client.get("/auth/me")
    assert me.status_code == 200, me.text
    return me.json()["id"]


def _add_item(db_session: Session, account_id: str, name: str, note: str | None = None) -> None:
    table = _items_table(db_session)
    id_col = _column(table, "id")
    account_col = _column(table, "account", "user", "owner")
    name_col = _column(table, "name")
    note_col = _column(table, "note", "category")

    db_session.execute(
        insert(table).values(
            {
                id_col.name: str(uuid4()),
                account_col.name: account_id,
                name_col.name: name,
                note_col.name: note,
            }
        )
    )
    db_session.flush()


# AC-016: a signed-in account with items sees each one's name and note.


def test_tc007_list_items_returns_name_and_note_for_each_item(
    auth_client: TestClient, db_session: Session
) -> None:
    account_id = _account_id(auth_client)
    _add_item(db_session, account_id, "Olive oil", "Pantry")
    _add_item(db_session, account_id, "Flour", "Baking")

    response = auth_client.get("/items")

    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert len(items) == 2

    by_name = {item["name"]: item.get("note") for item in items}
    assert by_name == {"Olive oil": "Pantry", "Flour": "Baking"}


def test_tc008_list_item_with_no_note_shows_name_only(
    auth_client: TestClient, db_session: Session
) -> None:
    account_id = _account_id(auth_client)
    _add_item(db_session, account_id, "Milk")

    response = auth_client.get("/items")

    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert len(items) == 1
    assert items[0]["name"] == "Milk"
    assert items[0].get("note") is None


def test_tc011_listing_items_without_authentication_is_rejected(client: TestClient) -> None:
    response = client.get("/items")

    assert response.status_code == 401, response.text
    assert "items" not in response.text


# AC-017: a signed-in account with no items sees an empty list.


def test_tc013_list_items_returns_empty_list_for_a_new_account(auth_client: TestClient) -> None:
    response = auth_client.get("/items")

    assert response.status_code == 200, response.text
    assert response.json()["items"] == []
