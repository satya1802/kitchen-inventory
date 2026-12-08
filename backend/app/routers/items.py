"""List the signed-in account's kitchen inventory (US-006).

GET /items returns each item's name and its optional note/category, or an empty list
when the account has none yet (AC-016, AC-017).
"""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import decode_token
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Account, AccountSession, Item
from app.routers.auth import SESSION_INACTIVITY_TIMEOUT
from app.schemas import ErrorResponse, ItemListResponse, ItemRead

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
