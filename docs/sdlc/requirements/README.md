# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-STACK · approved · source: requirements:technology-stack

Product owner approved an exact technology stack: FastAPI backend, PostgreSQL database, React frontend, hosted on Google Cloud.

- Backend: FastAPI 0.115 -- lean Python framework sufficient for sign-up, password reset, and private list storage/fetch; platform default, keeps a free personal tool cheap to run.
- Database: PostgreSQL 16 -- stores accounts and each user's private item list (name + optional note) with strict per-account separation; reliable, low-cost, room to grow (e.g. quantities/categories later). Platform default.
- Frontend: React 19 -- handles a responsive, interactive list UI (sign in, view, add, edit, delete) for one-handed phone use; platform default; app is only a handful of screens.
- Cloud: Google Cloud.
Design must use exactly these; no substitutions.

### REQ-SERVICES · approved · source: requirements:services

One external service is approved: an SMTP mailbox for sign-up and password-reset emails, the only outbound messaging the product needs.

Email service: SMTP server (SaaS), env vars SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD. Required API keys: SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER (store as <your-smtp-host>, <your-smtp-port>, <your-smtp-user>, <your-smtp-password> style secrets, never literal values). Covers low email volume for one household at no cost.

### REQ-SCOPE · approved · source: requirements:scope

Scope is a lightweight, free responsive web app for private kitchen inventory tracking; several adjacent features are explicitly excluded from this version.

In scope: kitchen inventory list view; add/edit/remove pantry item; item = name + optional free-text note/category (no photos, barcodes, quantities); email-and-password sign-up/sign-in; private per-account inventory; phone-browser-friendly responsive layout; getting-started usage notes; free to use with no payments/billing/subscription.
Out of scope: expiry date alerts; low-stock shopping list; quantity/location tracking; native mobile app (iOS/Android) -- a responsive web app is built instead.
Delivery scope noted as 'lightweight'; requirements version 1, status approved.

### REQ-FEAT-SIGNIN · approved · source: requirements:feature:Sign-in & accounts

Functional requirements covering account sign-up, sign-in, password reset, and sign-out.

- Sign up for an account: create account with valid email + password meeting minimum requirements, lands on own empty inventory; refused with clear message if email already in use, missing, malformed, or password too weak.
- Sign in: valid email/password leads to private inventory; non-matching credentials refused with a message that does not reveal which field was wrong.
- Reset a forgotten password: request reset by email, follow valid link, set new password meeting minimum requirements, then sign in with new password.
- Sign out: ends session so inventory is unreachable by others on the same device.

### REQ-FEAT-INVENTORY · approved · source: requirements:feature:Kitchen inventory

Functional requirements for viewing, adding, editing, and removing private pantry items.

- View inventory list: full list of items with name and optional note/category; empty-state message invites adding first item when list is empty.
- Add a pantry item: name required, optional free-text note/category; appears in list; submitting without a name is refused with a required-name message.
- Edit a pantry item: change name and/or note/category and save, updated details shown; clearing the note is allowed, clearing the name is refused with a required-name message.
- Remove a pantry item: remove with confirmation before deletion; cancelling leaves the item unchanged.

### REQ-FEAT-GETTING-STARTED · approved · source: requirements:feature:Getting started

Requirements for onboarding guidance and the free-of-charge nature of the product.

- Getting-started usage notes: brief guidance on adding, editing, viewing, removing items, accessible to signed-in users; brand-new users with an empty list see a pointer to these notes or an inline first-item hint.
- Free to use: no payment, billing, or subscription details requested at sign-up or during use of any feature.

### NFR-001 · approved · source: requirements:NFR-001

[security] Passwords must be stored only in hashed form, never in plain text at any point.

Account passwords are stored only in hashed form and are never kept or shown in plain text during sign-up or password reset.

### NFR-002 · approved · source: requirements:NFR-002

[security] Sessions must end on sign-out and expire after inactivity, blocking further inventory access.

A signed-in session ends when the user signs out and expires after the stated period of inactivity. Once ended, the user is returned to the sign-in screen and cannot reach any inventory data without signing in again.

### NFR-003 · approved · source: requirements:NFR-003

[security] Password reset links must expire and be single-use.

A password reset link works only while valid and unexpired. Once used or expired it can no longer set a new password, requiring the user to request a fresh link.

### NFR-004 · approved · source: requirements:NFR-004

[privacy] Sign-in and reset messaging must not reveal whether an account or field is correct.

Wrong sign-in details produce a message that does not reveal which field was incorrect. The password reset screen shows the same confirmation regardless of whether the email belongs to a registered account, so no one can determine which emails have accounts.

### NFR-005 · approved · source: requirements:NFR-005

[privacy] Each account's inventory must be strictly private to that account.

