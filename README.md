# Resilient User Profile Management API

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma)](https://www.prisma.io)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com)
[![Jest](https://img.shields.io/badge/Jest-88%20Tests-C21325?logo=jest)](./tests)
[![Coverage](https://img.shields.io/badge/Coverage-96.6%25-brightgreen)](#testing)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

A **production-grade** REST API for user profile management built with enterprise-quality resilience patterns:
**Circuit Breaker** (Opossum), **Retry with Exponential Backoff** (retry-axios), **Repository Pattern**, and **Unit of Work**.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Resilience Patterns](#resilience-patterns)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Development](#local-development)
  - [Docker Deployment](#docker-deployment)
- [Configuration](#configuration)
- [Testing](#testing)
- [Scripts Reference](#scripts-reference)
- [Security](#security)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         HTTP Client                              │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                     Express Application                          │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────────┐ │
│  │   Helmet    │  │    CORS     │  │   Rate Limiter (100/min) │ │
│  └─────────────┘  └─────────────┘  └──────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │           XSS Sanitizer Middleware                          │ │
│  └─────────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │           Zod Request Validator Middleware                  │ │
│  └─────────────────────────────────────────────────────────────┘ │
└────────────────────────────┬────────────────────────────────────┘
                             │
       ┌─────────────────────┴──────────────────────┐
       │                                             │
┌──────▼──────────┐                       ┌─────────▼──────────┐
│  UserController │                       │  HealthController  │
└──────┬──────────┘                       └─────────┬──────────┘
       │                                             │
┌──────▼──────────────────────────────────┐          │
│  UserService          EnrichmentService │◄─────────┘
│  (Business Logic)     (Enrichment + CB) │
└──────┬───────────────────────┬──────────┘
       │                       │
┌──────▼──────────┐   ┌────────▼───────────────────────────────┐
│  Unit of Work   │   │  Opossum Circuit Breaker               │
│  (Transaction)  │   │  + retry-axios Exponential Backoff     │
└──────┬──────────┘   └────────────────────┬───────────────────┘
       │                                   │
┌──────▼──────────┐             ┌──────────▼──────────┐
│  UserRepository │             │  Mock Enrichment    │
│  (Prisma ORM)   │             │  Service (:4000)    │
└──────┬──────────┘             └─────────────────────┘
       │
┌──────▼──────────┐
│   MySQL 8.0     │
└─────────────────┘
```

The app is composed in `src/app.ts`. Controllers depend on services, services depend on repository **interfaces**, and repositories encapsulate Prisma. This keeps HTTP, business logic, and database access strictly separated and fully testable.

---

## Key Features

| Feature | Implementation |
|---|---|
| **CRUD API** | Full Create / Read / Update / Delete for user profiles |
| **Data Enrichment** | External service call for enriched profile data |
| **Circuit Breaker** | Opossum — protects against cascading enrichment failures |
| **Retry + Backoff** | retry-axios — exponential backoff for transient HTTP errors |
| **Graceful Fallback** | Enrichment failures always return base profile; never 5xx |
| **Repository Pattern** | Decoupled data access with interface-driven `UserRepository` |
| **Unit of Work** | Atomic Prisma transactions managed via `UnitOfWork` |
| **Input Validation** | Zod schemas — all invalid inputs rejected with 400 |
| **XSS Sanitization** | Deep-cleans all request body strings via `xss` library |
| **Rate Limiting** | 100 requests/minute per IP via `express-rate-limit` |
| **Security Headers** | Helmet with custom Content Security Policy |
| **Structured Logging** | Pino (JSON) with request/response logging |
| **Swagger UI** | Interactive API docs at `/api-docs` |
| **Health Endpoint** | `/health` checks DB ping and circuit breaker state |
| **Graceful Shutdown** | SIGTERM/SIGINT handling with connection draining |
| **Dockerized** | Multi-stage Dockerfile; full Compose stack (API + DB + mock) |
| **Test Coverage** | 88 tests, 96.6% line coverage (Jest + Supertest) |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 LTS |
| Language | TypeScript 5.7 (strict mode) |
| Framework | Express 4 |
| ORM | Prisma 5 |
| Database | MySQL 8.0 |
| Circuit Breaker | Opossum 8 |
| HTTP Client | Axios + retry-axios |
| Validation | Zod |
| Logging | Pino + pino-http |
| Security | Helmet, CORS, express-rate-limit, xss |
| Docs | Swagger UI + openapi.yaml |
| Testing | Jest 29 + Supertest + ts-jest |
| Containerization | Docker + Docker Compose |
| Linting | ESLint 9 + @typescript-eslint |

---

## Project Structure

```
user-profile-api/
├── src/
│   ├── app.ts                    # Express application factory (composition root)
│   ├── server.ts                 # HTTP server, graceful shutdown, signal handlers
│   ├── config/
│   │   ├── database.ts           # Prisma singleton + disconnect helper
│   │   ├── env.ts                # Zod-validated environment config
│   │   ├── logger.ts             # Pino logger instance
│   │   └── swagger.ts            # Swagger spec builder
│   ├── controllers/
│   │   ├── UserController.ts     # User CRUD + enrichment endpoints
│   │   └── HealthController.ts   # Health check endpoint
│   ├── dto/
│   │   └── UserDto.ts            # Request/response DTOs + mappers
│   ├── external/
│   │   ├── circuitBreaker.ts     # Opossum CB factory + event listeners
│   │   └── enrichmentClient.ts   # Axios client with retry-axios config
│   ├── middleware/
│   │   ├── errorHandler.ts       # Global error handler + 404 handler
│   │   ├── rateLimiter.ts        # express-rate-limit middleware
│   │   ├── requestLogger.ts      # pino-http request logging
│   │   ├── sanitizer.ts          # XSS deep-sanitize middleware
│   │   └── validator.ts          # Zod schema validation middleware
│   ├── models/
│   │   └── User.ts               # Domain model types
│   ├── repositories/
│   │   ├── IUserRepository.ts    # Repository interface (contract)
│   │   ├── UnitOfWork.ts         # Transaction coordinator
│   │   └── implementations/
│   │       └── UserRepository.ts # Prisma-backed implementation
│   ├── routes/
│   │   ├── index.ts              # Route registry
│   │   ├── userRoutes.ts         # /api/users routes
│   │   └── healthRoutes.ts       # /health routes
│   ├── services/
│   │   ├── UserService.ts        # Core user business logic
│   │   └── EnrichmentService.ts  # Enrichment orchestration + fallback
│   ├── utils/
│   │   ├── AppError.ts           # Typed application error class
│   │   └── asyncHandler.ts       # Express async error wrapper
│   └── validators/
│       └── userValidator.ts      # Zod schemas for user requests
├── tests/
│   ├── unit/                     # Unit tests (fully mocked dependencies)
│   │   ├── UserService.test.ts
│   │   ├── UserRepository.test.ts
│   │   ├── UnitOfWork.test.ts
│   │   ├── EnrichmentService.test.ts
│   │   ├── CircuitBreaker.test.ts
│   │   ├── ErrorHandler.test.ts
│   │   └── Sanitizer.test.ts
│   ├── integration/              # Integration tests (supertest, in-process)
│   │   ├── users.test.ts
│   │   ├── health.test.ts
│   │   └── enrichment.test.ts
│   └── helpers/
│       └── testApp.ts            # Shared test app factory
├── prisma/
│   ├── schema.prisma             # Database schema (User model)
│   ├── migrations/               # Prisma migration history
│   └── seed.ts                   # Database seeder
├── mock-service/                 # Standalone mock enrichment microservice
│   ├── Dockerfile
│   ├── src/index.ts
│   └── package.json
├── scripts/
│   └── init.sql                  # MySQL initialization script
├── Dockerfile                    # Multi-stage production Dockerfile
├── docker-compose.yml            # Full stack: API + MySQL + mock service
├── docker-entrypoint.sh          # Migrate + seed + start script
├── openapi.yaml                  # OpenAPI 3.0.3 specification
├── jest.config.ts                # Jest configuration with coverage thresholds
├── jest.setup.ts                 # Global test setup/teardown
├── eslint.config.js              # ESLint 9 flat config
├── tsconfig.json                 # Production TypeScript config
└── .env.example                  # Environment variable template
```

---

## API Reference

All user endpoints are prefixed with `/api`. Interactive docs: `http://localhost:3000/api-docs`.

### Users

| Method | Endpoint | Description | Success |
|---|---|---|---|
| `GET` | `/api/users` | List users (paginated) | `200` |
| `POST` | `/api/users` | Create a new user | `201` |
| `GET` | `/api/users/:id` | Get user by UUID | `200` |
| `PUT` | `/api/users/:id` | Update name and/or email | `200` |
| `DELETE` | `/api/users/:id` | Delete user | `204` |
| `GET` | `/api/users/:id/enriched` | Get enriched user profile | `200` |

### Health

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Full health check (DB + circuit breaker state) |
| `GET` | `/health/live` | Kubernetes liveness probe |
| `GET` | `/health/ready` | Kubernetes readiness probe |

### Pagination

```
GET /api/users?page=1&limit=10
```

Response:
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "registrationDate": "2024-01-15T09:00:00.000Z",
      "createdAt": "2024-01-15T09:00:00.000Z",
      "updatedAt": "2024-01-15T09:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

### Create User

```
POST /api/users
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john.doe@example.com"
}
```

### Enriched User Profile

```
GET /api/users/:id/enriched
```

Success (enrichment available):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "registrationDate": "2024-01-15T09:00:00.000Z",
  "enrichedDataStatus": "available",
  "enrichedData": {
    "score": 87.5,
    "tier": "gold",
    "lastActivity": "2024-06-01T10:00:00Z",
    "tags": ["active", "premium"],
    "metadata": { "source": "mock-enrichment-service" }
  }
}
```

Fallback (circuit open or service down):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "enrichedDataStatus": "unavailable",
  "enrichedData": null,
  "message": "External enrichment service unavailable."
}
```

### Error Format

All errors use a consistent structure:
```json
{
  "errorCode": "USER_NOT_FOUND",
  "message": "User with ID '...' was not found.",
  "details": []
}
```

Common error codes: `USER_NOT_FOUND`, `USER_EMAIL_CONFLICT`, `VALIDATION_ERROR`, `INTERNAL_SERVER_ERROR`.

---

## Resilience Patterns

### Circuit Breaker (Opossum)

The enrichment service call is protected by a circuit breaker with three states:

```
CLOSED ──(failures > threshold%)──► OPEN
  ▲                                   │
  └──(probes succeed)── HALF-OPEN ◄───┘
                              │ (reset timeout elapsed)
```

| Parameter | Default | Env Variable |
|---|---|---|
| Failure threshold | 50% | `CB_FAILURE_THRESHOLD` |
| Reset timeout | 30 s | `CB_RESET_TIMEOUT_MS` |
| Call timeout | 5 s | `CB_TIMEOUT_MS` |
| Volume threshold | 5 calls | `CB_VOLUME_THRESHOLD` |

When the circuit is **OPEN**, `GET /api/users/:id/enriched` still returns **HTTP 200** with the base user profile and `enrichedDataStatus: "unavailable"`. It **never** returns a 5xx.

### Retry with Exponential Backoff (retry-axios)

Before the circuit breaker trips, transient HTTP errors (5xx, `ECONNRESET`, `ETIMEDOUT`) are automatically retried:

| Parameter | Default | Env Variable |
|---|---|---|
| Max attempts | 3 | `RETRY_MAX_ATTEMPTS` |
| Base delay | 300 ms | `RETRY_BASE_DELAY_MS` |
| Max delay | 5 s | `RETRY_MAX_DELAY_MS` |

Delays are doubled on each attempt (capped at max delay): 300 ms → 600 ms → 1200 ms → …

### Repository Pattern + Unit of Work

```
UserService
  └── UnitOfWork
        ├── UserRepository   (implements IUserRepository)
        │     └── PrismaClient
        └── withTransaction(fn) → atomic operations
```

Services depend on the `IUserRepository` interface only — Prisma is never imported directly. This enables complete mock injection in tests and easy swap of the persistence layer.

---

## Getting Started

### Prerequisites

- **Node.js** >= 20.0.0
- **npm** >= 9
- **Docker** + **Docker Compose** (for containerized setup)
- **MySQL 8.0** (for local development without Docker)

### Local Development

1. **Clone the repository**

```bash
git clone https://github.com/your-username/user-profile-api.git
cd user-profile-api
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment**

```bash
cp .env.example .env
# Edit .env — at minimum set DATABASE_URL
```

4. **Start MySQL and mock service via Docker** (recommended)

```bash
docker compose up mysql mock-service -d
```

5. **Run database migrations**

```bash
npm run prisma:migrate
```

6. **Generate Prisma client**

```bash
npm run prisma:generate
```

7. **Seed the database** (optional)

```bash
npm run prisma:seed
```

8. **Start development server**

```bash
npm run dev
```

| URL | Description |
|---|---|
| `http://localhost:3000/api` | API base URL |
| `http://localhost:3000/api-docs` | Swagger UI |
| `http://localhost:3000/api-docs.json` | Raw OpenAPI JSON |
| `http://localhost:3000/health` | Health check |

### Docker Deployment

Full stack (API + MySQL + mock enrichment service) with a single command:

```bash
# Copy environment file
cp .env.example .env

# Build and start all services
docker compose up --build

# Detached mode
docker compose up --build -d

# Follow API logs
docker compose logs -f api

# Stop all services
docker compose down

# Stop and remove volumes (⚠️ destroys data)
docker compose down -v
```

Services started:

| Service | URL | Description |
|---|---|---|
| API | `http://localhost:3000` | Main application |
| Swagger UI | `http://localhost:3000/api-docs` | Interactive API docs |
| Health | `http://localhost:3000/health` | Health check |
| MySQL | `localhost:3306` | Database |
| Mock Service | `http://localhost:4000` | Mock enrichment service |

On startup, the API container automatically:
1. Waits for MySQL healthcheck to pass
2. Runs `prisma migrate deploy`
3. Seeds the database with 3 sample users (idempotent)
4. Starts `node dist/server.js`

---

## Configuration

All configuration is validated at startup via **Zod**. Invalid values produce a detailed error and cause immediate exit (fail-fast).

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development` / `production` / `test` |
| `PORT` | `3000` | HTTP port |
| `API_PREFIX` | `/api` | Route prefix for user endpoints |
| `CORS_ORIGIN` | `*` | Allowed CORS origins |
| `DATABASE_URL` | — | MySQL connection string (**required**) |
| `ENRICHMENT_SERVICE_URL` | `http://localhost:4000` | Enrichment service base URL |
| `ENRICHMENT_TIMEOUT_MS` | `5000` | Enrichment HTTP timeout (ms) |
| `RETRY_MAX_ATTEMPTS` | `3` | Max retry attempts |
| `RETRY_BASE_DELAY_MS` | `300` | Initial retry delay (ms) |
| `RETRY_MAX_DELAY_MS` | `5000` | Max retry delay cap (ms) |
| `CB_FAILURE_THRESHOLD` | `50` | Circuit breaker failure % threshold |
| `CB_RESET_TIMEOUT_MS` | `30000` | Circuit breaker reset timeout (ms) |
| `CB_HALF_OPEN_SUCCESS_THRESHOLD` | `2` | Successful probes to close circuit |
| `CB_TIMEOUT_MS` | `5000` | Circuit breaker per-call timeout (ms) |
| `CB_VOLUME_THRESHOLD` | `5` | Min calls before CB can open |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | Max requests per window per IP |
| `LOG_LEVEL` | `info` | Pino log level |

---

## Testing

### Run All Tests

```bash
npm test
```

### Run Unit Tests Only

```bash
npm run test:unit
```

### Run Integration Tests Only

```bash
npm run test:integration
```

### Run with Coverage Report

```bash
npm run test:coverage
```

### Coverage Results

| Metric | Threshold | Achieved |
|---|---|---|
| Statements | 80% | **96.64%** ✅ |
| Branches | 70% | **80.21%** ✅ |
| Functions | 80% | **90.00%** ✅ |
| Lines | 80% | **96.60%** ✅ |

### Test Suites

| Suite | Type | Tests |
|---|---|---|
| `UserService.test.ts` | Unit | 14 |
| `UserRepository.test.ts` | Unit | 16 |
| `UnitOfWork.test.ts` | Unit | 4 |
| `EnrichmentService.test.ts` | Unit | 6 |
| `CircuitBreaker.test.ts` | Unit | 6 |
| `ErrorHandler.test.ts` | Unit | 10 |
| `Sanitizer.test.ts` | Unit | 6 |
| `users.test.ts` | Integration | 14 |
| `health.test.ts` | Integration | 6 |
| `enrichment.test.ts` | Integration | 6 |
| **Total** | | **88 tests** |

---

## Scripts Reference

| Script | Description |
|---|---|
| `npm run dev` | Start development server with hot-reload (ts-node-dev) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Start production server from compiled `dist/` |
| `npm run lint` | Run ESLint with zero warnings policy |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm test` | Run all tests |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run integration tests only |
| `npm run test:coverage` | Run tests with Istanbul coverage report |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Apply pending migrations |
| `npm run prisma:seed` | Seed database with sample data |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm run db:reset` | Reset and re-migrate database (⚠️ destructive) |

---

## Security

| Layer | Implementation |
|---|---|
| **HTTP Headers** | Helmet with custom CSP |
| **CORS** | Configurable allowed origins |
| **Rate Limiting** | 100 req/min per IP |
| **XSS Sanitization** | Deep-cleans all body strings via `xss` |
| **Input Validation** | Zod schemas — malformed requests rejected before business logic |
| **Non-root container** | API runs as `nodejs` user (UID 1001) |
| **PID 1 handling** | `dumb-init` for proper signal propagation in Docker |
| **Env validation** | Zod fail-fast on startup for misconfigured environments |
| **Error masking** | Stack traces never exposed in production responses |

---

## Deployment

1. Set production environment variables (at minimum: `DATABASE_URL`, `NODE_ENV=production`, `CORS_ORIGIN`).
2. Build the image: `docker build -t user-profile-api .`
3. Run database migrations: `npx prisma migrate deploy` (handled automatically by `docker-entrypoint.sh`).
4. The container runs as a non-root user — no `--privileged` flag required.
5. Expose `/health` to the platform health checker or load balancer.
6. Consider routing `/api-docs` through an auth layer in production environments.

---

## Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on pull requests and the development workflow.

See also:

- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- [SECURITY.md](./SECURITY.md)

---

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.

Demo video:
https://drive.google.com/file/d/1wi3XHoY9hMtCUJTTlvifHstJQyhpL734/view?usp=sharing

Live video:
https://drive.google.com/file/d/1LSlKipFZiDfdxDHfGzLFZiHh-jJv32In/view?usp=sharing
