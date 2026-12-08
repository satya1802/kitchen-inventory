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
