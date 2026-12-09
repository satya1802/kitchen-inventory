# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web App | Firebase Hosting | React 19 static SPA build | CDN-served static assets | dev |
| API Container | Compute Engine VM (single Docker container) | FastAPI 0.115 on Python 3.12 via Uvicorn | single small VM instance | dev |
| Database | Cloud SQL for PostgreSQL | PostgreSQL 16 | single small instance with automated backups | dev |
| Secrets | Secret Manager | managed | n/a | dev |
| Image Registry | Artifact Registry | Docker images | n/a | dev |
| SMTP Mailbox | External SMTP server (SaaS) | managed | n/a | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://p3d77726e8359.web.app

**Backend URL:** https://35-242-181-71.sslip.io/apps/3d77726e8359/

**Database:** PostgreSQL · app

**Version:** f39625d55c54

**Commit:** `f39625d`

**Finished:** 2026-12-09
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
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
<!-- sdlc:auto:end topology -->
