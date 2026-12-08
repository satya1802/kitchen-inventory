"""US-003: reset a forgotten password (POST /auth/password-reset/request, /confirm).

A reset token is never returned by the API (AC-007/AC-008/NFR-004: the confirmation is
generic whether or not the email is registered), so a test that needs a real, usable
token has to read it out of the database the request endpoint just wrote it to. This
suite cannot read the backend's code or its ORM models, so `_reset_token_table` and
`_column` find the token table and its columns by reflecting the live schema instead of
importing a model. If the backend names them differently than guessed here, that shows
up as a clear assertion message naming the tables or columns actually found.
"""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import Column, MetaData, Table, inspect, select, update
from sqlalchemy.orm import Session


def _reset_token_table(db_session: Session) -> Table:
    inspector = inspect(db_session.bind)
    names = [name for name in inspector.get_table_names() if "reset" in name.lower()]
    assert names, (
        "no password-reset token table found in the schema; "
        f"tables are {inspector.get_table_names()}"
    )
    return Table(names[0], MetaData(), autoload_with=db_session.bind)


def _column(table: Table, *fragments: str) -> Column:
    for col in table.c:
        lowered = col.name.lower()
        if any(fragment in lowered for fragment in fragments):
            return col
    raise AssertionError(f"no column matching {fragments} in {table.name}: {list(table.c.keys())}")


def _latest_token_row(db_session: Session, email: str) -> tuple[Table, dict]:
    table = _reset_token_table(db_session)
    try:
        email_col = _column(table, "email")
        statement = select(table).where(email_col == email)
    except AssertionError:
        accounts = Table("accounts", MetaData(), autoload_with=db_session.bind)
        account_col = _column(table, "account", "user")
        account_email = _column(accounts, "email")
        account_id = _column(accounts, "id")
        statement = (
            select(table)
            .select_from(table.join(accounts, account_col == account_id))
            .where(account_email == email)
        )
    rows = db_session.execute(statement).mappings().all()
    assert rows, f"no reset token row was found for {email}"
    return table, dict(rows[-1])


def test_tc026_request_reset_link_for_registered_email(client: TestClient) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "alice@example.com", "password": "OldP@ssw0rd1"}
    )
    assert signup.status_code == 200, signup.text

    response = client.post("/auth/password-reset/request", json={"email": "alice@example.com"})

    assert response.status_code == 200, response.text
    assert response.json()["message"]


def test_tc028_request_reset_link_with_missing_email_is_rejected(
    client: TestClient,
) -> None:
    response = client.post("/auth/password-reset/request", json={"email": ""})

    assert response.status_code == 400, response.text


def test_tc029_request_reset_link_for_unregistered_email_matches_registered(
    client: TestClient,
) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "diana@example.com", "password": "OldP@ssw0rd6"}
    )
    assert signup.status_code == 200, signup.text

    registered = client.post("/auth/password-reset/request", json={"email": "diana@example.com"})
    unregistered = client.post(
        "/auth/password-reset/request", json={"email": "unknown.user@example.com"}
    )

    assert registered.status_code == unregistered.status_code == 200, (
        registered.text,
        unregistered.text,
    )
    assert registered.json() == unregistered.json()


def test_tc031_set_new_password_with_valid_token_and_sign_in(
    client: TestClient, db_session: Session
) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "bob@example.com", "password": "OldP@ssw0rd2"}
    )
    assert signup.status_code == 200, signup.text

    requested = client.post("/auth/password-reset/request", json={"email": "bob@example.com"})
    assert requested.status_code == 200, requested.text

    table, row = _latest_token_row(db_session, "bob@example.com")
    token = row[_column(table, "token").name]

    confirm = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "newPassword": "NewStr0ngP@ss2"},
    )
    assert confirm.status_code == 200, confirm.text

    signin = client.post(
        "/auth/signin", json={"email": "bob@example.com", "password": "NewStr0ngP@ss2"}
    )
    assert signin.status_code == 200, signin.text
    assert signin.json()["token"]

    old_signin = client.post(
        "/auth/signin", json={"email": "bob@example.com", "password": "OldP@ssw0rd2"}
    )
    assert old_signin.status_code == 401, old_signin.text


def test_tc034_reset_confirm_rejects_password_below_minimum(
    client: TestClient, db_session: Session
) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "grace@example.com", "password": "OldP@ssw0rd7"}
    )
    assert signup.status_code == 200, signup.text

    requested = client.post("/auth/password-reset/request", json={"email": "grace@example.com"})
    assert requested.status_code == 200, requested.text

    table, row = _latest_token_row(db_session, "grace@example.com")
    token = row[_column(table, "token").name]

    confirm = client.post(
        "/auth/password-reset/confirm", json={"token": token, "newPassword": "short1"}
    )
    assert confirm.status_code == 400, confirm.text

    still_old = client.post(
        "/auth/signin", json={"email": "grace@example.com", "password": "OldP@ssw0rd7"}
    )
    assert still_old.status_code == 200, still_old.text

    confirm_again = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "newPassword": "ValidP@ssw0rd9"},
    )
    assert confirm_again.status_code == 200, confirm_again.text


def test_tc035_reused_reset_token_is_rejected(client: TestClient, db_session: Session) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "bob@example.com", "password": "OldP@ssw0rd2"}
    )
    assert signup.status_code == 200, signup.text

    requested = client.post("/auth/password-reset/request", json={"email": "bob@example.com"})
    assert requested.status_code == 200, requested.text

    table, row = _latest_token_row(db_session, "bob@example.com")
    token = row[_column(table, "token").name]

    first_use = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "newPassword": "NewStr0ngP@ss2"},
    )
    assert first_use.status_code == 200, first_use.text

    reused = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "newPassword": "AnotherP@ss3"},
    )
    assert reused.status_code in (400, 401), reused.text

    signin = client.post(
        "/auth/signin", json={"email": "bob@example.com", "password": "NewStr0ngP@ss2"}
    )
    assert signin.status_code == 200, signin.text


def test_tc036_expired_reset_token_is_rejected(client: TestClient, db_session: Session) -> None:
    signup = client.post(
        "/auth/signup", json={"email": "carol@example.com", "password": "OldP@ssw0rd3"}
    )
    assert signup.status_code == 200, signup.text

    requested = client.post("/auth/password-reset/request", json={"email": "carol@example.com"})
    assert requested.status_code == 200, requested.text

    table, row = _latest_token_row(db_session, "carol@example.com")
    token_col = _column(table, "token")
    expires_col = _column(table, "expire")
    token = row[token_col.name]

    past = datetime.now(UTC) - timedelta(days=1)
    db_session.execute(update(table).where(token_col == token).values({expires_col.name: past}))
    db_session.flush()

    confirm = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "newPassword": "NewP@ssw0rd4"},
    )
    assert confirm.status_code in (400, 401), confirm.text

    still_old = client.post(
        "/auth/signin", json={"email": "carol@example.com", "password": "OldP@ssw0rd3"}
    )
    assert still_old.status_code == 200, still_old.text
