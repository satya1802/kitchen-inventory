# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:summary

Kitchen Inventory is a free, lightweight personal web app for a single private pantry list per account, built on an approved three-tier stack with session-based auth via opaque bearer tokens.

Each user signs up with email/password and manages one private list of items (name + optional note/category) on a responsive page. Built exactly on the approved stack: React 19 SPA on Firebase Hosting, FastAPI 0.115 API in one Docker container on a Compute Engine VM, Cloud SQL for PostgreSQL 16, all in the client's Google Cloud project. Auth uses server-side sessions with an opaque bearer token because the SPA and API are served from different origins. Sign-up and password reset send email via the approved SMTP server. Every inventory row is scoped to its owning account for strict privacy. Architecture status: approved, version 1.

### ARCH-COMP-WEB · approved · source: architecture:components:web

React 19 SPA delivers the responsive UI for auth and inventory management, holding the session token client-side.

Responsive single-page UI for sign-up, sign-in, password reset, and viewing/adding/editing/removing inventory items. Stores the opaque session token and sends it as Authorization: Bearer on every API call. Reads the API base URL from VITE_API_BASE_URL.

### ARCH-COMP-API · approved · source: architecture:components:api

FastAPI 0.115 backend serves all auth and inventory REST endpoints, enforcing password hashing and per-account data isolation.

Serves account sign-up/sign-in/sign-out, password-reset request and completion, opaque session issuance/validation/revocation, and per-account inventory CRUD. Hashes passwords, enforces per-account data isolation, and sends reset/sign-up emails via SMTP.

### ARCH-COMP-DB · approved · source: architecture:components:db

PostgreSQL 16 on Cloud SQL durably stores accounts, sessions, reset tokens, and items with FK-enforced account ownership.

Durable storage for accounts, hashed passwords, session tokens, password-reset tokens, and inventory items, with foreign keys enforcing that each item and session belongs to exactly one account.

### ARCH-COMP-SMTP · approved · source: architecture:components:smtp

An external SaaS SMTP mailbox is the sole outbound email relay, used only for password-reset links and sign-up confirmation.

Outbound email relay for the password-reset link and sign-up confirmation; the only outbound messaging the product needs.

### ARCH-PATH-SIGNUP · approved · source: architecture:critical_paths:signup

Sign-up flow validates and hashes credentials, creates the account, and returns an opaque session token so the new user starts with an empty inventory.

A new user submits email and password. The API validates the email format and password strength, rejects a duplicate email, hashes the password, creates the account, issues an opaque session token, and returns it in the response body for the SPA to store.

**Related:** ARCH-COMP-WEB, ARCH-COMP-API, ARCH-COMP-DB

### ARCH-PATH-RESET · approved · source: architecture:critical_paths:reset

Password reset uses a single-use, time-limited token emailed via SMTP, with a uniform confirmation response regardless of whether the email is registered.

The user requests a reset for an email. The API always returns the same confirmation. If the email is registered, it stores a single-use, time-limited reset token and emails a link. Following a valid link with a new password updates the hash and invalidates the token.

**Related:** ARCH-COMP-API, ARCH-COMP-DB, ARCH-COMP-SMTP

### ARCH-PATH-INVENTORY · approved · source: architecture:critical_paths:inventory

Every inventory call is scoped by the bearer token's resolved account_id so accounts cannot see or modify each other's items.

Every inventory call carries the bearer token. The API resolves the session to an account and scopes all reads and writes to that account_id, so no account can see or change another's items. Adding an item requires a non-empty name.

**Related:** ARCH-COMP-WEB, ARCH-COMP-API, ARCH-COMP-DB

### ARCH-DATA-MODEL · approved · source: architecture:entities

Four entities back the system: accounts, sessions, password_reset_tokens, and items, all keyed to a single owning account.

accounts: id, email, password_hash, created_at. sessions: token, account_id, created_at, last_active_at, expires_at. password_reset_tokens: token, account_id, expires_at, used_at, created_at. items: id, account_id, name, note, created_at, updated_at.

**Related:** ARCH-COMP-DB

### ARCH-API-AUTH · approved · source: architecture:endpoints:auth

Auth endpoints cover sign-up, sign-in, sign-out, and the two-step password reset, each with defined validation and error behavior.

