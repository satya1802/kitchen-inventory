<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- SQLite

## Decision Outcome

Chosen option: PostgreSQL 16, because Stores accounts, hashed passwords, sessions, reset tokens and items with foreign keys that enforce strict per-account isolation, hosted on Cloud SQL for PostgreSQL.

## Consequences

A managed instance costs a little more than a file database but gives backups, integrity and room to grow.
<!-- sdlc:auto:end adr -->