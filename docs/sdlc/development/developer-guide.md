# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `b10bd01` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Kitchen Inventory is a generated full-stack app: a Vite + React 19 SPA (frontend/) that implements the approved, reviewed screens (sign up/in, password reset, inventory, getting started), and a FastAPI 0.115 service (backend/) that owns auth, sessions and a kitchen-items API backed by PostgreSQL via SQLAlchemy and Alembic migrations (SQLite by default for local/dev). The frontend was approved against seeded sample data while the backend was generated afterward; the frontend talks to the backend through an openapi-fetch client generated from the backend's own OpenAPI document (src/api/client.ts, src/api/schema.ts). Sessions are opaque bearer tokens issued by /auth/signup and /auth/signin and stored in localStorage; items are scoped per-account and gated behind a session check both in the API (current_account dependency) and in the SPA's route guard.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for npm/Vite/React 19 toolchain)
- Python 3.12 (matches backend/Dockerfile)
- pip
- Docker and Docker Compose (optional, for running PostgreSQL via docker-compose.yml)
- PostgreSQL 16 (only required for running backend tests per TESTING.md; app defaults to SQLite otherwise)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Backend: cd backend && pip install -r requirements.txt
3. Backend: (optional) set DATABASE_URL to point at PostgreSQL; otherwise it defaults to a local sqlite:///./app.db file
4. Backend: start the API with uvicorn app.main:app --reload -- it runs Alembic migrations and seeding on startup
5. Frontend: cd frontend && npm install
6. Frontend: (optional) set VITE_API_BASE_URL to point at the backend if not using the default http://localhost:8000
7. Frontend: npm run dev to start the Vite dev server
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app locally; prepares the database via Alembic and seeds initial data on startup. |
| frontend dev server | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the SPA for deployment (does not typecheck). |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI schema and regenerates the typed frontend API client/schema. |
| docker compose (db) | `docker compose up db` | Starts a local PostgreSQL 16 instance as defined in docker-compose.yml. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/app` | FastAPI application code: entrypoint (main.py), DB engine/session (database.py), SQLAlchemy models, Pydantic schemas, auth helpers, error definitions, and routers/ (auth, items, password_reset). |
| `backend/alembic` | Database migrations; app.main runs these on startup to bring the schema up to date. |
| `backend/tests` | Unit and integration tests (pytest), organized by type and user story. |
| `backend/scripts` | Developer scripts: export_openapi.py (generates the OpenAPI doc) and smoke.py. |
| `frontend/src/screens` | One module per approved screen (SignIn, SignUp, PasswordReset, Inventory, GettingStarted) plus their tests. |
| `frontend/src/blocks` | Reusable composed UI building blocks (forms, lists, tables, page layouts, theme). |
| `frontend/src/lib` | Shared frontend utilities: API base/session token helpers (api.ts), brand tokens, icons, navigation, UI primitives. |
| `frontend/src/api` | Generated OpenAPI-based API client (client.ts, schema.ts) and the exported openapi.json. |
| `frontend/e2e` | Playwright end-to-end specs covering each user story, plus support helpers. |
| `.github/workflows` | CI/CD: deploy.yml builds and pushes the backend image and deploys the frontend to Firebase Hosting via Google Cloud Workload Identity Federation. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend routers are organized one per architecture component/entity (auth, items, password_reset), each owning its own endpoints.
- Every Pydantic schema extends ApiModel, which serializes fields as camelCase for the JSON API.
- All HTTPException error bodies are normalized to {"message": ...} via a global exception handler, never FastAPI's default {"detail": ...}.
- Database schema changes go through Alembic migrations only; the app never uses create_all to modify an existing schema.
- Items and sessions are always scoped to the authenticated account; an item belonging to another account is treated identically to a non-existent one.
- Frontend screens live one-per-file under src/screens with a co-located *.test.tsx; e2e specs live under e2e/ named per user story (e.g. us005-items.spec.ts).
- The frontend API client is generated (npm run gen:api) from the backend's OpenAPI spec, not hand-written fetch calls.
- Session tokens are opaque bearer tokens stored in localStorage and sent as the Authorization header; route access is gated client-side (RequireSession in App.tsx) and server-side (current_account dependency).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests; requires PostgreSQL per TESTING.md. Writes a JUnit report to reports/junit/pytest.xml. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format check | `cd backend && ruff format .` | Formats/checks formatting of backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests beside the components they cover, with coverage and JUnit reporting. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit; not run by build or lint gates but worth keeping green. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the whole frontend app; used as a gate during development. |
| frontend e2e install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser needed by Playwright. |
| frontend e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from e2e/; without E2E_BASE_URL it builds and serves the app and boots the backend locally against it. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start because the database isn't reachable or migrations can't run. | Confirm DATABASE_URL (if set) points to a running PostgreSQL instance, or unset it to fall back to the local SQLite file sqlite:///./app.db; ensure alembic.ini and alembic/ are present beside app/. |
| Frontend calls to the API fail with a CORS error in the browser. | Set ALLOWED_ORIGINS on the backend to include the frontend's origin (defaults to http://localhost:5173 and http://127.0.0.1:5173 for dev). |
| npm run build succeeds but tsc reports type errors later. | build does not typecheck; run npm run typecheck explicitly and fix reported issues before relying on the build as a correctness check. |
| Signed-in screens unexpectedly redirect to Sign in. | The session token may be missing, revoked, or idle past SESSION_INACTIVITY_MINUTES (default 30 min) or past its 30-day absolute expiry; sign in again to obtain a new token. |
| Playwright e2e tests fail to start the backend. | Ensure backend/.venv exists with dependencies installed (pip install -r backend/requirements.txt in that venv), since playwright.config.ts invokes backend/.venv/bin/python directly when E2E_BASE_URL is not set. |
<!-- sdlc:auto:end troubleshooting -->