Each account's kitchen inventory is visible and changeable only by that account; one account can never see or modify items belonging to another account.

### NFR-006 · approved · source: requirements:NFR-006

[usability] Layout must adapt to small phone screens for one-handed use.

The inventory list, add form, and edit form adapt to a small phone screen so content is readable and controls are usable without horizontal scrolling, suitable for one-handed use at the kitchen counter.

### NFR-007 · approved · source: requirements:NFR-007

[compatibility] App must work responsively across phone and larger browsers.

The app is delivered as a responsive web app that works in a phone browser and also adapts to and stays usable on larger screens such as tablet and laptop browsers.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-08

**Capabilities in scope:** Kitchen inventory list view, Add a pantry item, Edit a pantry item, Remove a pantry item, Item name with optional note/category, Email-and-password sign-up and sign-in, Private per-account inventory, Phone-browser-friendly responsive layout, Getting-started usage notes, Item is name plus optional free-text note; no photos, barcodes or quantities, Responsive web app in a phone browser, not a native mobile app, Free to use with no payments, billing or subscription

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | The server only needs to do a few things: handle sign-up, password reset, and store/fetch each account's private list. FastAPI is a lean Python framework that covers exactly that with little code, keeping a free personal tool cheap to run and easy to maintain. It's the platform default and a natural fit for this minimal scope. |
| cloud | Google Cloud | — |
| database | PostgreSQL | You need to store accounts and each person's private list of items (name plus an optional note) and keep them strictly separated per account. PostgreSQL does this reliably, protects data integrity, and costs almost nothing at this size. It's the platform default and comfortably covers everything the product asks for, with room to grow if you later add quantities or categories. |
| frontend | React | Your product is a responsive web page used one-handed at the kitchen counter: sign in, see your item list, add, edit, delete. React handles exactly this kind of live, interactive list well, and it's the platform default so nothing exotic is needed. The whole app is a handful of screens, so you get a fast, phone-friendly interface without over-building. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Account access and privacy

Email-and-password sign-up, sign-in, and password reset for a single personal account, with each account's kitchen inventory kept private to that account. Sign-in and session security are stated as outcomes the user can verify. This reflects the assumption that access is via standard email-and-password authentication and that inventory is private per account.

### US-001: Sign up for a personal account

**Priority:** high

> As a new user, I want to create a personal account with my email address and a password, so that I can start keeping my own private kitchen inventory.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am on the sign-up screen and not signed in | I enter a valid email address and a password that meets the stated minimum requirements and submit | my account is created and I am signed in to my own empty inventory |
| AC-002 | I am on the sign-up screen | I submit with an email address that already has an account | my account is not created and I see a message that the email is already in use |
| AC-003 | I am on the sign-up screen | I submit with a missing or malformed email address, or a password that does not meet the stated minimum requirements | my account is not created and I see a message explaining what to correct |
| AC-004 | I have just created an account with a password | the password is stored | it is stored only in hashed form and never kept or displayed in plain text |

### US-002: Sign in to my account

**Priority:** high

> As a registered user, I want to sign in with my email and password, so that I can reach my private kitchen inventory.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I have a registered account and am signed out | I enter my correct email and password | I am signed in and taken to my kitchen inventory list |
| AC-006 | I am on the sign-in screen | I enter an email or password that does not match an account | I am not signed in and I see a message that the credentials are incorrect, without revealing which field was wrong |

### US-003: Reset a forgotten password

**Priority:** high

> As a registered user who has forgotten my password, I want to request a password reset by email and set a new password, so that I can regain access to my account.

| ID | Given | When | Then |
|---|---|---|---|
| AC-007 | I am on the password reset request screen | I submit the email address of a registered account | a password reset link is sent to that email address and I see confirmation that, if the email is registered, a reset link has been sent |
| AC-008 | I am on the password reset request screen | I submit an email address that is not registered | I see the same confirmation message so that it does not reveal whether the email has an account |
| AC-009 | I have a valid, unexpired reset link | I follow it and set a new password that meets the stated minimum requirements | my password is updated, the reset link can no longer be reused, and I can sign in with the new password |
| AC-010 | I have a reset link that has expired or already been used | I follow it | I cannot set a new password and I see a message to request a new reset link |

### US-004: Sign out and session security

**Priority:** high

> As a signed-in user, I want my session to end when I sign out or after it expires, so that no one else using the same device can reach my inventory.

| ID | Given | When | Then |
|---|---|---|---|
| AC-011 | I am signed in | I choose to sign out | my session ends and I must sign in again to reach my inventory |
| AC-012 | I am signed in and my session has expired after the stated period of inactivity | I try to access my inventory | I am treated as signed out and prompted to sign in again |
| AC-013 | my session has ended by sign-out or expiry | I attempt to reach an inventory screen without signing in again | I am redirected to the sign-in screen and cannot see any inventory data |

