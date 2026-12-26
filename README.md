# SliqDesk - Multi-Tenant Helpdesk Ticketing System

SliqDesk is a multi-tenant helpdesk application that enables organizations to manage customer support tickets, assign agents, track ticket status, and monitor SLA performance.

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

### Infrastructure
- Docker
- Docker Compose
- Nginx

## Features

- Multi-tenant organization management.
- Role-based access control (Admin, Agent, Viewer).
- JWT authentication and refresh tokens.
- Ticket creation, updating, assignment, and status management.
- Ticket priorities: Low, Medium, High, Urgent.
- Ticket comments and activity tracking.
- Real-time updates using Socket.IO.
- SLA monitoring and overdue ticket tracking.
- Notifications.
- Redis and BullMQ background processing.
- Organization-level data isolation.

## Prerequisites

Install the following:

- Docker Desktop
- Docker Compose (included with Docker Desktop)

No separate Node.js, PostgreSQL, or Redis installation is required to run the application using Docker.

## Getting Started

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd SliqDesk
```

### 2. Configure environment variables

Copy the example environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example backend/.env
```

Update the JWT secrets in `backend/.env` with strong random values before using the application.

### 3. Start the application

Run the following command from the project root:

```bash
docker compose up --build -d
```

Docker Compose starts:

- PostgreSQL database
- Redis
- Node.js backend
- React frontend served through Nginx

The backend automatically applies database migrations during startup.

### 4. Seed the database

Run:

```bash
docker compose exec backend npm run db:seed
```

This creates:

- 2 demo organizations
- 6 demo users
- 6 sample tickets
- SLA settings for both organizations

The seed script can be executed again without creating duplicate demo records.

### 5. Access the application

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

### View logs

```bash
docker compose logs -f
```

### View backend logs

```bash
docker compose logs -f backend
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

## Project Structure

```text
SliqDesk/
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ api/
â”‚   â”‚   â”œâ”€â”€ config/
â”‚   â”‚   â”œâ”€â”€ controllers/
â”‚   â”‚   â”œâ”€â”€ middleware/
â”‚   â”‚   â”œâ”€â”€ prisma/
â”‚   â”‚   â”‚   â”œâ”€â”€ migrations/
â”‚   â”‚   â”‚   â”œâ”€â”€ schema.prisma
â”‚   â”‚   â”‚   â””â”€â”€ seed.cjs
â”‚   â”‚   â”œâ”€â”€ queues/
â”‚   â”‚   â”œâ”€â”€ realtime/
â”‚   â”‚   â”œâ”€â”€ routes/
â”‚   â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ utils/
â”‚   â”‚   â”œâ”€â”€ validators/
â”‚   â”‚   â””â”€â”€ workers/
â”‚   â”œâ”€â”€ server.ts
â”‚   â”œâ”€â”€ Dockerfile
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ Dockerfile
â”‚   â”œâ”€â”€ nginx.conf.template
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ docker-compose.yml
â”œâ”€â”€ .env.example
â””â”€â”€ README.md
```

## Running Frontend Tests

From the frontend directory:

```bash
cd frontend
npm install
npm test
```

Run type checking:

```bash
npm run typecheck
```

Run linting:

```bash
npm run lint
```

Create a production frontend build:

```bash
npm run build
```

## Database

SliqDesk uses PostgreSQL with Prisma ORM.

Database migrations are stored in:

```text
backend/api/prisma/migrations/
```

The Docker backend runs:

```bash
npx prisma migrate deploy
```

during startup.

The demo seed script is located at:

```text
backend/api/prisma/seed.cjs
```

## Notes

- Each organization has isolated users and tickets.
- User roles determine available permissions.
- Redis is used for background job processing.
- Socket.IO supports real-time communication.
- Docker Compose provides the complete local development environment.

---

**SliqDesk - Multi-Tenant Helpdesk Ticketing System**