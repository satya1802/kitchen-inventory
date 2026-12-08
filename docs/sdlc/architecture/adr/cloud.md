<!-- sdlc:auto:start adr -->
# ADR-0004: Use Google Cloud for Cloud

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- Google Cloud
- Azure
- On-prem

## Decision Outcome

Chosen option: Google Cloud, because Hosts the container on Compute Engine, the database on Cloud SQL, the SPA on Firebase Hosting and secrets in Secret Manager, all in the client's own project.

## Consequences

Ties operations to one cloud, which is acceptable for a single small free app.
<!-- sdlc:auto:end adr -->