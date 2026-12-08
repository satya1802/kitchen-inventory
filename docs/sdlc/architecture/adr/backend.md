<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Flask
- Django

## Decision Outcome

Chosen option: FastAPI 0.115, because Covers sign-up, sign-in, reset, session validation and per-account inventory CRUD with little code and clear request validation, keeping a free personal tool cheap to run.

## Consequences

Lean by design, so cross-cutting concerns like session checks are wired as explicit dependencies rather than coming from a heavier framework.
<!-- sdlc:auto:end adr -->