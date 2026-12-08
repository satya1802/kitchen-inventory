# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `bc1c68b` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Kitchen inventory is a two-part generated application: a FastAPI backend and a Vite + React 19 single-page frontend, built by the Quorq AI SDLC platform. The frontend represents an approved, reviewed app design and currently runs entirely on seeded sample data in the browser. The backend was generated without an approved architecture yet, so it only exposes a health check, a login endpoint and a 'who am I' endpoint (backend/app/auth.py); any other route is a typed stub returning a placeholder until real handlers are implemented. The backend uses SQLAlchemy models migrated with Alembic, defaults to a local SQLite file for easy startup, and switches to PostgreSQL via DATABASE_URL for tests and deployment.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the frontend tooling: Vite 6, Vitest, Playwright)
- Python 3.12 (matches backend/Dockerfile)
- pip
- Docker and docker-compose (to run the PostgreSQL 16 database used for backend tests)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Copy .env.example to .env and fill in any required values
3. cd backend && pip install -r requirements.txt
4. (optional, for PostgreSQL-backed runs/tests) docker compose up -d db
5. cd frontend && npm install
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app locally with auto-reload; applies Alembic migrations and seeds users on startup (app/main.py lifespan). |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA, which by default points at http://localhost:8000 for the API (frontend/src/lib/api.ts). |
| frontend build | `cd frontend && npm run build` | Bundles the frontend app with Vite (does not typecheck). |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI spec and regenerates the typed frontend API client/schema (src/api/schema.ts). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests, and scripts. |
| `backend/app` | Application package: entrypoint (main.py), database setup, SQLAlchemy models, Pydantic schemas, auth, and routers. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts that define the database schema. |
| `backend/tests` | Pytest unit and integration tests (e.g. auth, health checks). |
| `backend/scripts` | Developer scripts: exporting the OpenAPI spec and a smoke test. |
| `frontend` | Vite + React 19 SPA: approved screens, API client, and tests. |
| `frontend/src` | Application source: blocks (UI building blocks), lib (api, ui, icons, navigation), API client/schema, and entrypoint. |
| `frontend/e2e` | Playwright end-to-end acceptance tests. |
| `.devcontainer` | Dev container configuration for a consistent local development environment. |
| `.quorq` | Platform metadata (handoff.json) used by the Quorq SDLC platform. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Pydantic schemas extend a shared ApiModel base so API JSON uses camelCase field names (backend/app/schemas.py, api_model.py).
- One FastAPI router per architecture component that owns endpoints (backend/app/routers/).
- Unimplemented routes are generated as typed stubs returning StubResponse rather than raising, so the service and its OpenAPI doc stay complete during development.
- Database schema changes go through Alembic migrations only; the app never uses create_all to modify an existing schema.
- Backend session handling is request-scoped via a get_db dependency that always closes the session (backend/app/database.py).
- Frontend components and their Vitest tests live beside each other; Playwright specs live separately under e2e/.
- Frontend API calls go exclusively through the generated client in src/api/client.ts, never raw fetch.
- CORS allowed origins are driven by the ALLOWED_ORIGINS environment variable, defaulting to the local Vite dev server origins.
- Linting/formatting: ESLint + Prettier on the frontend, ruff (check and format) on the backend.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests (see TESTING.md; requires PostgreSQL for full integration tests). Writes a JUnit report to reports/junit/pytest.xml. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests with coverage, producing a JUnit report under reports/junit/vitest.xml. |
| frontend e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from e2e/; boots the backend and a built frontend locally unless E2E_BASE_URL is set. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the whole frontend app; this gate must stay green. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit; not enforced by the build but worth fixing. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with 'alembic.ini is missing beside app/' | Ensure alembic.ini and the alembic/ directory are present next to backend/app (the Dockerfile copies both into the image); restore them if removed. |
| Frontend calls to the API are blocked by CORS in the browser | Set the ALLOWED_ORIGINS environment variable (comma-separated) to include the frontend's origin; in development the backend already allows http://localhost:5173 and http://127.0.0.1:5173 by default. |
| pytest fails or integration tests error against the database | Run the PostgreSQL service first with 'docker compose up -d db' and set DATABASE_URL accordingly; see TESTING.md for details. |
| Playwright tests fail because no browser is installed | Run 'npm run test:e2e:install' once to fetch the Chromium browser before running 'npm run test:e2e'. |
| npm run build succeeds but tsc reports type errors | Run 'npm run typecheck' to see and fix the errors; the build step itself does not typecheck. |
<!-- sdlc:auto:end troubleshooting -->
