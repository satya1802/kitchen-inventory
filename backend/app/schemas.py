"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from pydantic import EmailStr, Field

from app.api_model import ApiModel

# AC-003: the stated minimum requirement for a sign-up password.
PASSWORD_MIN_LENGTH = 8


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class ErrorResponse(ApiModel):
    """The body of every error response a route declares."""

    message: str


class SignupRequest(ApiModel):
    """Body of POST /auth/signup (AC-001, AC-002, AC-003)."""

    email: EmailStr
    password: str = Field(min_length=PASSWORD_MIN_LENGTH)


class AccountRead(ApiModel):
    """The new account, as returned from sign-up."""

    id: str
    email: str


class SignupResponse(ApiModel):
    """Returned on a successful sign-up: an opaque session token and the new account."""

    token: str
    account: AccountRead


class SigninRequest(ApiModel):
    """Body of POST /auth/signin (AC-005, AC-006)."""

    email: EmailStr
    password: str


class SigninResponse(ApiModel):
    """Returned on a successful sign-in: an opaque session token and the account."""

    token: str
    account: AccountRead


class SignoutResponse(ApiModel):
    """Returned by POST /auth/signout once the current session token has been revoked
    (AC-011, AC-012, AC-013)."""

    message: str


class PasswordResetRequest(ApiModel):
    """Body of POST /auth/password-reset/request (AC-007, AC-008)."""

    email: EmailStr


class PasswordResetRequestResponse(ApiModel):
    """The same generic confirmation whether or not the email is registered (NFR-004)."""

    message: str


class PasswordResetConfirmRequest(ApiModel):
    """Body of POST /auth/password-reset/confirm (AC-009, AC-010)."""

    token: str
    new_password: str = Field(min_length=PASSWORD_MIN_LENGTH)


class PasswordResetConfirmResponse(ApiModel):
    """Returned once the password has been updated with a valid, unexpired, unused token."""

    message: str


class ItemRead(ApiModel):
    """A single kitchen inventory item (US-006): its name and its optional note/category."""

    id: str
    name: str
    note: str | None = None


class ItemListResponse(ApiModel):
    """Body of GET /items (AC-016, AC-017): the signed-in account's items, empty when none."""

    items: list[ItemRead]


class ItemCreateRequest(ApiModel):
    """Body of POST /items (AC-014): add an item to the signed-in account's own inventory."""

    name: str = Field(min_length=1)
    note: str | None = None


class ItemUpdateRequest(ApiModel):
    """Body of PUT /items/{id} (AC-014, AC-015): update the owner's item.

    Both fields are optional so a caller can send only the one it changes. Clearing
    `name` (an empty value) is rejected; clearing `note` is allowed.
    """

    name: str | None = None
    note: str | None = None
