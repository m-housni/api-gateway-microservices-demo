# API Gateway Microservices Demo

A production-style API gateway pattern built with **Node.js**, **Express**, and **Docker Compose**. The gateway acts as a single entry point, handling JWT authentication, rate limiting, and reverse-proxying requests to downstream microservices.

## Architecture

```
Client → API Gateway (:3000) → ┬── User Service  (:3001)
                                └── Order Service (:3002)
```

All client traffic flows through the gateway. The gateway validates JWT tokens, attaches user context via headers (`x-user-id`, `x-user-role`), and proxies requests to the appropriate upstream service. Services trust the gateway and never need to verify tokens themselves.

## Tech Stack

| Layer       | Technology                                                  |
| ----------- | ----------------------------------------------------------- |
| Runtime     | Node.js 20 (Alpine)                                        |
| Framework   | Express 4                                                   |
| Proxy       | express-http-proxy                                          |
| Auth        | JSON Web Tokens (jsonwebtoken)                              |
| Security    | Helmet, CORS, express-rate-limit                            |
| Logging     | Morgan (HTTP), Winston (application)                        |
| Containers  | Docker, Docker Compose                                      |
| Language    | ES Modules (`import`/`export`)                              |

## Project Structure

```
├── docker-compose.yml          # Orchestrates all services
├── .env                        # Environment variables (not committed)
├── .env.example                # Template for required env vars
├── gateway/                    # API Gateway
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── index.js            # Express app, middleware chain, routes
│       ├── middleware/
│       │   ├── auth.js         # JWT authentication middleware
│       │   └── errorHandler.js # Central error handler
│       └── routes/
│           ├── users.js        # Proxy → User Service
│           └── orders.js       # Proxy → Order Service
├── services/
│   ├── user-service/           # User microservice
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── src/
│   │       ├── index.js
│   │       ├── middleware/
│   │       │   └── errorHandler.js
│   │       └── routes/
│   │           └── users.js    # CRUD for users (in-memory)
│   └── order-service/          # Order microservice
│       ├── Dockerfile
│       ├── package.json
│       └── src/
│           ├── index.js
│           ├── middleware/
│           │   └── errorHandler.js
│           └── routes/
│               └── orders.js   # CRUD for orders (in-memory)
```

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)
- (Optional) [Node.js 20+](https://nodejs.org/) for running services outside Docker

## Getting Started

### 1. Clone and configure

```bash
git clone <repo-url> && cd api-gw-demo
cp .env.example .env
```

Edit `.env` and set a strong `JWT_SECRET`:

```
JWT_SECRET=change-me-to-a-strong-random-string
```

### 2. Start all services

```bash
docker compose up --build
```

The gateway will be available at **http://localhost:3000**.

### 3. Verify health

```bash
curl http://localhost:3000/health
# {"success":true,"data":{"status":"ok"}}
```

## API Reference

> All endpoints (except `/health`) require a valid JWT Bearer token in the `Authorization` header.

### Health Check

| Method | Path      | Auth | Description          |
| ------ | --------- | ---- | -------------------- |
| GET    | `/health` | No   | Gateway health check |

### Users (`/api/users`)

| Method | Path             | Auth | Description     |
| ------ | ---------------- | ---- | --------------- |
| GET    | `/api/users`     | Yes  | List all users  |
| GET    | `/api/users/:id` | Yes  | Get user by ID  |
| POST   | `/api/users`     | Yes  | Create a user   |

**Create user body:**

```json
{ "name": "Alice", "email": "alice@example.com", "role": "admin" }
```

### Orders (`/api/orders`)

| Method | Path              | Auth | Description                                     |
| ------ | ----------------- | ---- | ----------------------------------------------- |
| GET    | `/api/orders`     | Yes  | List orders (filtered by authenticated user)    |
| GET    | `/api/orders/:id` | Yes  | Get order by ID                                 |
| POST   | `/api/orders`     | Yes  | Create an order                                 |

**Create order body:**

```json
{ "product": "Laptop", "quantity": 1 }
```

### Response Format

All endpoints return a consistent JSON envelope:

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }
```

### Error Codes

| Code               | HTTP Status | Description                        |
| ------------------ | ----------- | ---------------------------------- |
| `UNAUTHORIZED`     | 401         | Missing or invalid JWT token       |
| `NOT_FOUND`        | 404         | Resource does not exist            |
| `VALIDATION_ERROR` | 400         | Missing or invalid request fields  |
| `RATE_LIMITED`     | 429         | Too many requests (100 per 15 min) |
| `BAD_GATEWAY`      | 502         | Upstream service unavailable       |
| `INTERNAL_ERROR`   | 500         | Unexpected server error            |

## Authentication

The gateway uses JWT Bearer token authentication. To make authenticated requests:

### 1. Generate a test token

```bash
node -e "
import jwt from 'jsonwebtoken';
const token = jwt.sign({ id: 1, role: 'admin' }, 'YOUR_JWT_SECRET');
console.log(token);
"
```

> Replace `YOUR_JWT_SECRET` with the value from your `.env` file.

### 2. Use the token

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/users
```

### How it works

1. The gateway's `authenticate` middleware extracts the token from the `Authorization: Bearer <token>` header.
2. The token is verified against `JWT_SECRET`.
3. On success, the decoded payload is attached to the request, and `x-user-id` / `x-user-role` headers are forwarded to upstream services.
4. On failure, a `401 UNAUTHORIZED` response is returned.

## Docker & Networking

All services run on a shared `app-network` bridge network and communicate by container name:

| Service       | Internal URL                  | Exposed Port (dev) |
| ------------- | ----------------------------- | ------------------- |
| gateway       | `http://gateway:3000`         | 3000                |
| user-service  | `http://user-service:3001`    | 3001                |
| order-service | `http://order-service:3002`   | 3002                |

### Useful commands

```bash
# Start in detached mode
docker compose up -d --build

# View logs
docker compose logs -f gateway

# Stop all services
docker compose down

# Rebuild a single service
docker compose build order-service
```

## Local Development (without Docker)

You can run each service individually for faster iteration:

```bash
# Terminal 1 — User Service
cd services/user-service
npm install
npm run dev

# Terminal 2 — Order Service
cd services/order-service
npm install
npm run dev

# Terminal 3 — Gateway
cd gateway
npm install
npm run dev
```

The `dev` scripts use `node --watch` for automatic restarts on file changes.

When running locally, set the service URLs as environment variables for the gateway:

```bash
USER_SERVICE_URL=http://localhost:3001 \
ORDER_SERVICE_URL=http://localhost:3002 \
JWT_SECRET=your-secret \
npm run dev
```

## Environment Variables

| Variable            | Service | Default                       | Description                       |
| ------------------- | ------- | ----------------------------- | --------------------------------- |
| `PORT`              | All     | 3000 / 3001 / 3002           | HTTP listen port                  |
| `NODE_ENV`          | All     | —                             | `development` enables stack traces|
| `JWT_SECRET`        | Gateway | —                             | Secret key for JWT verification   |
| `USER_SERVICE_URL`  | Gateway | `http://user-service:3001`    | User service upstream URL         |
| `ORDER_SERVICE_URL` | Gateway | `http://order-service:3002`   | Order service upstream URL        |

## Gateway Middleware Chain

Requests flow through middleware in this order:

```
CORS → Morgan (logging) → Helmet (security headers) → Rate Limit → Auth (per-route) → Proxy → Error Handler
```

## License

MIT
