"""Error codes the API's routes declare.

One constant per error a route can return, pairing the HTTP status with a short,
user-facing message. Routes import these to declare the error in their OpenAPI
responses; the handler that is written later raises them with `HTTPException`.
"""

from dataclasses import dataclass

from fastapi import status


@dataclass(frozen=True)
class ErrorCode:
    """A fixed HTTP status and message an endpoint can return."""

    status_code: int
    message: str


# POST /auth/signup (AC-002): the email already has an account.
EMAIL_ALREADY_IN_USE = ErrorCode(
    status.HTTP_409_CONFLICT,
    "An account with this email address already exists.",
)

# POST /auth/signin (AC-006, NFR-004): the email or password did not match an account.
# The message never says which field was wrong.
INVALID_CREDENTIALS = ErrorCode(
    status.HTTP_401_UNAUTHORIZED,
    "The email or password is incorrect.",
)

# POST /auth/password-reset/confirm (AC-010, NFR-003): the token is missing, already used,
# or expired, so it can no longer set a new password.
INVALID_OR_EXPIRED_RESET_TOKEN = ErrorCode(
    status.HTTP_400_BAD_REQUEST,
    "This reset link has expired or already been used. Please request a new one.",
)

# GET /items (AC-016, AC-017): no valid session token was sent, so the inventory cannot
# be shown.
NOT_SIGNED_IN = ErrorCode(
    status.HTTP_401_UNAUTHORIZED,
    "Sign in to view your inventory.",
)

# PUT /items/{id}, DELETE /items/{id} (AC-015): the item does not exist, or belongs to
# another account, so it can never be read, edited or deleted. The same response either
# way, so one account can never use it to learn whether an id belongs to someone else.
ITEM_NOT_FOUND = ErrorCode(
    status.HTTP_404_NOT_FOUND,
    "Item not found.",
)

# PUT /items/{id} (AC-014): clearing the name is rejected; only the note may be cleared.
ITEM_NAME_REQUIRED = ErrorCode(
    status.HTTP_400_BAD_REQUEST,
    "Item name cannot be empty.",
)