POST /auth/signup - creates an account with email/password; rejects duplicate, malformed email, or weak password; returns an opaque session token on success. POST /auth/signin - signs in; on mismatch returns a generic message that does not reveal which field was wrong. POST /auth/signout - revokes the current session token server-side so it can no longer reach any inventory. POST /auth/password-reset/request - always returns the same confirmation whether or not the email is registered. POST /auth/password-reset/confirm - sets a new password using a valid, unexpired, unused reset token and marks the token used.

**Related:** ARCH-PATH-SIGNUP, ARCH-PATH-RESET, ARCH-COMP-API

### ARCH-API-ITEMS · approved · source: architecture:endpoints:items

Items endpoints provide per-account CRUD for inventory, with name required on create and protected on update.

GET /items - lists the signed-in account's items with name and optional note; empty list when none. POST /items - adds an item with a required name and optional note to the signed-in account. PUT /items/{id} - updates name and/or note; clearing name is rejected, clearing note is allowed; only the owner's item is affected. DELETE /items/{id} - deletes one of the signed-in account's items.

**Related:** ARCH-PATH-INVENTORY, ARCH-COMP-API

### ARCH-DEPLOY-TOPOLOGY · approved · source: architecture:deployment_nodes

Deployment spans Firebase Hosting, a single-container Compute Engine VM, Cloud SQL, Secret Manager, Artifact Registry, and an external SMTP mailbox.

Web App: Firebase Hosting, React 19 static SPA build. API Container: Compute Engine VM running a single Docker container, FastAPI 0.115 on Python 3.12 via Uvicorn. Database: Cloud SQL for PostgreSQL 16. Secrets: Secret Manager (managed). Image Registry: Artifact Registry (Docker images). SMTP Mailbox: external SMTP server (SaaS, managed).

**Related:** ARCH-COMP-WEB, ARCH-COMP-API, ARCH-COMP-DB, ARCH-COMP-SMTP

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decisions:frontend

React 19 was chosen over Vue/Svelte to deliver a small set of responsive screens as a static SPA.

Delivers the small set of responsive screens (list, add, edit, sign-in, reset) as a static SPA on Firebase Hosting, storing the opaque session token and sending it as a bearer header. Alternatives considered: Vue, Svelte.

**Related:** ARCH-COMP-WEB

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decisions:backend

FastAPI 0.115 was chosen over Flask/Django to keep the API small, well-validated, and cheap to run.

Covers sign-up, sign-in, reset, session validation and per-account inventory CRUD with little code and clear request validation, keeping a free personal tool cheap to run. Alternatives considered: Flask, Django.

**Related:** ARCH-COMP-API

### ARCH-TECH-DATABASE · approved · source: architecture:technology_decisions:database

PostgreSQL 16 was chosen over MySQL/SQLite for its foreign-key enforcement of per-account isolation, hosted on Cloud SQL.

Stores accounts, hashed passwords, sessions, reset tokens and items with foreign keys that enforce strict per-account isolation, hosted on Cloud SQL for PostgreSQL. Alternatives considered: MySQL, SQLite.

**Related:** ARCH-COMP-DB, ARCH-DATA-MODEL

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decisions:cloud

Google Cloud was chosen over Azure/on-prem, hosting the container, database, SPA, and secrets all in the client's own project.

Hosts the container on Compute Engine, the database on Cloud SQL, the SPA on Firebase Hosting and secrets in Secret Manager, all in the client's own project. Alternatives considered: Azure, On-prem.

**Related:** ARCH-COMP-API, ARCH-COMP-DB, ARCH-COMP-WEB, ARCH-DEPLOY-TOPOLOGY
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web | React Web App | React 19 | Responsive single-page UI for sign-up, sign-in, password reset, and viewing/adding/editing/removing inventory items; stores the opaque session token and sends it as Authorization: Bearer on every API call; reads the API base URL from VITE_API_BASE_URL. | api |
| api | FastAPI Backend | FastAPI 0.115 | Serves the REST API: account sign-up/sign-in/sign-out, password-reset request and completion, opaque session issuance/validation/revocation, and per-account inventory CRUD. Hashes passwords, enforces per-account data isolation, and sends reset/sign-up emails via SMTP. | db, smtp |
| db | PostgreSQL Database | PostgreSQL 16 | Durable storage for accounts, hashed passwords, session tokens, password-reset tokens, and inventory items, with foreign keys enforcing that each item and session belongs to exactly one account. | — |
| smtp | SMTP Email Service | SMTP server (SaaS mailbox) | Outbound email relay for the password-reset link and sign-up confirmation; the only outbound messaging the product needs. | — |

