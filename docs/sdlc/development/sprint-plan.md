# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Account creation, sign-in, password reset, and first view of a private inventory list

Capacity: 20 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign up for a personal account | 5 | backend-agent | — |
| US-002 | Story | Sign in to my account | 3 | backend-agent | US-001 |
| US-003 | Story | Reset a forgotten password | 8 | backend-agent | US-001 |
| ↳ US-003-T1 | Task | Add password_reset_tokens schema and migration | — | backend-agent | — |
| ↳ US-003-T2 | Task | Implement password-reset request endpoint with SMTP email send | — | backend-agent | — |
| ↳ US-003-T3 | Task | Implement password-reset confirm endpoint with expiry/single-use enforcement | — | backend-agent | — |
| ↳ US-003-T4 | Task | Add tests covering expired and already-used reset tokens | — | qa-agent | — |
| US-006 | Story | View the kitchen inventory list | 3 | backend-agent | US-002 |

## Sprint 2: Sprint 2

Full item CRUD, session sign-out, private-data enforcement, and getting-started guidance

Capacity: 20 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | Sign out and session security | 5 | backend-agent | US-002 |
| US-005 | Story | Keep each account's inventory private | 3 | security-agent | US-002, US-006, US-007, US-008, US-009 |
| US-007 | Story | Add a pantry item | 3 | backend-agent | US-002 |
| US-008 | Story | Edit a pantry item | 3 | backend-agent | US-007 |
| US-009 | Story | Remove a pantry item | 2 | backend-agent | US-007 |
| US-011 | Story | Read getting-started usage notes | 2 | frontend-agent | US-006 |

## Sprint 3: Sprint 3

Responsive layout polish across screen sizes and confirmation the app is fully free to use

Capacity: 20 points · Committed: 6

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-010 | Story | Use the app comfortably in a phone browser | 5 | frontend-agent | US-006, US-007, US-008, US-009 |
| US-012 | Story | Use the product free of charge | 1 | qa-agent | US-001 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
