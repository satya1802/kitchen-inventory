# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email-and-password account creation, sign-in, password reset, and session security, with each account's kitchen inventory kept strictly private.

Goal: provide standard email-and-password authentication (sign-up, sign-in, reset, sign-out/session expiry) and guarantee that inventory data is never visible or editable across accounts. Assumes standard email-and-password auth as the access model and per-account privacy as a hard requirement.

**Related:** US-001, US-002, US-003, US-004, US-005

### EPIC-002 · approved · source: planning:EPIC-002

Core private list of kitchen/pantry items supporting view, add, edit and remove, where each item is just a name plus an optional free-text note/category.

Goal: deliver the minimal confirmed-scope inventory CRUD. Explicitly excludes photos, barcodes, quantities/units, expiry alerts, low-stock shopping list, and location tracking in this version.

**Related:** US-006, US-007, US-008, US-009

### EPIC-003 · approved · source: planning:EPIC-003

Responsive web delivery (not a native app) usable on phone and larger screens, with brief getting-started guidance and no payment of any kind.

Goal: ship as a responsive web application that works well in a phone browser for kitchen-counter use, give new users short usage notes, and keep the product entirely free with no billing/subscription flows.

**Related:** US-010, US-011, US-012

### SPRINT-1 · approved · source: plan:SPRINT-1

Sprint 1 goal: account creation, sign-in, password reset, and first view of a private inventory list.

Capacity: 20 points. Goal text references account-access stories (sign-up, sign-in, password reset) and the first inventory view story; exact item-to-sprint assignment beyond the stated goal was not given in the input.

**Related:** EPIC-001, US-001, US-002, US-003, US-006

### SPRINT-2 · approved · source: plan:SPRINT-2

Sprint 2 goal: full item CRUD, session sign-out, private-data enforcement, and getting-started guidance.

Capacity: 20 points. Goal text references sign-out/session security and private-data enforcement stories alongside item add/edit/remove stories and the getting-started notes story; exact item-to-sprint assignment beyond the stated goal was not given in the input.

**Related:** US-004, US-005, EPIC-002, US-007, US-008, US-009, US-011

### SPRINT-3 · approved · source: plan:SPRINT-3

Sprint 3 goal: responsive layout polish across screen sizes and confirmation the app is fully free to use.

Capacity: 20 points. Goal text references the responsive-layout story and the free-to-use story; exact item-to-sprint assignment beyond the stated goal was not given in the input.

**Related:** US-010, US-012, EPIC-003
<!-- sdlc:auto:end narrative -->
