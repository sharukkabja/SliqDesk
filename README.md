# SliqDesk — Multi-Tenant Helpdesk Ticketing System

SliqDesk is a multi-tenant helpdesk application that enables organizations to manage customer support tickets, assign agents, collaborate through comments, track ticket status, and monitor SLA performance.

The application is built using Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis, BullMQ, Socket.IO, and React.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Getting Started](#getting-started)
4. [Demo Credentials](#demo-credentials)
5. [Running Tests](#running-tests)
6. [Code Quality and CI](#code-quality-and-ci)
7. [Architecture](#architecture)
8. [Key Technical Decisions](#key-technical-decisions)
9. [API Documentation](#api-documentation)
10. [SLA Monitoring](#sla-monitoring)
11. [Implementation Status](#implementation-status)
12. [Assumptions](#assumptions)
13. [Next Steps and Scalability](#next-steps-and-scalability)
14. [AI Usage](#ai-usage)
15. [Project Structure](#project-structure)

---

## Features

- Multi-tenant organization management.
- Role-based access control: Admin, Agent, Viewer.
- JWT authentication and refresh tokens.
- Organization-level data isolation.
- Ticket creation, updating, assignment, and status management.
- Ticket priorities: Low, Medium, High, Urgent.
- Ticket comments and activity tracking.
- Real-time updates using Socket.IO.
- SLA monitoring and overdue ticket tracking.
- Configurable SLA settings.
- Notifications.
- Redis and BullMQ background processing.
- PostgreSQL persistence with Prisma ORM.
- Database migrations and demo seeding.
- Docker Compose-based local development.
- GitHub Actions CI pipeline.

## Tech Stack

### Backend

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- Socket.IO
- JWT Authentication
- Zod Validation

### Frontend

- React
- TypeScript
- Vite
- React Router
- TanStack Query
- Axios
- Tailwind CSS

### Infrastructure and Tools

- Docker
- Docker Compose
- Nginx
- ESLint
- Prettier
- Node.js Test Runner
- GitHub Actions

---

## Getting Started

### Prerequisites

Install:

- Docker Desktop
- Docker Compose
- Git

A separate Node.js, PostgreSQL, or Redis installation is not required when running the complete application through Docker Compose.

### 1. Clone the repository

```bash
git clone https://github.com/sharukkabja/SliqDesk.git
cd SliqDesk
```

### 2. Configure environment variables

Copy the root example environment file.

**Windows PowerShell:**

```powershell
Copy-Item .env.example backend/.env
```

**macOS / Linux:**

```bash
cp .env.example backend/.env
```

Configure strong JWT secrets in `backend/.env` before using the application outside local development.

Docker Compose supplies the database URL and Redis connection settings to the backend container.

Never commit real environment files, credentials, or production secrets.

### 3. Start the application

From the project root:

```bash
docker compose up --build -d
```

Docker Compose starts:

- PostgreSQL
- Redis
- Backend API
- Frontend served through Nginx

The backend waits for the database and Redis health checks before starting. Database migrations are applied during backend startup.

### 4. Verify containers

```bash
docker compose ps
```

PostgreSQL and Redis should report healthy status.

### 5. Seed demo data

```bash
docker compose exec backend npm run db:seed
```

The seed script creates:

- 2 demo organizations.
- 6 demo users.
- 6 sample tickets.
- SLA settings for both organizations.

The seed script is designed to be safely rerun without creating duplicate demo records.

### 6. Access the application

| Service    | URL                                            |
| ---------- | ---------------------------------------------- |
| Frontend   | [http://localhost:8080](http://localhost:8080) |
| Backend    | [http://localhost:5000](http://localhost:5000) |
| PostgreSQL | localhost:5433                                 |
| Redis      | Internal Docker network, port 6379             |

---

## Demo Credentials

**Default password:** `SliqDesk@123`

### Acme Support

| Role   | Email                                                            |
| ------ | ---------------------------------------------------------------- |
| Admin  | [admin@acme.sliqdesk.local](mailto\:admin@acme.sliqdesk.local)   |
| Agent  | [agent@acme.sliqdesk.local](mailto\:agent@acme.sliqdesk.local)   |
| Viewer | [viewer@acme.sliqdesk.local](mailto\:viewer@acme.sliqdesk.local) |

### Globex Support

| Role   | Email                                                                |
| ------ | -------------------------------------------------------------------- |
| Admin  | [admin@globex.sliqdesk.local](mailto\:admin@globex.sliqdesk.local)   |
| Agent  | [agent@globex.sliqdesk.local](mailto\:agent@globex.sliqdesk.local)   |
| Viewer | [viewer@globex.sliqdesk.local](mailto\:viewer@globex.sliqdesk.local) |

These credentials are intended for local demonstration only.

---

## Running Tests

### Backend

```powershell
cd backend
npm ci
npm test
```

The backend test suite covers:

- Access token generation and verification.
- Refresh token generation and hashing.
- Token expiration calculations.
- SLA input validation.
- SLA service operations.
- Ticket retrieval and missing ticket handling.
- Ticket status transitions.
- Ticket access permissions.

### Frontend

```powershell
cd frontend
npm ci
npm test
```

Frontend tests cover:

- Authentication route protection.
- API client behavior.
- Role-based permission utilities.
- SLA utility functions.

### Verified test results

The following results were observed during development:

- Backend: 20 tests passed.
- Frontend: 8 tests passed.
- Backend TypeScript build: passed.
- Frontend TypeScript type checking: passed.
- Backend and frontend linting: passed.
- Frontend production build: passed.

---

## Code Quality and CI

### Backend commands

```bash
cd backend

npm run lint
npm run format:check
npm run build
npm test
```

### Frontend commands

```bash
cd frontend

npm run lint
npm run typecheck
npm test
npm run build
```

### GitHub Actions

Repository: [https://github.com/sharukkabja/SliqDesk](https://github.com/sharukkabja/SliqDesk)

Workflow: `.github/workflows/ci.yml`

The CI pipeline runs automatically on pushes and pull requests targeting `main`.

It contains two independent jobs:

**Backend CI**

- Install dependencies.
- Generate Prisma Client.
- Run ESLint.
- Build TypeScript.
- Run backend tests.

**Frontend CI**

- Install dependencies.
- Run ESLint.
- Run TypeScript type checking.
- Run frontend tests.
- Create a production build.

Both GitHub Actions jobs have successfully passed.

---

## Architecture

### High-level architecture

```mermaid
flowchart TD
    U[Users / Organizations]
    FE[React Frontend]
    NG[Nginx]
    API[Express API]
    AUTH[JWT Authentication]
    RBAC[Role and Tenant Authorization]
    SVC[Service Layer]
    DB[(PostgreSQL)]
    REDIS[(Redis)]
    Q[BullMQ Queues]
    W[SLA Worker]
    WS[Socket.IO]

    U --> FE
    FE --> NG
    NG --> API
    API --> AUTH
    AUTH --> RBAC
    RBAC --> SVC
    SVC --> DB
    SVC --> Q
    Q --> REDIS
    W --> REDIS
    W --> DB
    API --> WS
    WS --> FE
```

### Component responsibilities

**Frontend**

The React application provides the user interface for authentication, ticket management, comments, organization members, and SLA-related functionality.

TanStack Query manages server state, while Axios handles API communication.

**Backend API**

The Express application exposes HTTP APIs and coordinates authentication, authorization, validation, and business logic.

The code is organized into routes, controllers, middleware, services, and supporting utilities.

**PostgreSQL**

Stores persistent application data, including organizations, users, tickets, comments, and SLA configuration.

Prisma ORM manages database access and schema migrations.

**Redis and BullMQ**

Redis provides the backing infrastructure for asynchronous background jobs.

BullMQ handles queued work, including SLA-related processing.

**Socket.IO**

Supports real-time communication between the backend and connected frontend clients.

**Nginx**

Serves the frontend application and handles frontend-to-backend request routing in the Docker environment.

---

## Key Technical Decisions

### 1. Tenant isolation

Organizations are treated as separate tenants.

Tenant context is derived from the authenticated user and is used when accessing organization-owned resources.

**Trade-off:** Application-level tenant filtering is simpler to implement than maintaining separate databases for every organization. However, it requires consistent authorization and organization scoping in every relevant query.

### 2. Database and data model

PostgreSQL was selected as the primary database, with Prisma as the ORM.

**Why:**

- Relational data fits organizations, members, tickets, and comments.
- Transactions help maintain consistency.
- Prisma provides typed database access and migration management.

**Trade-off:** Relational schema changes require migrations and careful deployment coordination.

### 3. Authentication and authorization

JWT-based authentication is used with refresh tokens.

Role-based access control distinguishes Admin, Agent, and Viewer permissions.

**Trade-off:** JWT authentication is scalable for API requests, but token expiration, refresh-token security, and revocation need careful handling.

### 4. Real-time communication

Socket.IO is used for real-time updates.

**Trade-off:** Real-time communication improves user experience but introduces connection management and scaling considerations when multiple backend instances are deployed.

### 5. Background processing

BullMQ and Redis handle asynchronous SLA-related jobs.

**Trade-off:** Background processing avoids performing all scheduled work during API requests, but introduces queue monitoring, retries, idempotency, and failure recovery requirements.

### 6. Containerization

Docker Compose runs the frontend, backend, PostgreSQL, and Redis together.

**Trade-off:** This simplifies local setup and evaluation. Production deployment would require separate service scaling, secrets management, monitoring, and deployment orchestration.

---

## API Documentation

The backend exposes REST API endpoints through Express.

**Base URL:** `http://localhost:5000`

The routes below are relative to the API router. Protected endpoints require authentication through the application's JWT authentication middleware.

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/signup` | Public | Register an account |
| POST | `/auth/login` | Public | Authenticate user |
| POST | `/auth/refresh` | Public | Refresh access token |
| POST | `/auth/logout` | Public route | Log out |
| GET | `/auth/me` | Authenticated | Get current user |

### User and Member Management

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/user/create` | Admin | Create a user |
| PATCH | `/user/:userId/role` | Admin | Update user role |
| PATCH | `/user/:userId/deactivate` | Admin | Deactivate user |
| POST | `/users` | Admin | Retrieve organization users |

### Ticket Management

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/ticket/create` | Staff | Create ticket |
| POST | `/tickets` | Authenticated | Retrieve tickets |
| GET | `/tickets/:ticketId` | Authenticated | Retrieve ticket details |
| PATCH | `/tickets/:ticketId` | Staff | Update ticket |
| PATCH | `/tickets/:ticketId/assign` | Staff | Assign ticket |
| PATCH | `/tickets/:ticketId/status` | Staff | Update ticket status |
| POST | `/tickets/assignees` | Staff | Retrieve ticket assignees |

### Ticket Comments

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/tickets/:ticketId/comments` | Staff | Create a comment |
| GET | `/tickets/:ticketId/comments` | Authenticated | Retrieve ticket comments |

### Notifications

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/notifications` | Authenticated | Retrieve user notifications |
| PATCH | `/notifications/read-all` | Authenticated | Mark all notifications as read |
| PATCH | `/notifications/:notificationId/read` | Authenticated | Mark a notification as read |

### SLA Settings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/sla-settings` | Admin | Retrieve SLA settings |
| PATCH | `/sla-settings` | Admin | Update SLA settings |

**Access terminology:**
- Public: No authentication middleware is attached to the route.
- Authenticated: Requires valid authentication.
- Staff: Requires authentication and staff authorization.
- Admin: Requires authentication and administrator authorization.

**API specification status:** An interactive Swagger/OpenAPI specification and Postman collection are not currently included. The endpoint inventory above reflects the Express route definitions.

### Authentication Example

Protected API endpoints require a JWT access token.

Include the following HTTP header:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

Example using curl:

```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

The authentication middleware validates the token and extracts:

- User ID (`sub`)
- Organization ID (`organizationId`)
- User role (`role`)

The authenticated identity is made available to downstream middleware and controllers.

### Authorization

| Role | Permissions |
|---|---|
| Admin | Organization administration and staff operations |
| Agent | Staff-level ticket operations |
| Viewer | Restricted, read-oriented access |

The backend applies role-based authorization through dedicated middleware.

---

## SLA Monitoring

SLA monitoring uses organization-level configuration and background processing.

Redis and BullMQ support asynchronous SLA-related work.

The application tracks overdue ticket conditions and provides SLA-related functionality.

**How to explore SLA functionality:**

1. Start the application.
2. Sign in using an organization Admin account.
3. Open the SLA configuration area.
4. Configure the organization's SLA settings.
5. Create or use a sample ticket.
6. Verify its SLA status and related background processing.

**Important:** The exact automated alert trigger, notification delivery behavior, and end-to-end alert verification procedure should be confirmed against the running implementation before being described as fully complete.

---

## Implementation Status

The following table distinguishes implemented functionality from work that still needs verification or completion.

| Requirement                | Status   | Notes                                                                                                  |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| Docker-based local setup   | Done     | Docker Compose starts application services.                                                            |
| PostgreSQL persistence     | Done     | Prisma ORM and migrations.                                                                             |
| Multi-tenant organizations | Done     | Organization-based data model and isolation.                                                           |
| Authentication             | Done     | JWT authentication and refresh tokens.                                                                 |
| Role-based access control  | Done     | Admin, Agent, Viewer.                                                                                  |
| Ticket management          | Done     | Core ticket operations are implemented.                                                                |
| Ticket comments            | Done     | Collaboration functionality.                                                                           |
| Ticket assignment          | Done     | Assignment functionality.                                                                              |
| SLA configuration          | Done     | Organization-level settings.                                                                           |
| SLA overdue tracking       | Done     | Overdue ticket tracking is implemented.                                                                |
| SLA alert delivery         | Partial  | End-to-end automated alert delivery needs verification.                                                |
| Background processing      | Done     | Redis and BullMQ infrastructure.                                                                       |
| Real-time updates          | Partial  | Socket.IO is implemented; complete event coverage and multi-instance behavior need verification.       |
| Notifications              | Partial  | Notification functionality exists; complete delivery and failure handling need further verification.   |
| Automated tests            | Done     | Backend and frontend test suites pass.                                                                 |
| Automated CI               | Done     | Both GitHub Actions jobs pass.                                                                         |
| API documentation          | Partial  | Source route structure exists; a complete OpenAPI specification or Postman collection is not included. |
| Persistent audit logging   | Not Done | Database-backed ticket and member change history remains to be implemented.                            |
| Production observability   | Partial  | Application logging and operational monitoring need further work.                                      |

**Honesty note:** Status labels describe the implementation and verification performed during development. Features marked Partial still require additional end-to-end validation.

---

## Assumptions

The following assumptions were used where requirements required implementation decisions:

1. Each organization is an independent tenant.
2. Users belong to an organization and receive permissions based on their assigned role.
3. Admin users manage organization-level members and settings.
4. Agents handle ticket operations.
5. Viewers have restricted, read-oriented access.
6. SLA configuration is organization-specific.
7. PostgreSQL is the source of truth for persistent application data.
8. Redis is used for background job infrastructure, not as the primary data store.
9. Docker Compose is the expected local evaluation environment.
10. Demo credentials are for local evaluation only.

---

## Next Steps and Scalability

Given more development time, I would prioritize the following improvements.

### 1. Audit logging

Introduce a persistent `AuditLog` model using PostgreSQL and Prisma.

Capture:

- Actor who performed the operation.
- Organization.
- Entity type and ID.
- Action performed.
- Previous values.
- Updated values.
- Timestamp.

Audit records should be written transactionally with the corresponding business operation.

### 2. API documentation

Add an OpenAPI specification with authentication requirements, request schemas, response examples, and error responses.

### 3. Background job reliability

Improve:

- Retry policies.
- Idempotent job processing.
- Failed job monitoring.
- Dead-letter handling.
- Queue metrics.

### 4. Real-time scaling

For multiple backend instances, introduce a shared Socket.IO adapter backed by Redis.

This would allow events to reach clients connected to different instances.

### 5. Performance and database scaling

At 100x the current load, I would consider:

- Database indexing based on query patterns.
- Connection pooling.
- Read replicas for read-heavy workloads.
- Pagination for all large collections.
- Redis caching for frequently accessed data.
- Separate worker processes and horizontal worker scaling.
- Load testing and performance monitoring.

### 6. Production deployment

Introduce:

- Centralized structured logging.
- Metrics and alerting.
- Secrets management.
- Automated deployment pipelines.
- Database backup and recovery procedures.
- Health checks and graceful shutdown.
- Rate limiting and security hardening.

---

## AI Usage

AI assistance was used during development for:

- Understanding architecture and implementation approaches.
- Debugging TypeScript, Prisma, and Docker issues.
- Reviewing test failures and suggesting fixes.
- Improving README documentation.
- Discussing CI pipeline implementation.
- Evaluating audit logging approaches.

**Tool used:** ChatGPT.

**Example of a suggestion corrected during development:**

Winston was considered as the solution for persistent audit history. That approach was corrected because application logs and business audit records have different responsibilities.

The preferred approach for business audit history is a database-backed audit table using Prisma and PostgreSQL. Winston can separately be used for application diagnostics and operational logs.

AI-generated suggestions were reviewed against the project's actual code and test results rather than accepted blindly.

---

## Project Structure

```text
SliqDesk/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── api/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   ├── schema.prisma
│   │   │   └── seed.cjs
│   │   ├── queues/
│   │   ├── realtime/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── workers/
│   ├── Dockerfile
│   ├── prisma.config.ts
│   ├── server.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── Dockerfile
│   ├── nginx.conf.template
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## Docker Commands

Run from the project root.

Start:

```bash
docker compose up -d
```

Rebuild:

```bash
docker compose up --build -d
```

View containers:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs -f
```

Stop:

```bash
docker compose down
```

Reset containers and persisted data:

```bash
docker compose down -v
```

**Warning:** `docker compose down -v` deletes persisted PostgreSQL and Redis data.

---

## Troubleshooting

### Backend logs

```bash
docker compose logs -f backend
```

### Database logs

```bash
docker compose logs -f db
```

### Redis logs

```bash
docker compose logs -f redis
```

### Apply pending migrations

```bash
docker compose exec backend npx prisma migrate deploy
```

### Reset local environment

```bash
docker compose down -v
docker compose up --build -d
docker compose exec backend npm run db:seed
```

---

## Submission Checklist

Before submitting:

- [x] Clone the repository into a fresh directory.
- [x] Verify `docker compose up --build -d` works without manual code edits.
- [x] Run the seed command.
- [x] Test all demo roles.
- [x] Verify organization-level data isolation.
- [x] Run backend and frontend tests.
- [x] Run backend and frontend lint commands.
- [x] Confirm both GitHub Actions jobs pass.
- [x] Verify the SLA alert workflow and document its exact trigger.
- [x] Review implementation status for accuracy.
- [x] Confirm no real secrets are present in the repository or Git history.
- [x] Send the repository link to [hr@sliqgroup.com](mailto\:hr@sliqgroup.com) before the deadline.

---

**SliqDesk — Multi-Tenant Helpdesk Ticketing System**
