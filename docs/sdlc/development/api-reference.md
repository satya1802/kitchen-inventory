# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:203` | — |
| GET | /auth/me | me | `backend/app/auth.py:219` | — |
| POST | /auth/password-reset/confirm | confirm_password_reset | `backend/app/routers/password_reset.py:78` | — |
| POST | /auth/password-reset/request | request_password_reset | `backend/app/routers/password_reset.py:65` | — |
| POST | /auth/signin | signin | `backend/app/routers/auth.py:111` | AC-005, AC-006, NFR-004: one generic failure for a wrong email or a wrong password. |
| POST | /auth/signout | signout | `backend/app/routers/auth.py:140` | — |
| POST | /auth/signup | signup | `backend/app/routers/auth.py:86` | — |
| GET | /health | health | `backend/app/main.py:106` | Liveness probe, and the only route here that is not a stub. |
| GET | /items | list_items | `backend/app/routers/items.py:119` | — |
| POST | /items | create_item | `backend/app/routers/items.py:138` | — |
| DELETE | /items/{item_id} | delete_item | `backend/app/routers/items.py:228` | — |
| PUT | /items/{item_id} | update_item | `backend/app/routers/items.py:181` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /items/{id}
- PUT /items/{id}

**Code only:**

- DELETE /items/{item_id}
- GET /auth/me
- POST /auth/login
- PUT /items/{item_id}
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `b10bd01`
<!-- sdlc:auto:end source -->
