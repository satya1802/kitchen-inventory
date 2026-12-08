# Data Model

<!-- sdlc:auto:start entities -->
### accounts

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| email | citext | False | — | False |
| password_hash | text | False | — | False |
| created_at | timestamptz | False | — | False |

### sessions

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| token | text | True | — | False |
| account_id | uuid | False | accounts.id | False |
| created_at | timestamptz | False | — | False |
| last_active_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |

### password_reset_tokens

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| token | text | True | — | False |
| account_id | uuid | False | accounts.id | False |
| expires_at | timestamptz | False | — | False |
| used_at | timestamptz | False | — | True |
| created_at | timestamptz | False | — | False |

### items

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| account_id | uuid | False | accounts.id | False |
| name | text | False | — | False |
| note | text | False | — | True |
| created_at | timestamptz | False | — | False |
| updated_at | timestamptz | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| accounts | items | one-to-many |
| accounts | sessions | one-to-many |
| accounts | password_reset_tokens | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  accounts {
    uuid id PK
    citext email
    text password_hash
    timestamptz created_at
  }
  sessions {
    text token PK
    uuid account_id FK
    timestamptz created_at
    timestamptz last_active_at
    timestamptz expires_at
  }
  password_reset_tokens {
    text token PK
    uuid account_id FK
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
  }
  items {
    uuid id PK
    uuid account_id FK
    text name
    text note
    timestamptz created_at
    timestamptz updated_at
  }
  accounts ||--o{ items : "one-to-many"
  accounts ||--o{ sessions : "one-to-many"
  accounts ||--o{ password_reset_tokens : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
