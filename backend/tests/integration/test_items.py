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


# US-005: keep each account's inventory private.


def _signup(client: TestClient, email: str) -> str:
    response = client.post(
        "/auth/signup",
        json={"email": email, "password": "Secret123!"},
    )
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


def _headers(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


# AC-014: a signed-in account only ever sees and changes its own items.


def test_tc063_signed_in_account_can_view_add_edit_and_remove_only_their_own_items(
    client: TestClient,
) -> None:
    tok = _signup(client, "alice@example.com")

    created = client.post(
        "/items",
        json={"name": "Olive oil", "note": "For salad"},
        headers=_headers(tok),
    )
    assert created.status_code == 201, created.text
    item_id = created.json()["id"]
    assert item_id

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    assert len(items) == 1
    assert items[0]["name"] == "Olive oil"
    assert items[0].get("note") == "For salad"

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "Olive oil (large)"},
        headers=_headers(tok),
    )
    assert updated.status_code == 200, updated.text

    listed_after_edit = client.get("/items", headers=_headers(tok))
    assert listed_after_edit.status_code == 200, listed_after_edit.text
    items_after_edit = listed_after_edit.json()["items"]
    assert len(items_after_edit) == 1
    assert items_after_edit[0]["name"] == "Olive oil (large)"

    deleted = client.delete(f"/items/{item_id}", headers=_headers(tok))
    assert deleted.status_code in (200, 204), deleted.text

    listed_after_delete = client.get("/items", headers=_headers(tok))
    assert listed_after_delete.status_code == 200, listed_after_delete.text
    assert listed_after_delete.json()["items"] == []


# AC-015: one account can never see or modify another account's items.


def test_tc065_accounts_item_list_never_includes_another_accounts_items(
    client: TestClient,
) -> None:
    token_a = _signup(client, "alice@example.com")

    created = client.post(
        "/items",
        json={"name": "Flour"},
        headers=_headers(token_a),
    )
    assert created.status_code == 201, created.text

    token_c = _signup(client, "carol@example.com")

    listed_c = client.get("/items", headers=_headers(token_c))
    assert listed_c.status_code == 200, listed_c.text
    items_c = listed_c.json()["items"]
    assert items_c == []
    assert "Flour" not in [item["name"] for item in items_c]

    listed_a = client.get("/items", headers=_headers(token_a))
    assert listed_a.status_code == 200, listed_a.text
    assert [item["name"] for item in listed_a.json()["items"]] == ["Flour"]


def test_tc066_account_cannot_read_edit_or_delete_another_accounts_item_by_id(
    client: TestClient,
) -> None:
    token_d = _signup(client, "dave@example.com")

    created = client.post(
        "/items",
        json={"name": "Sugar"},
        headers=_headers(token_d),
    )
    assert created.status_code == 201, created.text
    item_id = created.json()["id"]
    assert item_id

    token_e = _signup(client, "erin@example.com")

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "Sugar (changed)"},
        headers=_headers(token_e),
    )
    assert updated.status_code in (403, 404), updated.text

    deleted = client.delete(f"/items/{item_id}", headers=_headers(token_e))
    assert deleted.status_code in (403, 404), deleted.text

    listed_e = client.get("/items", headers=_headers(token_e))
    assert listed_e.status_code == 200, listed_e.text
    assert listed_e.json()["items"] == []

    listed_d = client.get("/items", headers=_headers(token_d))
    assert listed_d.status_code == 200, listed_d.text
    items_d = listed_d.json()["items"]
    assert len(items_d) == 1
    assert items_d[0]["name"] == "Sugar"


# US-007: add a pantry item (POST /items).

# AC-018: entering an item name and submitting saves it and it appears in the list.


