# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `3030a1b` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Kitchen inventory is a two-part generated application: a FastAPI backend (Python) that exposes sign-up/sign-in/password-reset and kitchen-item CRUD endpoints backed by SQLAlchemy models and Alembic migrations, and a Vite + React 19 single-page frontend whose screens were generated from an approved design and currently run on seeded sample data, with an `openapi-fetch` client generated from the backend's OpenAPI document. The backend defaults to a local SQLite file for easy local startup, while Postgres 16 is the approved production/test database (via docker-compose). Deployment is automated through a GitHub Actions workflow that builds the backend Docker image, pushes it to Google Artifact Registry, builds the frontend, and publishes it to Firebase Hosting.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (matches backend/Dockerfile base image)
- Node.js (for Vite 6 / React 19 / npm, as used by frontend/package.json)
- PostgreSQL 16 (via docker-compose, required for backend's pytest suite per TESTING.md)
- Docker and Docker Compose (to run the Postgres service in docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository and copy .env.example to .env, filling in any required values (no variable contents are committed).
2. Start the database: docker compose up -d db
3. cd backend && pip install -r requirements.txt
4. Run the API locally: uvicorn app.main:app --reload (the app runs Alembic migrations and seeding on startup, so no manual migration step is needed; defaults to a local SQLite file if DATABASE_URL is unset)
5. In a separate shell: cd frontend && npm install
6. Run the frontend: npm run dev (defaults to calling http://localhost:8000 unless VITE_API_BASE_URL is set)
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding on startup. |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `npm run build` | Bundles the frontend for deployment (does not typecheck). |
| frontend preview | `npm run preview` | Serves the production build locally. |
| db up | `docker compose up -d db` | Starts the Postgres 16 container defined in docker-compose.yml. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI spec and regenerates the typed frontend client (src/api/schema.ts) using openapi-typescript. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, requirements, Dockerfile, tests. |
| `backend/app` | Application package: main entrypoint, models, schemas, routers, auth, database setup, seeding. |
| `backend/app/routers` | One router per component (auth, items, password_reset). |
| `backend/alembic` | Alembic migration environment and versioned migration scripts. |
| `backend/tests` | Unit and integration tests (pytest), split into tests/unit and tests/integration. |
| `backend/scripts` | Utility scripts: exporting the OpenAPI spec and a smoke test. |
| `frontend` | Vite + React SPA: source, tests, Playwright e2e config. |
| `frontend/src` | Application source: screens, blocks (UI components), lib (api/brand/icons/ui helpers), generated API client. |
| `frontend/src/screens` | One module per approved screen (SignIn, SignUp, PasswordReset, Inventory, GettingStarted), each paired with a Vitest test. |
| `frontend/src/api` | Generated OpenAPI client and schema types (client.ts, openapi.json, schema.ts) plus hand-written API helpers in src/lib/api.ts. |
| `frontend/e2e` | Playwright end-to-end specs and support fixtures. |
| `.github/workflows` | CI/CD: deploy.yml builds/pushes the backend image and deploys the frontend to Firebase Hosting. |
| `.quorq` | Platform metadata (handoff/project-start state) used by the Quorq SDLC platform, not application code. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every Pydantic model extends ApiModel (app/api_model.py) so JSON fields are camelCase.
- One FastAPI router per architecture component (auth, items, password_reset), included in app/main.py.
- Every declared error response returns an ErrorResponse with a 'message' field, enforced centrally via the HTTPException handler in main.py rather than FastAPI's default {'detail': ...}.
- One SQLAlchemy model class per entity in models.py (User, Account, AccountSession, Item, PasswordResetToken).
- Database schema is managed only through Alembic migrations in backend/alembic/versions/, never via create_all; the app runs migrations on startup (prepare_database in main.py).
- Frontend: one screen module per approved screen under src/screens/, each with a colocated *.test.tsx Vitest test.
- Frontend API calls go only through the generated client in src/api/client.ts (regenerated via npm run gen:api), never raw fetch.
- Session token is stored in localStorage and sent as a bearer token on API calls (src/lib/api.ts).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend unit/integration tests | `pytest` | Runs backend/tests (unit and integration); requires PostgreSQL per TESTING.md, writes JUnit XML to reports/junit/pytest.xml. |
| backend lint | `ruff check .` | Lints the backend codebase per backend/ruff.toml. |
| backend format | `ruff format .` | Formats the backend codebase. |
| frontend unit tests | `npm test` | Runs Vitest component tests under src/, with coverage and JUnit reporting configured in vite.config.ts. |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app; gates development builds. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit (not run as part of the build). |
| frontend e2e | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e; builds/serves the app and boots the backend locally unless E2E_BASE_URL is set. Run npm run test:e2e:install first to fetch the browser. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an alembic.ini missing error. | Ensure alembic.ini and the alembic/ directory sit beside backend/app (they are copied into the Docker image); restore them if removed. |
| Frontend calls to the API are blocked by CORS. | Set the ALLOWED_ORIGINS environment variable (comma-separated) on the backend to include the frontend's origin; otherwise only http://localhost:5173 and http://127.0.0.1:5173 are allowed. |
| pytest fails or hangs against the default SQLite database. | Point DATABASE_URL at a running PostgreSQL 16 instance (e.g. via docker compose up -d db) as described in TESTING.md; the integration suite expects Postgres. |
| Playwright e2e tests fail to launch Chromium. | Run npm run test:e2e:install once to fetch the Chromium browser before npm run test:e2e. |
| Sessions unexpectedly treated as signed out. | Sessions expire after 30 days (SESSION_LIFETIME) or after SESSION_INACTIVITY_MINUTES (default 30) of inactivity; sign in again to get a fresh token. |
<!-- sdlc:auto:end troubleshooting -->
