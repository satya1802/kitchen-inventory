"""US-012: use the product free of charge.

AC-031: signing up or using any feature of the app never asks for payment, billing or
subscription details.
"""

import secrets

from fastapi.testclient import TestClient


def _headers(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


# AC-031: signing up succeeds with only email and password, no payment data.


def test_tc078_signup_succeeds_with_only_email_and_password_no_payment_data(
    client: TestClient,
) -> None:
    pw = secrets.token_urlsafe(16)

    response = client.post(
        "/auth/signup",
        json={"email": "freeuser3@example.com", "password": pw},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body.get("token")

    tok = body["token"]
    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    assert listed.json()["items"] == []


# AC-031: adding an inventory item succeeds with no payment-related data.


def test_tc079_adding_an_item_succeeds_with_no_payment_related_data(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)

    signup = client.post(
        "/auth/signup",
        json={"email": "freeuser4@example.com", "password": pw},
    )
    assert signup.status_code == 200, signup.text
    tok = signup.json()["token"]
    assert tok

    created = client.post(
        "/items",
        json={"name": "Flour", "note": "Baking"},
        headers=_headers(tok),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == "Flour"
    assert body.get("note") == "Baking"

    listed = client.get("/items", headers=_headers(tok))
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    matching = [item for item in items if item["name"] == "Flour"]
    assert len(matching) == 1
    assert matching[0].get("note") == "Baking"
