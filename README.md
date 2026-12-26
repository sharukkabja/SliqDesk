# SliqDesk - Multi-Tenant Helpdesk Ticketing System

SliqDesk is a multi-tenant helpdesk application that enables organizations to manage customer support tickets, assign agents, track ticket status, collaborate through comments, and monitor SLA performance.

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

### Infrastructure & Tools
- Docker
- Docker Compose
- Nginx
- ESLint
- Prettier
- Node.js Test Runner

## Features

- Multi-tenant organization management.
- Role-based access control (Admin, Agent, Viewer).
- JWT authentication and refresh tokens.
- Organization-level data isolation.
- Ticket creation, updating, assignment, and status management.
- Ticket priorities: Low, Medium, High, Urgent.
- Ticket comments and activity tracking.
- Real-time updates using Socket.IO.
- SLA monitoring and overdue ticket tracking.
- Configurable SLA settings.
- Notifications.
- Redis and BullMQ background job processing.
- Database migrations and automated demo seeding.

## Prerequisites

Install the following:

- Docker Desktop
- Docker Compose (included with Docker Desktop)
- Git

No separate Node.js, PostgreSQL, or Redis installation is required to run the complete application using Docker.

## Getting Started

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd SliqDesk
```

### 2. Configure environment variables

Copy the root example environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example backend/.env
```

**macOS / Linux:**

```bash
cp .env.example backend/.env
```

Update the JWT secrets in `backend/.env` with strong random values before using the application.

The Docker Compose configuration provides the database URL and Redis connection settings for the backend container.

The frontend also includes `frontend/.env.example` for local frontend development.

Never commit actual `.env` files or production secrets.

### 3. Start the application

Run the following command from the project root:

```bash
docker compose up --build -d
```

Docker Compose starts the following services:

- PostgreSQL database
- Redis
- Node.js backend
- React frontend served through Nginx

The backend waits for PostgreSQL and Redis health checks before starting. It automatically applies database migrations during startup.

### 4. Verify running containers

```bash
docker compose ps
```

All four services should be running. PostgreSQL and Redis should report healthy status.

### 5. Seed the database

Run:

```bash
docker compose exec backend npm run db:seed
```

The seed script creates:

- 2 demo organizations.
- 6 demo users.
- 6 sample tickets.
- SLA settings for both organizations.

The seed script can be executed again without creating duplicate demo records.

### 6. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend | http://localhost:5000 |
| PostgreSQL | localhost:5433 |
| Redis | Internal Docker network, port 6379 |

## Demo Login Credentials

**Default password for all demo accounts:**

`SliqDesk@123`

### Acme Support

| Role | Email |
|---|---|
| Admin | admin@acme.sliqdesk.local |
| Agent | agent@acme.sliqdesk.local |
| Viewer | viewer@acme.sliqdesk.local |

### Globex Support

| Role | Email |
|---|---|
| Admin | admin@globex.sliqdesk.local |
| Agent | agent@globex.sliqdesk.local |
| Viewer | viewer@globex.sliqdesk.local |

> These credentials are intended for local demonstration only. Change them before any production deployment.

## Docker Commands

Run these commands from the project root.

### Start containers

```bash
docker compose up -d
```

### Rebuild and start

```bash
docker compose up --build -d
```

### View running containers

```bash
docker compose ps
```

### View all service logs

```bash
docker compose logs -f
```

### View backend logs

```bash
docker compose logs -f backend
```

### View frontend logs

```bash
docker compose logs -f frontend
```

### Stop containers

```bash
docker compose down
```

### Stop containers and remove database volumes

```bash
docker compose down -v
```

> Warning: `docker compose down -v` deletes persisted PostgreSQL and Redis data.

## Running Backend Tests

From the backend directory:

```bash
cd backend
npm install
npm test
```

The backend test suite covers:

- JWT access token generation and verification.
- Refresh token generation and hashing.
- Token expiration calculations.
- SLA input validation.
- SLA service operations.
- Ticket retrieval and missing ticket handling.
- Ticket status transitions.
- Ticket access permissions.

## Running Frontend Tests

From the frontend directory:

```bash
cd frontend
npm install
npm test
```

Frontend tests cover:

- Authentication route protection.
- API client behavior.
- Role-based permission utilities.
- SLA utility functions.

## Code Quality

### Backend

Run linting:

```bash
cd backend
npm run lint
```

Check formatting:

```bash
npm run format:check
```

Format files:

```bash
npm run format
```

Run TypeScript build:

```bash
npm run build
```

### Frontend

Run linting:

```bash
cd frontend
npm run lint
```

Run TypeScript type checking:

```bash
npm run typecheck
```

Create a production build:

```bash
npm run build
```

## Database

SliqDesk uses PostgreSQL with Prisma ORM.

### Database schema

```text
backend/api/prisma/schema.prisma
```

### Database migrations

```text
backend/api/prisma/migrations/
```

The Docker backend automatically runs:

```bash
npx prisma migrate deploy
```

during startup.

### Seed script

```text
backend/api/prisma/seed.cjs
```

Run the seed script:

```bash
docker compose exec backend npm run db:seed
```

## Troubleshooting

### Check container status

```bash
docker compose ps
```

### Check backend logs

```bash
docker compose logs -f backend
```

### Check database logs

```bash
docker compose logs -f db
```

### Check Redis logs

```bash
docker compose logs -f redis
```

### Apply pending migrations manually

```bash
docker compose exec backend npx prisma migrate deploy
```

### Rebuild application containers

```bash
docker compose down
docker compose up --build -d
```

### Reset the database

```bash
docker compose down -v
docker compose up --build -d
docker compose exec backend npm run db:seed
```

> Warning: Resetting the database permanently deletes existing persisted data.

## Project Structure

```text
SliqDesk/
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

## Important Notes

- Each organization has isolated users and tickets.
- User roles determine available permissions.
- Redis is used for background job processing.
- BullMQ handles asynchronous SLA-related jobs.
- Socket.IO supports real-time communication.
- PostgreSQL stores application data.
- Prisma manages database schema and migrations.
- Docker Compose provides the complete local application environment.
- Environment files and generated build artifacts are excluded from version control.

---

**SliqDesk - Multi-Tenant Helpdesk Ticketing System**