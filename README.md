# ArenaGD - AI-Powered Group Discussion Platform

A production-grade SaaS platform for practicing communication skills through real-time group discussions with AI participants.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand, Framer Motion |
| Backend | Node.js, Express, Socket.io |
| Database | PostgreSQL (Prisma ORM) |
| Cache/Queue | Redis, BullMQ |
| AI Engine | Multi-provider (Groq, OpenAI, Gemini) with circuit breaker & fallback |
| Auth | JWT (access + refresh tokens), bcrypt |

## Architecture

```
apps/
  web/          → Next.js frontend (port 3000)
  api/          → Express + Socket.io backend (port 4000)
packages/
  shared/       → TypeScript types, Zod validators, constants
  db/           → Prisma schema, client, seed data
  ai-engine/    → Multi-provider AI orchestration
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for full system design, database schema, and diagrams.

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- At least one AI API key (Groq recommended for free tier)

### 1. Clone & Install

```bash
npm install
```

### 2. Start Infrastructure

```bash
docker-compose up -d   # PostgreSQL + Redis
```

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys
```

### 4. Initialize Database

```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database
npm run db:seed        # Seed demo data
```

### 5. Run Development Servers

```bash
npm run dev            # Starts both frontend & backend
# OR run individually:
npm run dev:web        # Frontend on http://localhost:3000
npm run dev:api        # Backend on http://localhost:4000
```

## Key Features

### Real-Time Discussion Engine
- WebSocket-powered multi-participant rooms
- AI participants with unique personalities and traits
- Typing indicators, presence tracking, streaming responses
- Turn-based AI responses with natural timing

### Multi-Provider AI
- Groq (Llama 3.3 70B) — fast, free tier
- OpenAI (GPT-4o-mini) — high quality
- Google Gemini (2.0 Flash) — cost effective
- Automatic fallback chain with circuit breaker
- Per-user token tracking and limits

### AI Personas
- **Analytical Ankit** — Data-driven, logical, factual
- **Aggressive Aria** — Challenging, assertive, provocative
- **Empathetic Esha** — Compassionate, human-focused
- **Moderator Mohit** — Balanced, summarizing, pragmatic
- **Devil's Advocate Dev** — Contrarian, perspective-shifting

### Post-Session Analytics
- 5-axis skill scoring (Content, Communication, Confidence, Listening, Leadership)
- Strengths & weaknesses breakdown
- Sentiment analysis over time
- Improvement suggestions
- Session recording & playback

### SaaS Features
- Multi-tenant with subscription plans (Free / Pro / Team)
- Usage-based limits (sessions, AI tokens)
- Leaderboard & progress tracking
- Secure JWT authentication

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/refresh` | Refresh token |
| GET | `/api/auth/me` | Current user |
| POST | `/api/sessions` | Create session |
| GET | `/api/sessions` | List sessions |
| GET | `/api/sessions/:id` | Session details |
| POST | `/api/sessions/:id/join` | Join session |
| POST | `/api/sessions/:id/start` | Start discussion |
| POST | `/api/sessions/:id/end` | End discussion |
| GET | `/api/analytics/progress` | User progress |
| GET | `/api/analytics/leaderboard` | Rankings |
| GET | `/api/users/subscription` | Plan details |

## WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `session:join` | Client → Server | Join discussion room |
| `session:send-message` | Client → Server | Send message |
| `session:typing-start` | Client → Server | Start typing indicator |
| `session:message` | Server → Client | New message (user or AI) |
| `session:ai-responding` | Server → Client | AI is generating response |
| `session:participant-joined` | Server → Client | New participant |
| `session:ended` | Server → Client | Session completed |

## Environment Variables

See [.env.example](.env.example) for all configuration options.

## Database

The Prisma schema defines 9 models: User, Subscription, DiscussionSession, SessionParticipant, Message, AIPersona, EvaluationReport, UsageRecord, and Leaderboard.

```bash
npm run db:generate    # Regenerate Prisma client after schema changes
npm run db:push        # Sync schema to database
npm run db:seed        # Load demo data
```

## License

MIT