### US-005: Keep each account's inventory private

**Priority:** high

> As a signed-in user, I want my inventory to be visible only to me, so that my kitchen items stay private to my own account.

| ID | Given | When | Then |
|---|---|---|---|
| AC-014 | I am signed in | I view, add, edit or remove items | I see and change only the items belonging to my own account |
| AC-015 | two separate accounts each have their own items | one account is signed in | that account can never see or modify items belonging to the other account |

## EPIC-002: Kitchen inventory management

The core of the product: a single private list of kitchen/pantry items the user can view, add, edit and remove. Each item is a name plus an optional free-text note/category. Reflecting the confirmed minimal scope, there are no photos, barcodes, quantities or units, and no expiry alerts, low-stock shopping list, or location tracking in this version.

### US-006: View the kitchen inventory list

**Priority:** high

> As a signed-in user, I want to see my full list of kitchen items, so that I know what I currently have in my kitchen.

| ID | Given | When | Then |
|---|---|---|---|
| AC-016 | I am signed in and have one or more items | I open the inventory list | I see each item's name and its note/category if one was entered |
| AC-017 | I am signed in and have no items yet | I open the inventory list | I see an empty-state message inviting me to add my first item |

### US-007: Add a pantry item

**Priority:** high

> As a signed-in user, I want to add a new item with a name and an optional note/category, so that my inventory stays up to date as I stock my kitchen.

| ID | Given | When | Then |
|---|---|---|---|
| AC-018 | I am signed in and on the add-item form | I enter an item name and submit | the item is saved to my inventory and appears in my list |
| AC-019 | I am signed in and on the add-item form | I enter an item name together with an optional free-text note/category and submit | the item is saved with both its name and note/category and both appear in my list |
| AC-020 | I am signed in and on the add-item form | I submit without entering a name | the item is not saved and I see a message that a name is required |

### US-008: Edit a pantry item

**Priority:** high

> As a signed-in user, I want to change the name or note/category of an existing item, so that my inventory reflects what I actually have.

| ID | Given | When | Then |
|---|---|---|---|
| AC-021 | I am signed in and viewing one of my items | I change its name and/or note/category to valid values and save | the updated details are stored and shown in my list |
| AC-022 | I am signed in and editing an item | I clear the name and save | the change is not saved and I see a message that a name is required |
| AC-023 | I am signed in and editing an item | I clear the note/category and save | the item is saved with no note/category |

### US-009: Remove a pantry item

**Priority:** high

> As a signed-in user, I want to remove an item I no longer have, so that my inventory only lists things I still keep.

| ID | Given | When | Then |
|---|---|---|---|
| AC-024 | I am signed in and viewing one of my items | I choose to remove it and confirm | the item is deleted from my inventory and no longer appears in my list |
| AC-025 | I am signed in and about to remove an item | I cancel instead of confirming | the item remains in my inventory unchanged |

## EPIC-003: Responsive web experience and getting started

The product is delivered as a responsive web application that works well in a phone browser so it can be used at the kitchen counter, not as a native mobile app. New users are given brief getting-started usage notes. The product is free to use with no payments, billing or subscription of any kind.

### US-010: Use the app comfortably in a phone browser

**Priority:** high

> As a user at the kitchen counter, I want the app to adapt to my phone's screen, so that I can view and manage my inventory easily on a small screen.

| ID | Given | When | Then |
|---|---|---|---|
| AC-026 | I open the app in a phone browser | the inventory list, add form and edit form are displayed | their layout adapts to the small screen so content is readable and controls are usable without horizontal scrolling |
| AC-027 | I open the app on a larger screen such as a tablet or laptop browser | any screen is displayed | the layout adapts to that screen size and remains usable |
| AC-028 | I am a user expecting a native mobile app | I access the product | it is provided as a responsive web app in a browser, as no native iOS or Android app is part of this version |

### US-011: Read getting-started usage notes

**Priority:** medium

> As a new user, I want brief notes on how to use the app, so that I can start keeping my inventory without confusion.

| ID | Given | When | Then |
|---|---|---|---|
| AC-029 | I am a signed-in user | I open the getting-started notes | I see short guidance on adding, editing, viewing and removing items |
| AC-030 | I am a brand-new user with an empty inventory | I first view my inventory list | I see a pointer to the getting-started notes or an inline hint on how to add my first item |

### US-012: Use the product free of charge

**Priority:** medium

> As a user, I want to use the app with no payment of any kind, so that I can track my kitchen inventory at no cost.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | I am signing up or using any feature of the app | I complete any action | I am never asked for payment, billing or subscription details, as the product is free to use |
<!-- sdlc:auto:end epics -->