```mermaid
graph TD
  c_web["React Web App"]
  c_api["FastAPI Backend"]
  c_db["PostgreSQL Database"]
  c_smtp["SMTP Email Service"]
  c_web --> c_api
  c_api --> c_db
  c_api --> c_smtp
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Sign up and start an empty inventory

A new user submits email and password. The API validates the email format and password strength, rejects a duplicate email, hashes the password, creates the account, issues an opaque session token, and returns it in the response body for the SPA to store.

- **Components:** web, api, db
- **Modules:** auth_router, auth_service, password_hasher, session_service, account_repo
- **Key functions:** signup(email, password), validate_password_strength(password), hash_password(password), create_session(account_id)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as FastAPI
  participant D as PostgreSQL
  U->>A: POST /auth/signup email and password
  A->>A: validate email and password strength
  A->>D: find account by email
  D-->>A: none found
  A->>A: hash password
  A->>D: insert account
  A->>D: insert session token
  A-->>U: 201 token and account
  U->>U: store token for Authorization header
```

### Reset a forgotten password

The user requests a reset for an email. The API always returns the same confirmation. If the email is registered, it stores a single-use, time-limited reset token and emails a link. Following a valid link with a new password updates the hash and invalidates the token.

- **Components:** web, api, db, smtp
- **Modules:** auth_router, reset_service, token_service, email_service, account_repo
- **Key functions:** request_reset(email), create_reset_token(account_id), send_reset_email(email, token), complete_reset(token, new_password)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as FastAPI
  participant D as PostgreSQL
  participant M as SMTP
  U->>A: POST /auth/password-reset/request email
  A->>D: find account by email
  alt account exists
    A->>D: insert single-use reset token with expiry
    A->>M: send reset link
  end
  A-->>U: 200 same confirmation regardless
  U->>A: POST /auth/password-reset/confirm token and new password
  A->>D: load token if unused and unexpired
  A->>A: hash new password
  A->>D: update password and mark token used
  A-->>U: 200 password updated
```

### View and add inventory items privately

Every inventory call carries the bearer token. The API resolves the session to an account and scopes all reads and writes to that account_id, so no account can see or change another's items. Adding an item requires a non-empty name.

- **Components:** web, api, db
- **Modules:** inventory_router, session_dependency, inventory_service, item_repo
- **Key functions:** require_session(authorization), list_items(account_id), add_item(account_id, name, note)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as FastAPI
  participant D as PostgreSQL
  U->>A: GET /items with Authorization Bearer token
  A->>D: load session and expiry by token
  D-->>A: account_id
  A->>D: select items where account_id matches
  D-->>A: owner items only
  A-->>U: 200 item list
  U->>A: POST /items name and optional note
  A->>A: reject if name empty
  A->>D: insert item with account_id
  A-->>U: 201 created item
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web App | Firebase Hosting | React 19 static SPA build | CDN-served static assets | dev |
| API Container | Compute Engine VM (single Docker container) | FastAPI 0.115 on Python 3.12 via Uvicorn | single small VM instance | dev |
| Database | Cloud SQL for PostgreSQL | PostgreSQL 16 | single small instance with automated backups | dev |
| Secrets | Secret Manager | managed | n/a | dev |
| Image Registry | Artifact Registry | Docker images | n/a | dev |
| SMTP Mailbox | External SMTP server (SaaS) | managed | n/a | dev |

| Source | Target | Protocol |
|---|---|---|
| Web App | API Container | HTTPS |
| API Container | Database | Cloud SQL connector over TLS |
| API Container | Secrets | HTTPS |
| API Container | SMTP Mailbox | SMTP over TLS |
| API Container | Image Registry | HTTPS pull |

```mermaid
graph LR
  n_Web_App["Web App<br/>Firebase Hosting"]
  n_API_Container["API Container<br/>Compute Engine VM (single Docker container)"]
  n_Database["Database<br/>Cloud SQL for PostgreSQL"]
  n_Secrets["Secrets<br/>Secret Manager"]
  n_Image_Registry["Image Registry<br/>Artifact Registry"]
  n_SMTP_Mailbox["SMTP Mailbox<br/>External SMTP server (SaaS)"]
  n_Web_App -->|"HTTPS"| n_API_Container
  n_API_Container -->|"Cloud SQL connector over TLS"| n_Database
  n_API_Container -->|"HTTPS"| n_Secrets
  n_API_Container -->|"SMTP over TLS"| n_SMTP_Mailbox
  n_API_Container -->|"HTTPS pull"| n_Image_Registry
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | Google Cloud | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
