# ♟️ Chesscast Platform

A comprehensive platform for broadcasting and analyzing chess matches with **human-like** simulated move times based on player archetypes. Create live broadcasts from static PGN files, where moves are played out in real-time with realistic timing derived from Stockfish engine analysis and player-specific behavioral models.

## 📸 Interface Screenshots

<details>
<summary><b>🔍 Click to expand gallery (6 Screenshots)</b></summary>
<br>

1. **Main Broadcast Screen**
   ![Main Screen](assets/main.png)

2. **The Broadcast Page**
   ![Watch](assets/watch.png)

3. **Analysis Board & Move Tree**
   ![Analysis](assets/analysis.png)

4. **Create your own Broadcast**
   ![New](assets/new.png)

5. **Homepage**
   ![Homepage](assets/home.png)

6. **Optimized for Mobile Devices**
   ![Mobile](assets/mobile.png)

</details>

## ✨ Features

- **Live Match Broadcasting** — Upload a PGN and watch it play out in real-time with realistic move times
- **Player Archetypes** — AI-driven archetype assignment (e.g., "Tactical Berserker", "Speed Demon", "Perfectionist") using Google Gemini
- **Stockfish-Powered Analysis** — Deep engine analysis for position complexity and evaluation
- **Real-Time Updates** — WebSocket-based live move broadcasting to all connected viewers
- **User Analysis Mode** — Explore variations, save analysis branches, and share move trees
- **Time Control Support** — Simulate classical, rapid, and blitz time controls with increments and bonus time

## 🏗️ Architecture

The platform is built as a **microservices architecture** with the following components:

| Service | Technology | Description |
|---|---|---|
| **Backend** | NestJS 11 + Bun | Central API, JWT authentication, WebSocket gateway, and job coordination |
| **Frontend** | Next.js 16 (React 19) | Interactive UI for watching broadcasts and performing analysis |
| **Go Worker** | Go 1.25+ + Stockfish | High-performance chess engine analysis and move simulation service |
| **Database** | PostgreSQL 17 | Persistent storage for users, matches, players, and analysis |
| **Cache / Queue** | Redis 7 | BullMQ queues, caching, and Socket.IO adapter |

## 🚀 Quick Start

### Prerequisites

- **Docker** and **Docker Compose**
- **Bun** (for local backend/frontend development)
- **Go 1.25+** and **Stockfish 16+** (only if running worker locally)

---

### 🐳 Running with Docker (Easiest)

Database settings are pre-configured inside `docker-compose.yml` (demo credentials, for local use only). The two secrets are not: the backend and the worker refuse to start without them.

```bash
# Clone the repository
git clone https://github.com/2017Knight2017/Chesscast.git
cd Chesscast

# Create .env with fresh secrets (never commit it)
cp .env.example .env
sed -i.bak "s/^JWTKEY=.*/JWTKEY=$(openssl rand -hex 32)/; s/^WORKER_SECRET=.*/WORKER_SECRET=$(openssl rand -hex 32)/" .env && rm .env.bak

# Optional: put GEMINI_KEY=... into .env for AI archetype generation

# Start all services (Database, Redis, Backend, Frontend, Worker, Nginx)
docker compose up -d --build

# Access the application on http://localhost

```

---

### 💻 Running Locally (Development Mode)

If you want to develop services locally with hot-reload, you still need Docker to run the database and cache. Also you should rename all .env.example files into .env for them to be read as the environment variables.

#### 1. Start Infrastructure Dependencies

```bash
# Spin up only PostgreSQL and Redis in the background
docker compose up db redis -d

```

#### 2. Backend Setup

```bash
cd backend
bun install
bun run migrate          # Apply Prisma migrations (prisma db migrate)
bun run seed.ts          # Hydrate database with player's names
bun run start:dev        # Start NestJS development server

```

#### 3. Frontend Setup

```bash
cd frontend
bun install
bun run dev              # Start Next.js development server on http://localhost:3000

```

#### 4. Go Worker Setup

Ensure Stockfish is installed on your machine (`brew install stockfish` or `sudo apt install stockfish`).

```bash
cd worker_go
# Set STOCKFISH_PATH and WORKER_SECRET in worker_go/.env (WORKER_SECRET must match the backend's)
go run main.go worker.go

```

## 🔐 Security notes

- Internal endpoint `POST /matches/:id/report` accepts only requests with the `X-Worker-Secret` header; `POST /matches/:id/start` requires the match author's JWT.
- `JWTKEY` and `WORKER_SECRET` have no defaults: the services fail fast when they are missing.
- The JWT is kept in an `httpOnly` cookie (set `COOKIE_SECURE=true` for the frontend when serving over HTTPS) and is never exposed to browser JavaScript.
- CORS and Socket.IO accept only origins listed in `CORS_ORIGINS`. Auth endpoints are rate-limited, request bodies are validated and size-limited.
- PostgreSQL and Redis are not published on the host.
- `docker-compose.yml` still uses demo database credentials (`DBPASSWORD`); change them before any real deployment, and put the site behind TLS.

## ⚠️ Known limitations

- The Go worker reads the BullMQ list directly instead of using a BullMQ-compatible client, so the retry and backoff options set by the backend are not applied to analysis jobs (the worker retries only the final report to the backend and deletes finished job records).
- The auth rate limit relies on `X-Forwarded-For`; the backend port is published in compose, so a client talking to it directly could spoof the header. Do not publish port 3001 in production.
- Redis has no password (it is reachable only inside the compose network).
- The frontend container runs the Next.js dev server.
- Test coverage is small: unit tests cover the worker's helpers, request validation and the worker guard; the timing model itself is not yet covered.

## 📁 Project Structure

```text
.
├── backend/           # NestJS + Bun (API and WebSocket Gateway)
├── frontend/          # Next.js 16 (React 19) Application
├── worker_go/         # Golang Simulation Engine
├── nginx/             # Reverse Proxy configuration
├── DOCUMENTATION.md   # Comprehensive technical documentation
└── README.md          # This file
```

## 📄 Sources

Chessground and sound effects are made by [Lichess](https://github.com/lichess-org).
Gemini AI is made by [Google](https://ai.google.dev/gemini-api/docs).

## 📚 Additional Resources

- [DOCUMENTATION.md](./DOCUMENTATION.md) — Comprehensive technical documentation
- [Nginx Configuration](./nginx/default.conf) — Reverse proxy setup

## 📄 License

This project is licensed under **GNU Public License v3.0**.