def test_tc039_add_item_with_name_only_succeeds(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")

    created = client.post(
        "/items",
        json={"name": "Olive oil"},
        headers=_headers(tok),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == "Olive oil"
    assert body.get("note") is None

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    matching = [item for item in items if item["name"] == "Olive oil"]
    assert len(matching) == 1
    assert matching[0].get("note") is None


# AC-019: entering a name together with a note/category saves and lists both.


def test_tc041_add_item_with_name_and_note_succeeds(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")

    created = client.post(
        "/items",
        json={"name": "Olive oil", "note": "Pantry - opened"},
        headers=_headers(tok),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == "Olive oil"
    assert body.get("note") == "Pantry - opened"

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    matching = [item for item in items if item["name"] == "Olive oil"]
    assert len(matching) == 1
    assert matching[0].get("note") == "Pantry - opened"


# AC-020: submitting without a name is rejected and nothing is saved.


def test_tc043_adding_an_item_without_a_name_is_rejected(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")

    created = client.post(
        "/items",
        json={"name": "", "note": "Pantry - opened"},
        headers=_headers(tok),
    )
    assert created.status_code not in (200, 201), created.text
    assert created.status_code == 422, created.text

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    assert not any(item.get("note") == "Pantry - opened" for item in items)
    assert not any(item["name"] == "" for item in items)


# US-008: edit a pantry item (PUT /items/{id}).


def _add_item_via_api(client: TestClient, tok: str, name: str, note: str | None = None) -> str:
    payload: dict[str, str] = {"name": name}
    if note is not None:
        payload["note"] = note
    created = client.post("/items", json=payload, headers=_headers(tok))
    assert created.status_code == 201, created.text
    item_id = created.json()["id"]
    assert item_id
    return item_id


def _item_by_id(client: TestClient, tok: str, item_id: str) -> dict:
    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    matching = [item for item in listed.json()["items"] if item["id"] == item_id]
    assert len(matching) == 1, listed.text
    return matching[0]


# AC-021: changing an item's name and/or note to valid values and saving stores and shows the update.


def test_tc051_update_item_name_and_note_with_valid_values(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")
    item_id = _add_item_via_api(client, tok, "Olive oil", "Cooking oil")

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "Extra virgin olive oil", "note": "Pantry staple"},
        headers=_headers(tok),
    )
    assert updated.status_code == 200, updated.text
    body = updated.json()
    assert body["name"] == "Extra virgin olive oil"
    assert body.get("note") == "Pantry staple"

    item = _item_by_id(client, tok, item_id)
    assert item["name"] == "Extra virgin olive oil"
    assert item.get("note") == "Pantry staple"


def test_tc052_prevent_editing_another_users_item(client: TestClient) -> None:
    noah_tok = _signup(client, "noah@example.com")
    item_id = _add_item_via_api(client, noah_tok, "Flour", "Baking")

    maria_tok = _signup(client, "maria@example.com")

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "Self-raising flour"},
        headers=_headers(maria_tok),
    )
    assert updated.status_code in (403, 404), updated.text

    item = _item_by_id(client, noah_tok, item_id)
    assert item["name"] == "Flour"
    assert item.get("note") == "Baking"


# AC-022: clearing the name and saving is rejected and nothing is saved.


def test_tc054_reject_clearing_the_name_on_update(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")
    item_id = _add_item_via_api(client, tok, "Olive oil", "Cooking oil")

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "", "note": "Cooking oil"},
        headers=_headers(tok),
    )
    assert updated.status_code not in (200, 201), updated.text
    assert updated.status_code in (400, 422), updated.text
    body = updated.json()
    message = body.get("message") or body.get("detail") or ""
    assert "name" in str(message).lower()

    item = _item_by_id(client, tok, item_id)
    assert item["name"] == "Olive oil"
    assert item.get("note") == "Cooking oil"


# AC-023: clearing the note/category and saving stores the item with no note.


def test_tc056_clear_the_note_on_update(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")
    item_id = _add_item_via_api(client, tok, "Olive oil", "Cooking oil")

    updated = client.put(
        f"/items/{item_id}",
        json={"name": "Olive oil", "note": ""},
        headers=_headers(tok),
    )
    assert updated.status_code == 200, updated.text
    body = updated.json()
    assert body["name"] == "Olive oil"
    assert body.get("note") is None

    item = _item_by_id(client, tok, item_id)
    assert item["name"] == "Olive oil"
    assert item.get("note") is None


# US-009: remove a pantry item (DELETE /items/{id}).

# AC-024: removing and confirming deletes the item so it no longer appears in the list.


def test_tc058_delete_an_owned_item_removes_it_from_inventory(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")
    item_id = _add_item_via_api(client, tok, "Olive oil", "Pantry")

    deleted = client.delete(f"/items/{item_id}", headers=_headers(tok))
    assert deleted.status_code in (200, 204), deleted.text

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    assert item_id not in [item["id"] for item in items]


def test_tc059_deleting_another_accounts_item_is_blocked(client: TestClient) -> None:
    owner_tok = _signup(client, "owner@example.com")
    item_id = _add_item_via_api(client, owner_tok, "Flour")

    other_tok = _signup(client, "other@example.com")

    deleted = client.delete(f"/items/{item_id}", headers=_headers(other_tok))
    assert deleted.status_code in (403, 404), deleted.text

    listed = client.get("/items", headers=_headers(owner_tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    matching = [item for item in items if item["id"] == item_id]
    assert len(matching) == 1
    assert matching[0]["name"] == "Flour"


def test_tc060_deleting_a_non_existent_item_returns_not_found(client: TestClient) -> None:
    tok = _signup(client, "maria@example.com")

    deleted = client.delete(f"/items/{uuid4()}", headers=_headers(tok))
    assert deleted.status_code == 404, deleted.text

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    assert listed.json()["items"] == []
