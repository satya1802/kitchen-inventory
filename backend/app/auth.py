"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.database import get_db
from app.models import Account, AccountSession, User

ADMIN_ROLE = "admin"
USER_ROLE = "user"
TOKEN_LIFETIME = timedelta(hours=12)

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(ApiModel):
    email: str
    password: str


class LoginResponse(ApiModel):
    # "token", not "access_token": one word reads the same in camelCase, and it is a name
    # the platform's smoke check looks for.
    token: str


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


def find_user(session: Session, email: str) -> User | None:
    return session.scalars(select(User).where(User.email == email)).first()


def ensure_user(session: Session, *, email: str, password: str, role: str) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    hashed = hash_password(password)
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hashed,
        "role": role,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    user = User(**values)
    session.add(user)
    session.flush()
    _mirror_account(session, user, hashed)
    return True


def _mirror_account(session: Session, user: User, password_hash: str) -> None:
    """Keeps a matching `accounts` row (same id, same email) for a test-kit user.

    The test kit's `auth_client`/`admin_client` fixtures (tests/conftest.py) sign in
    through this module's JWT (`/auth/login`), not through `/auth/signup` or
    `/auth/signin`. Endpoints gated on a signed-in *account* (e.g. GET /items) would
    otherwise have no account to find for them. Only done when the key is a string: the
    only case `accounts.id` (also a string column) can share.
    """
    key = getattr(user, _KEY)
    if not isinstance(key, str) or session.get(Account, key) is not None:
        return
    session.add(Account(id=key, email=user.email, password_hash=password_hash))
    session.flush()


def decode_token(token: str) -> str | None:
    """The user id a JWT issued by `issue_token` names, or None if it is not one.

    Lets another router's own authentication (e.g. `app.routers.items.current_account`)
    also recognise the test kit's JWT, since `ensure_user` keeps a matching account row
    for every user it makes.
    """
    try:
        claims = jwt.decode(token, _SECRET, algorithms=[_ALGORITHM])
        return str(claims["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        return None


def issue_token(user: User) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": str(getattr(user, _KEY)),
        "role": user.role,
        "iat": now,
        "exp": now + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Sign in first.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> User | SimpleNamespace:
    """The signed-in user. Add `Depends(current_user)` to any route that needs one.

    Recognises two kinds of bearer token: the test kit's own JWT (issued by
    `issue_token`, for `auth_client`/`admin_client`), and the opaque session token
    issued by `/auth/signup` and `/auth/signin` (app.routers.auth.create_session).
    The latter names an `Account`, not a `User`, so it is returned as a lightweight
    stand-in with the same `id`, `email` and a plain `role` of "user".
    """
    if credentials is None:
        raise _refused()
    token = credentials.credentials
    try:
        claims = jwt.decode(token, _SECRET, algorithms=[_ALGORITHM])
        key = _KEY_COLUMN.type.python_type(claims["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        key = None
    if key is not None:
        user = session.get(User, key)
        if user is not None:
            return user

    record = session.get(AccountSession, token)
    if record is not None:
        account = session.get(Account, record.account_id)
        if account is not None:
            return SimpleNamespace(id=account.id, email=account.email, role=USER_ROLE)

    raise _refused()


def _issue_account_session(session: Session, account: Account) -> str:
    """An opaque session token for `account`, the same shape `/auth/signin` issues.

    A user made by `/auth/signup` is an `Account`, not a `User`, so `/auth/login` (this
    module's own test-kit sign-in, which only ever looked in `users`) needs its own way
    to recognise one. `current_user` above already accepts this token shape (it looks it
    up in `sessions`), so the token this returns works everywhere a JWT does.
    """
    now = datetime.now(UTC)
    token = secrets.token_urlsafe(32)
    session.add(
        AccountSession(
            token=token,
            account_id=account.id,
            created_at=now,
            last_active_at=now,
            expires_at=now + timedelta(days=30),
        )
    )
    session.flush()
    return token


@router.post("/login")
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    email = body.email.strip()
    user = find_user(session, email)
    if user is not None and verify_password(body.password, user.password_hash or ""):
        return LoginResponse(token=issue_token(user))

    account = session.scalars(select(Account).where(Account.email == email.lower())).first()
    if account is not None and verify_password(body.password, account.password_hash or ""):
        token = _issue_account_session(session, account)
        session.commit()
        return LoginResponse(token=token)

    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")


@router.get("/me")
def me(user: Annotated[User | SimpleNamespace, Depends(current_user)]) -> CurrentUser:
    return CurrentUser(id=str(getattr(user, _KEY)), email=user.email, role=user.role)
