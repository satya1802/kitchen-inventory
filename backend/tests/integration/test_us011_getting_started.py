"""US-011: read getting-started usage notes.

There is no dedicated getting-started endpoint in the contract (see "Endpoints of this
story": none). These tests prove the backend behaviour the getting-started guidance and
its empty-inventory hint rely on: that the inventory endpoint used to show (or hide) the
hint requires a signed-in session, and that a brand-new account's inventory truly starts
empty and becomes non-empty once an item is added.
"""

from fastapi.testclient import TestClient

# AC-029: a signed-in user can reach the protected inventory area the getting-started
# notes sit alongside; an anonymous caller cannot.


def test_tc069_unauthenticated_request_to_inventory_data_is_blocked(
    client: TestClient,
) -> None:
    response = client.get("/items")

    assert response.status_code == 401, response.text


def test_tc070_valid_session_grants_access_to_protected_inventory_data(
    client: TestClient,
) -> None:
    pw = "Str0ngPass2!"
    signup = client.post(
        "/auth/signup",
        json={"email": "bob@example.com", "password": pw},
    )
    assert signup.status_code == 200, signup.text

    signin = client.post(
        "/auth/signin",
        json={"email": "bob@example.com", "password": pw},
    )

    assert signin.status_code == 200, signin.text
    tok = signin.json()["token"]
    assert tok

    listed = client.get("/items", headers={"Authorization": f"Bearer {tok}"})

    assert listed.status_code == 200, listed.text
    assert "items" in listed.json()


# AC-030: a brand-new account's inventory starts empty (driving the first-view hint),
# and becomes non-empty once an item is added.


def test_tc073_new_accounts_inventory_is_returned_empty(client: TestClient) -> None:
    pw = "Str0ngPass4!"
    signup = client.post(
        "/auth/signup",
        json={"email": "dave@example.com", "password": pw},
    )

    assert signup.status_code == 201, signup.text
    tok = signup.json()["token"]
    assert tok

    listed = client.get("/items", headers={"Authorization": f"Bearer {tok}"})

    assert listed.status_code == 200, listed.text
    assert listed.json()["items"] == []


def test_tc075_inventory_list_becomes_non_empty_after_adding_an_item(
    client: TestClient,
) -> None:
    pw = "Str0ngPass4!"
    signup = client.post(
        "/auth/signup",
        json={"email": "dave@example.com", "password": pw},
    )
    assert signup.status_code == 200, signup.text
    tok = signup.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    before = client.get("/items", headers=headers)
    assert before.status_code == 200, before.text
    assert before.json()["items"] == []

    created = client.post("/items", json={"name": "Milk"}, headers=headers)
    assert created.status_code == 201, created.text

    after = client.get("/items", headers=headers)
    assert after.status_code == 200, after.text
    items = after.json()["items"]
    assert len(items) == 1
    assert items[0]["name"] == "Milk"
