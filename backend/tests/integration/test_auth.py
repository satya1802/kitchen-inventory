"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.seed import seed


def test_a_signed_in_user_reads_their_profile(auth_client: TestClient) -> None:
    response = auth_client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["role"] == USER_ROLE


def test_without_a_token_the_profile_is_refused(client: TestClient) -> None:
    assert client.get("/auth/me").status_code == 401


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"kit-{uuid4().hex[:12]}@example.com"


def test_a_wrong_password_is_refused(client: TestClient, db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(), role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe()}
    )

    assert response.status_code == 401


def test_the_seed_makes_its_users_once(db_session: Session) -> None:
    settings = {
        "BOOTSTRAP_ADMIN_EMAIL": _email(),
        "BOOTSTRAP_ADMIN_PASSWORD": secrets.token_urlsafe(),
        "SMOKE_TEST_EMAIL": _email(),
        "SMOKE_TEST_PASSWORD": secrets.token_urlsafe(),
    }

    assert seed(db_session, settings) == 2
    assert seed(db_session, settings) == 0


# US-001: sign up for a personal account (POST /auth/signup).


def test_tc015_successful_signup_creates_account_and_empty_inventory(client: TestClient) -> None:
    signup = client.post(
        "/auth/signup",
        json={"email": "carol@example.com", "password": "Secret123!"},
    )

    assert signup.status_code == 200, signup.text
    body = signup.json()
    assert body["token"]

    items = client.get("/items", headers={"Authorization": f"Bearer {body['token']}"})

    assert items.status_code == 200, items.text
    assert items.json()["items"] == []


def test_tc017_duplicate_email_rejected_on_signup(client: TestClient) -> None:
    first = client.post(
        "/auth/signup",
        json={"email": "erin@example.com", "password": "Secret123!"},
    )
    assert first.status_code == 200, first.text

    second = client.post(
        "/auth/signup",
        json={"email": "erin@example.com", "password": "Another1!"},
    )

    assert second.status_code == 409, second.text
    assert "already" in second.json()["message"].lower()


def test_tc019_signup_rejected_for_malformed_email(client: TestClient) -> None:
    response = client.post(
        "/auth/signup",
        json={"email": "george.example.com", "password": "Secret123!"},
    )

    assert response.status_code == 422, response.text


def test_tc020_signup_rejected_for_missing_email(client: TestClient) -> None:
    response = client.post(
        "/auth/signup",
        json={"email": "", "password": "Secret123!"},
    )

    assert response.status_code == 422, response.text


def test_tc021_signup_rejected_for_weak_password(client: TestClient) -> None:
    response = client.post(
        "/auth/signup",
        json={"email": "helen@example.com", "password": "weak12"},
    )

    assert response.status_code == 422, response.text


# US-002: sign in to my account (POST /auth/signin).


def test_tc001_sign_in_with_correct_credentials_returns_a_usable_session(
    client: TestClient,
) -> None:
    pw = "Str0ngP@ss1"
    signup = client.post(
        "/auth/signup",
        json={"email": "alice@example.com", "password": pw},
    )
    assert signup.status_code == 200, signup.text

    signin = client.post(
        "/auth/signin",
        json={"email": "alice@example.com", "password": pw},
    )

    assert signin.status_code == 200, signin.text
    tok = signin.json()["token"]
    assert tok

    items = client.get("/items", headers={"Authorization": f"Bearer {tok}"})

    assert items.status_code == 200, items.text


def test_tc003_sign_in_with_wrong_password_is_rejected_with_a_generic_message(
    client: TestClient,
) -> None:
    signup = client.post(
        "/auth/signup",
        json={"email": "bob@example.com", "password": "CorrectPass1"},
    )
    assert signup.status_code == 200, signup.text

    signin = client.post(
        "/auth/signin",
        json={"email": "bob@example.com", "password": "WrongPass1!"},
    )

    assert signin.status_code == 401, signin.text
    body = signin.json()
    assert "token" not in body
    message = body["message"].lower()
    assert "incorrect" in message or "invalid" in message
    assert "password" not in message
    assert "email" not in message


def test_tc004_sign_in_with_unregistered_email_gives_the_same_generic_message(
    client: TestClient,
) -> None:
    signup = client.post(
        "/auth/signup",
        json={"email": "bob@example.com", "password": "CorrectPass1"},
    )
    assert signup.status_code == 200, signup.text

    wrong_password = client.post(
        "/auth/signin",
        json={"email": "bob@example.com", "password": "WrongPass1!"},
    )

    unregistered = client.post(
        "/auth/signin",
        json={"email": "ghost@example.com", "password": "WrongPass1!"},
    )

    assert unregistered.status_code == wrong_password.status_code == 401, unregistered.text
    assert "token" not in unregistered.json()
    assert unregistered.json()["message"] == wrong_password.json()["message"]


def test_tc024_password_never_returned_in_api_responses(client: TestClient) -> None:
    pw = "Secret123!"
    signup = client.post(
        "/auth/signup",
        json={"email": "karen@example.com", "password": pw},
    )

    assert signup.status_code == 200, signup.text
    assert pw not in signup.text

    signin = client.post(
        "/auth/login",
        json={"email": "karen@example.com", "password": pw},
    )

    assert signin.status_code == 200, signin.text
    assert signin.json()["token"]
    assert pw not in signin.text
