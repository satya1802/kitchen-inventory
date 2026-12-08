# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `4425747` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Kitchen Inventory is a two-part generated application: a FastAPI 0.115 backend (Python, SQLAlchemy, Alembic, PostgreSQL/SQLite) implementing sign-up/sign-in/sign-out, password reset, and a per-account items (kitchen inventory) API, and a React 19 + Vite SPA frontend whose screens were generated from an approved design and currently run on seeded sample data rather than being wired to the backend. The backend applies its Alembic migrations and seeds initial users on startup, exposes a `/health` check, and returns typed camelCase JSON (via a shared ApiModel base) from every route. The frontend uses React Router, react-hook-form/zod, TanStack Table, and an openapi-fetch client generated from the backend's OpenAPI document.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (matches backend/Dockerfile)
- pip
- Node.js with npm (for the frontend, Vite 6 / React 19 toolchain)
- PostgreSQL 16 (required for backend tests and production; see TESTING.md and docker-compose.yml). SQLite is used by default for local dev.
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Backend: cd backend
3. Create and activate a virtual environment, then install dependencies: pip install -r requirements.txt
4. (Optional, for Postgres-based dev/tests) from the repo root run: docker-compose up -d db
5. Copy backend/.env.example to backend/.env and adjust values as needed (e.g. DATABASE_URL, ALLOWED_ORIGINS) before running against anything other than the SQLite default.
6. Start the backend: uvicorn app.main:app --reload (this runs Alembic migrations and seeds users automatically on startup).
7. Frontend: cd frontend
8. Install dependencies: npm install
9. Start the dev server: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Runs the FastAPI app (from backend/), applying migrations and seeding on startup, defaulting to a local SQLite DB. |
| frontend dev | `npm run dev` | Starts the Vite dev server for the React SPA (from frontend/). |
| frontend build | `npm run build` | Bundles the frontend with Vite; does not run typechecking. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit over the frontend source. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI spec and regenerates the typed frontend API client/schema (requires the backend venv at backend/.venv). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/app` | FastAPI app: entrypoint (main.py), DB engine/session (database.py), SQLAlchemy models, Pydantic schemas, routers (auth, items, password_reset), auth helpers, error definitions, seeding. |
| `backend/alembic` | Alembic migration environment and versioned schema migrations (users/accounts/sessions/items/password reset tokens). |
| `backend/tests` | Pytest unit and integration tests, including user-story-named tests (e.g. test_us001_signup.py). |
| `backend/scripts` | Utility scripts: exporting the OpenAPI spec and a smoke test. |
| `frontend/src/screens` | One module per approved screen (SignIn, SignUp, PasswordReset, Inventory, GettingStarted), each with a colocated test. |
| `frontend/src/blocks` | Reusable generated UI building blocks (forms, lists, tables, page composition, theming). |
| `frontend/src/lib` | App-level helpers: API base URL/session token handling (api.ts), brand tokens, icons, navigation, UI primitives. |
| `frontend/src/api` | Generated OpenAPI client and typed schema (openapi.json, schema.ts, client.ts) produced by npm run gen:api. |
| `frontend/e2e` | Playwright end-to-end acceptance specs and support fixtures. |
| `.github/workflows` | CI/CD: deploy.yml builds the backend image, builds and deploys the frontend to Firebase Hosting via Google Cloud Workload Identity Federation. |
| `.devcontainer` | Dev container configuration for the project. |
| `.quorq` | Platform metadata for the Quorq AI SDLC tooling (handoff/project-start records). |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every Pydantic API model extends ApiModel, so JSON request/response bodies use camelCase field names.
- One FastAPI router per architecture component that owns endpoints (app/routers/auth.py, items.py, password_reset.py), included in app/main.py.
- Errors are raised as HTTPException and uniformly rendered as {"message": ...} by a single exception handler, never FastAPI's default {"detail": ...} shape.
- Session auth uses an opaque bearer token (HTTPBearer) resolved to an Account via a dependency (current_account / credentials), not cookies.
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never SQLAlchemy create_all; migrations run automatically at app startup.
- Backend tests are split into tests/unit and tests/integration, with some tests named after user stories (e.g. test_us001_signup.py); JUnit XML is written to reports/junit/ for both backend and frontend test runs.
- Frontend screens live under src/screens/ (one per approved screen) with colocated *.test.tsx files; shared UI vocabulary lives in src/lib/ui.tsx and src/lib/icons.tsx, and brand tokens in src/lib/brand.ts/index.css.
- Frontend currently renders from seeded sample data; the generated API client in src/api/ is the intended integration point, regenerated via npm run gen:api whenever the backend's OpenAPI spec changes.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests from backend/ (requires PostgreSQL configured per TESTING.md); writes JUnit XML to reports/junit/pytest.xml. |
| backend lint | `ruff check .` | Lints the backend Python code. |
| backend format | `ruff format .` | Formats the backend Python code. |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/, with coverage and JUnit XML output. |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright specs from e2e/; boots the backend and a built frontend preview locally unless E2E_BASE_URL is set. |
| install e2e browser | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs. |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app (gate used by the platform during development). |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Frontend requests to the backend fail with a CORS error in the browser. | Set the backend's ALLOWED_ORIGINS environment variable to include the frontend origin (comma-separated); by default only http://localhost:5173 and http://127.0.0.1:5173 are allowed. |
| pytest fails or behaves unexpectedly against the default SQLite setup. | Backend tests are intended to run against PostgreSQL; configure DATABASE_URL and see TESTING.md for the expected setup, e.g. via docker-compose up -d db. |
| Backend fails to start with an error about alembic.ini or migrations being missing. | Ensure alembic.ini and the alembic/ directory are present beside backend/app (they must accompany the app; the Dockerfile copies both into the image). |
| npm run build succeeds but npm run typecheck fails. | The build step does not run tsc; run npm run typecheck separately and fix the reported type errors before treating the app as production-ready. |
| Playwright e2e tests fail to start the backend. | Playwright's webServer expects a Python virtualenv at backend/.venv with dependencies installed; create it and pip install -r requirements.txt there before running npm run test:e2e locally. |
<!-- sdlc:auto:end troubleshooting -->
