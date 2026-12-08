"""The signed-in account's own kitchen inventory (US-006, US-005).

GET /items returns each item's name and its optional note/category, or an empty list
when the account has none yet (AC-016, AC-017). POST, PUT and DELETE add, edit and
remove an item of the signed-in account's own inventory, and never another account's
(AC-014, AC-015).
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import decode_token
from app.database import get_db
from app.errors import ITEM_NAME_REQUIRED, ITEM_NOT_FOUND, NOT_SIGNED_IN
from app.models import Account, AccountSession, Item
from app.routers.auth import SESSION_INACTIVITY_TIMEOUT
from app.schemas import (
    ErrorResponse,
    ItemCreateRequest,
    ItemListResponse,
    ItemRead,
    ItemUpdateRequest,
)

router = APIRouter(prefix="/items", tags=["Items"])

_bearer = HTTPBearer(auto_error=False)


def current_account(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> Account:
    """The signed-in account behind a valid, unexpired, still-active session token
    (AC-016, AC-017, AC-012, AC-013).

    Add `Depends(current_account)` to any route under /items that needs the caller's
    own account rather than a value taken from the request body. A session revoked by
    sign-out (app.routers.auth.revoke_session) no longer has a row to find, and one
    idle longer than SESSION_INACTIVITY_TIMEOUT is treated as signed out even though it
    has not reached its absolute expires_at yet.
    """
    token = credentials.credentials if credentials is not None else None
    account: Account | None = None
    if token:
        now = datetime.now(UTC)
        record = session.scalars(
            select(AccountSession).where(AccountSession.token == token)
        ).first()
        if (
            record is not None
            and record.expires_at > now
            and record.last_active_at + SESSION_INACTIVITY_TIMEOUT > now
        ):
            account = session.get(Account, record.account_id)
            record.last_active_at = now
            session.commit()
        if account is None:
            # Not an opaque session token: maybe the test kit's JWT instead
            # (app.auth.ensure_user mirrors an account for every such user).
            user_id = decode_token(token)
            if user_id is not None:
                account = session.get(Account, user_id)

    if account is None:
        raise HTTPException(NOT_SIGNED_IN.status_code, NOT_SIGNED_IN.message)
    return account


def list_account_items(session: Session, account: Account) -> list[Item]:
    """The account's items, oldest first, empty when it has none yet (AC-016, AC-017)."""
    return list(
        session.scalars(
            select(Item).where(Item.account_id == account.id).order_by(Item.created_at)
        ).all()
    )


async def require_name_present(request: Request) -> None:
    """Reject a POST /items body that omits `name` entirely with a plain 400 before
    FastAPI's own body validation ever runs (AC-026).

    `ItemCreateRequest.name` has no default, so a body that leaves it out fails
    FastAPI's automatic validation with a 422 (`{"detail": [...]}`) before
    `create_item` is even called -- the phone-adapted add form instead needs the
    same plain "name is required" 400 it gets for a name cleared to `""`
    (`ITEM_NAME_REQUIRED`, raised inside `create_item` once the body parses).
    A FastAPI dependency's `HTTPException` takes priority over a sibling body
    parameter's validation error, so declaring this dependency on the route lets a
    missing key short-circuit to 400 while an explicitly empty `""` still reaches
    `ItemCreateRequest`'s own `min_length=1` check and fails with 422, unchanged.
    """
    try:
        raw = await request.json()
    except ValueError:
        return
    if isinstance(raw, dict) and ("name" not in raw or raw["name"] is None):
        raise HTTPException(ITEM_NAME_REQUIRED.status_code, ITEM_NAME_REQUIRED.message)


def find_own_item(session: Session, account: Account, item_id: str) -> Item | None:
    """The item, only when it belongs to `account`; otherwise None (AC-014, AC-015).

    An item that exists but belongs to someone else is treated exactly like one that
    does not exist, so a caller can never use the response to learn whether an id
    belongs to another account.
    """
    return session.scalars(
        select(Item).where(Item.id == item_id, Item.account_id == account.id)
    ).first()


