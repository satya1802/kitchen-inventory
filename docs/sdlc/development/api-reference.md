# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:163` | — |
| GET | /auth/me | me | `backend/app/auth.py:171` | — |
| POST | /auth/password-reset/confirm | confirm_password_reset | `backend/app/routers/password_reset.py:78` | — |
| POST | /auth/password-reset/request | request_password_reset | `backend/app/routers/password_reset.py:65` | — |
| POST | /auth/signin | signin | `backend/app/routers/auth.py:87` | AC-005, AC-006, NFR-004: one generic failure for a wrong email or a wrong password. |
| POST | /auth/signup | signup | `backend/app/routers/auth.py:62` | — |
| GET | /health | health | `backend/app/main.py:106` | Liveness probe, and the only route here that is not a stub. |
| GET | /items | list_items | `backend/app/routers/items.py:64` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /items/{id}
- POST /auth/signout
- POST /items
- PUT /items/{id}

**Code only:**

- GET /auth/me
- POST /auth/login
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `6077fc6`
<!-- sdlc:auto:end source -->
