<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because Delivers the small set of responsive screens (list, add, edit, sign-in, reset) as a static SPA on Firebase Hosting, storing the opaque session token and sending it as a bearer header.

## Consequences

A SPA needs client-side routing and token handling, but the app is a handful of screens so the overhead is minimal.
<!-- sdlc:auto:end adr -->