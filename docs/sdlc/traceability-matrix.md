# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign up for a personal account | US-001 | 1 | POST /auth/signup, accounts, api, db, sessions | backend/alembic/versions/0002_accounts_and_sessions.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py, backend/app/routers/auth.py +30 more | ab7e164 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | 6077fc68a7cd |
| US-002 | EPIC-001 | Sign in to my account | US-002 | 1 | POST /auth/signin, accounts, api, db, sessions | backend/app/errors.py, backend/app/routers/auth.py, backend/app/schemas.py, backend/tests/integration/test_auth.py, backend/tests/unit/test_signin.py +4 more | f1e22fe | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | 6077fc68a7cd |
| US-003 | EPIC-001 | Reset a forgotten password | US-003, US-003-T1, US-003-T2, US-003-T3, US-003-T4 | 1 | POST /auth/password-reset/confirm, POST /auth/password-reset/request, accounts, api, db, password_reset_tokens, smtp | backend/alembic/versions/0003_password_reset_tokens.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py, backend/app/routers/password_reset.py +7 more | 317dbd0 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | 6077fc68a7cd |
| US-004 | EPIC-001 | Sign out and session security | US-004 | 2 | POST /auth/signout, api, db, sessions | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-005 | EPIC-001 | Keep each account's inventory private | US-005 | 2 | DELETE /items/{id}, GET /items, POST /items, PUT /items/{id}, accounts, api, db, items | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-006 | EPIC-002 | View the kitchen inventory list | US-006 | 1 | GET /items, api, db, items | backend/alembic/versions/0004_items.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py, backend/app/routers/items.py +7 more | a66c9e7 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | 6077fc68a7cd |
| US-007 | EPIC-002 | Add a pantry item | US-007 | 2 | POST /items, api, db, items | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-008 | EPIC-002 | Edit a pantry item | US-008 | 2 | PUT /items/{id}, api, db, items | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-002 | Remove a pantry item | US-009 | 2 | DELETE /items/{id}, api, db, items | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-003 | Use the app comfortably in a phone browser | US-010 | 3 | web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-011 | EPIC-003 | Read getting-started usage notes | US-011 | 2 | web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-003 | Use the product free of charge | US-012 | 3 | web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
<!-- sdlc:auto:end matrix -->