@router.get(
    "",
    responses={
        NOT_SIGNED_IN.status_code: {
            "model": ErrorResponse,
            "description": NOT_SIGNED_IN.message,
        },
    },
)
def list_items(
    account: Annotated[Account, Depends(current_account)],
    session: Annotated[Session, Depends(get_db)],
) -> ItemListResponse:
    items = list_account_items(session, account)
    return ItemListResponse(
        items=[ItemRead(id=item.id, name=item.name, note=item.note) for item in items]
    )


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    responses={
        NOT_SIGNED_IN.status_code: {
            "model": ErrorResponse,
            "description": NOT_SIGNED_IN.message,
        },
    },
)
def create_item(
    payload: ItemCreateRequest,
    account: Annotated[Account, Depends(current_account)],
    session: Annotated[Session, Depends(get_db)],
    _name_guard: Annotated[None, Depends(require_name_present)] = None,
) -> ItemRead:
    """Add an item to the signed-in account's own inventory (AC-014).

    `_name_guard` (app.routers.items.require_name_present) turns a body that omits
    `name` entirely into a 400 before this function is even called; an explicitly
    empty `name` still reaches here only after passing `ItemCreateRequest`'s own
    `min_length=1` check, so the blank/whitespace-only case below only ever sees a
    non-empty string that turns out blank once stripped.
    """
    name = payload.name.strip()
    if not name:
        raise HTTPException(ITEM_NAME_REQUIRED.status_code, ITEM_NAME_REQUIRED.message)

    now = datetime.now(UTC)
    item = Item(
        id=str(uuid4()),
        account_id=account.id,
        name=name,
        note=payload.note,
        created_at=now,
        updated_at=now,
    )
    session.add(item)
    session.commit()
    session.refresh(item)
    return ItemRead(id=item.id, name=item.name, note=item.note)


@router.put(
    "/{item_id}",
    responses={
        NOT_SIGNED_IN.status_code: {
            "model": ErrorResponse,
            "description": NOT_SIGNED_IN.message,
        },
        ITEM_NOT_FOUND.status_code: {
            "model": ErrorResponse,
            "description": ITEM_NOT_FOUND.message,
        },
        ITEM_NAME_REQUIRED.status_code: {
            "model": ErrorResponse,
            "description": ITEM_NAME_REQUIRED.message,
        },
    },
)
def update_item(
    item_id: str,
    payload: ItemUpdateRequest,
    account: Annotated[Account, Depends(current_account)],
    session: Annotated[Session, Depends(get_db)],
) -> ItemRead:
    """Update the name and/or note of one of the signed-in account's own items
    (AC-014, AC-015)."""
    item = find_own_item(session, account, item_id)
    if item is None:
        raise HTTPException(ITEM_NOT_FOUND.status_code, ITEM_NOT_FOUND.message)

    fields_set = payload.model_fields_set
    if "name" in fields_set:
        name = (payload.name or "").strip()
        if not name:
            raise HTTPException(ITEM_NAME_REQUIRED.status_code, ITEM_NAME_REQUIRED.message)
        item.name = name
    if "note" in fields_set:
        note = payload.note
        if note is not None:
            note = note.strip() or None
        item.note = note

    item.updated_at = datetime.now(UTC)
    session.commit()
    session.refresh(item)
    return ItemRead(id=item.id, name=item.name, note=item.note)


@router.delete(
    "/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        NOT_SIGNED_IN.status_code: {
            "model": ErrorResponse,
            "description": NOT_SIGNED_IN.message,
        },
        ITEM_NOT_FOUND.status_code: {
            "model": ErrorResponse,
            "description": ITEM_NOT_FOUND.message,
        },
    },
)
def delete_item(
    item_id: str,
    account: Annotated[Account, Depends(current_account)],
    session: Annotated[Session, Depends(get_db)],
) -> None:
    """Delete one of the signed-in account's own items (AC-014, AC-015)."""
    item = find_own_item(session, account, item_id)
    if item is None:
        raise HTTPException(ITEM_NOT_FOUND.status_code, ITEM_NOT_FOUND.message)

    session.delete(item)
    session.commit()
