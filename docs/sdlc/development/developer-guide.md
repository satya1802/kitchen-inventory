# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `6077fc6` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Kitchen inventory is a two-part generated application: a FastAPI backend (Python 3.12, SQLAlchemy, Alembic) exposing authentication, password-reset and kitchen-item endpoints, and a React 19 + Vite single-page frontend whose approved screens currently run on seeded sample data rather than being wired to the live API. The backend defaults to a local SQLite file so it runs with no extra setup, while PostgreSQL 16 is the approved/production database (started locally via the provided docker-compose.yml). The backend applies its schema through Alembic migrations on startup and seeds initial users via app/seed.py; routes follow a one-router-per-component, one-route-per-endpoint convention, with every response modeled as camelCase JSON via a shared ApiModel base and errors returned as a consistent {message} body.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (matches backend/Dockerfile base image)
- Node.js and npm (for the Vite/React 19 frontend)
- Docker and Docker Compose (optional, to run PostgreSQL 16 via docker-compose.yml)
- PostgreSQL 16 (required for the backend's pytest suite per README/TESTING.md; SQLite is used by default for local dev)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Backend: cd backend && pip install -r requirements.txt
3. (Optional, for Postgres instead of the SQLite default) from the repo root: docker compose up -d db, then set DATABASE_URL to point at that database before starting the backend.
4. Start the backend: uvicorn app.main:app --reload (this runs Alembic migrations and seeds initial data on startup, per app/main.py's lifespan).
5. Frontend: cd frontend && npm install
6. Start the frontend: npm run dev (defaults to calling the API at http://localhost:8000 unless VITE_API_BASE_URL is set, per frontend/src/lib/api.ts).
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app locally with auto-reload; applies Alembic migrations and seeds users on startup. |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the frontend for deployment (does not typecheck). |
| db up | `docker compose up -d db` | Starts the PostgreSQL 16 container defined in docker-compose.yml. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/app` | FastAPI application code: main.py entrypoint, routers/, models.py, schemas.py, auth.py, database.py, seed.py, errors.py, api_model.py. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts that define the database schema. |
| `backend/tests` | Pytest unit and integration tests for auth, password reset, and items. |
| `backend/scripts` | Utility scripts: export_openapi.py (generates the OpenAPI spec consumed by the frontend) and smoke.py. |
| `frontend/src/screens` | One module per approved screen (SignIn, SignUp, PasswordReset, Inventory, GettingStarted). |
| `frontend/src/blocks` | Reusable UI composition blocks (forms, tables, lists, page layouts) the screens are built from. |
| `frontend/src/lib` | Shared frontend utilities: API base/session-token helpers (api.ts), UI primitives (ui.tsx), icons, brand tokens, navigation helpers. |
| `frontend/src/api` | Generated OpenAPI client and schema (openapi.json, schema.ts, client.ts) produced by npm run gen:api. |
| `frontend/e2e` | Playwright end-to-end acceptance specs. |
| `.github/workflows` | CI/CD: deploy.yml builds/pushes the backend image to Artifact Registry and deploys the frontend to Firebase Hosting on Google Cloud. |
| `.quorq` | Quorq AI SDLC platform metadata (handoff/project-start records). |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every API schema inherits ApiModel so JSON fields are camelCase (backend/app/api_model.py).
- One router per architecture component (auth, items, password_reset), one route per declared endpoint (backend/app/routers/).
- Errors are always raised as HTTPException and converted by a global handler into {"message": ...} bodies, never FastAPI's default {"detail": ...} (backend/app/main.py).
- Database schema changes go through Alembic migrations only; the app never uses create_all (backend/app/database.py, main.py prepare_database()).
- Session auth uses opaque bearer tokens stored in the sessions table and sent via Authorization header; the frontend persists the token in localStorage (frontend/src/lib/api.ts).
- Frontend screens live one-per-file under src/screens/, composed from the shared blocks/ vocabulary and ui.tsx/icons.tsx primitives.
- Frontend and backend tests are colocated with the code they cover (backend/tests/unit, backend/tests/integration; frontend *.test.tsx beside components; frontend/e2e for Playwright specs).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests (requires PostgreSQL per TESTING.md); writes JUnit XML to reports/junit/pytest.xml. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format | `cd backend && ruff format .` | Formats the backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests with coverage/JUnit reporting. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the frontend source. |
| frontend e2e | `cd frontend && npm run test:e2e` | Runs Playwright acceptance specs from e2e/; builds/serves the frontend and boots the backend unless E2E_BASE_URL is set. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Frontend calls to the API fail with a CORS error in the browser console. | Set the backend's ALLOWED_ORIGINS environment variable to include the frontend's origin (defaults to http://localhost:5173 / http://127.0.0.1:5173 in dev, per backend/app/main.py). |
| `pytest` fails or cannot connect to a database. | The backend test suite requires PostgreSQL (see TESTING.md); start one (e.g. docker compose up -d db) and point DATABASE_URL at it before running pytest. |
| Backend fails to start with an error about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (they are copied explicitly in backend/Dockerfile); don't remove them from the image or working directory. |
| Frontend screens show seeded/sample data instead of real backend data. | This is expected per frontend/README.md: the approved screens were generated against seeded sample data and are not yet wired to the backend endpoints. |
<!-- sdlc:auto:end troubleshooting -->
