# ArenaGD — Production SaaS Architecture

## System Overview

ArenaGD is a real-time group discussion simulation platform where users practice communication skills with AI participants. The system supports multi-user + multi-AI sessions, real-time streaming, post-session analytics, and SaaS subscription management.

---

## Architecture Diagram (Text)

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │              Next.js 14 (App Router, TypeScript)              │  │
│  │  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌───────────────┐  │  │
│  │  │ Landing  │ │Dashboard │ │Discussion │ │  Analytics    │  │  │
│  │  │  /Auth   │ │  /Lobby  │ │   Room    │ │  /Reports     │  │  │
│  │  └──────────┘ └──────────┘ └─────┬─────┘ └───────────────┘  │  │
│  │                                  │                            │  │
│  │                        WebSocket (Socket.io)                  │  │
│  └──────────────────────────────────┼────────────────────────────┘  │
└─────────────────────────────────────┼───────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        API GATEWAY / BACKEND                        │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │               Node.js + Express + Socket.io                   │  │
│  │                                                               │  │
│  │  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌───────────────┐  │  │
│  │  │Auth      │ │Session   │ │Real-Time  │ │Subscription   │  │  │
│  │  │Service   │ │Manager   │ │Engine     │ │& Billing      │  │  │
│  │  └──────────┘ └──────────┘ └─────┬─────┘ └───────────────┘  │  │
│  │                                  │                            │  │
│  │  ┌───────────────────────────────┴────────────────────────┐  │  │
│  │  │              AI ORCHESTRATION LAYER                     │  │  │
│  │  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────────────┐  │  │  │
│  │  │  │ Groq   │ │OpenAI  │ │Gemini  │ │ Local/Custom   │  │  │  │
│  │  │  │Provider│ │Provider│ │Provider│ │   Provider     │  │  │  │
│  │  │  └────────┘ └────────┘ └────────┘ └────────────────┘  │  │  │
│  │  │  Circuit Breaker → Rate Limiter → Token Tracker        │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────────┐ │
│  │ PostgreSQL   │  │    Redis      │  │     S3 / Object Store    │ │
│  │ (Prisma ORM) │  │  (Bull MQ)   │  │  (Session Recordings)    │ │
│  │              │  │              │  │                           │ │
│  │ • Users      │  │ • Sessions   │  │ • Audio recordings       │ │
│  │ • Sessions   │  │ • Presence   │  │ • Exported reports       │ │
│  │ • Messages   │  │ • Rate Limits│  │ • User uploads           │ │
│  │ • Analytics  │  │ • Job Queue  │  │                           │ │
│  │ • Billing    │  │ • Cache      │  │                           │ │
│  └──────────────┘  └──────────────┘  └───────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Core Tables

```
┌─────────────────────┐     ┌──────────────────────┐
│       users          │     │   subscriptions       │
├─────────────────────┤     ├──────────────────────┤
│ id (UUID, PK)       │────→│ id (UUID, PK)        │
│ email (unique)      │     │ userId (FK)           │
│ passwordHash        │     │ plan (FREE/PRO/TEAM)  │
│ name                │     │ status                │
│ avatarUrl           │     │ tokensUsed            │
│ role (USER/ADMIN)   │     │ tokensLimit           │
│ emailVerified       │     │ sessionsUsed          │
│ provider (local/    │     │ sessionsLimit         │
│   google/github)    │     │ currentPeriodStart    │
│ providerId          │     │ currentPeriodEnd      │
│ createdAt           │     │ stripeCustomerId      │
│ updatedAt           │     │ stripeSubscriptionId  │
└─────────────────────┘     └──────────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────┐     ┌──────────────────────┐
│ discussion_sessions  │     │ session_participants  │
├─────────────────────┤     ├──────────────────────┤
│ id (UUID, PK)       │────→│ id (UUID, PK)        │
│ hostId (FK→users)   │     │ sessionId (FK)       │
│ title               │     │ userId (FK, nullable) │
│ topic               │     │ aiPersonaId (FK,null) │
│ topicContext         │     │ role (HOST/MEMBER/AI) │
│ simulationContext    │     │ joinedAt             │
│ status (WAITING/    │     │ leftAt               │
│   ACTIVE/COMPLETED) │     └──────────────────────┘
│ maxParticipants     │
│ isPublic            │              │
│ scheduledAt         │              │ 1:N
│ startedAt           │              ▼
│ endedAt             │     ┌──────────────────────┐
│ recordingUrl        │     │      messages         │
│ createdAt           │     ├──────────────────────┤
└─────────────────────┘     │ id (UUID, PK)        │
                            │ sessionId (FK)       │
                            │ participantId (FK)   │
                            │ content              │
                            │ messageType (TEXT/   │
                            │   SYSTEM/AI_FEEDBACK)│
                            │ metadata (JSON)      │
                            │ createdAt            │
                            └──────────────────────┘

┌─────────────────────┐     ┌──────────────────────┐
│    ai_personas       │     │ evaluation_reports    │
├─────────────────────┤     ├──────────────────────┤
│ id (UUID, PK)       │     │ id (UUID, PK)        │
│ name                │     │ sessionId (FK)       │
│ role                │     │ userId (FK)          │
│ personality         │     │ overallScore         │
│ description         │     │ contentLogic         │
│ systemPrompt        │     │ communication        │
│ avatarUrl           │     │ confidence           │
│ voiceId             │     │ listening            │
│ traits (JSON)       │     │ leadership           │
│ isDefault           │     │ strengths (JSON)     │
│ createdBy (FK,null) │     │ weaknesses (JSON)    │
│ createdAt           │     │ suggestions (JSON)   │
└─────────────────────┘     │ sentimentData (JSON) │
                            │ transcript (JSON)    │
                            │ summary              │
┌─────────────────────┐     │ verdict              │
│   usage_records      │     │ createdAt            │
├─────────────────────┤     └──────────────────────┘
│ id (UUID, PK)       │
│ userId (FK)         │     ┌──────────────────────┐
│ type (AI_TOKENS/    │     │    leaderboard       │
│   SESSION/RECORDING)│     ├──────────────────────┤
│ amount              │     │ id (UUID, PK)        │
│ provider            │     │ userId (FK)          │
│ model               │     │ totalSessions        │
│ sessionId (FK,null) │     │ avgScore             │
│ metadata (JSON)     │     │ bestScore            │
│ createdAt           │     │ streak               │
│                     │     │ rank                 │
└─────────────────────┘     │ updatedAt            │
                            └──────────────────────┘
```

---

## Folder Structure

```
gd-simulator/
├── apps/
│   ├── web/                          # Next.js 14 Frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   │   ├── (auth)/           # Auth routes (login, register)
│   │   │   │   ├── (marketing)/      # Landing, pricing, about
│   │   │   │   ├── dashboard/        # User dashboard
│   │   │   │   ├── session/          # Discussion session pages
│   │   │   │   │   ├── [id]/         # Active session room
│   │   │   │   │   └── new/          # Create session
│   │   │   │   ├── analytics/        # Reports & progress
│   │   │   │   ├── leaderboard/      # Rankings
│   │   │   │   ├── settings/         # User settings
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx          # Landing page
│   │   │   ├── components/
│   │   │   │   ├── ui/               # Base UI (Button, Input, Card...)
│   │   │   │   ├── layout/           # Header, Sidebar, Footer
│   │   │   │   ├── session/          # Discussion room components
│   │   │   │   ├── analytics/        # Charts, scorecards
│   │   │   │   └── marketing/        # Landing page sections
│   │   │   ├── hooks/                # Custom React hooks
│   │   │   ├── lib/                  # Client utilities
│   │   │   │   ├── api.ts            # API client
│   │   │   │   ├── socket.ts         # Socket.io client
│   │   │   │   └── auth.ts           # Auth utilities
│   │   │   ├── stores/               # Zustand state management
│   │   │   └── styles/
│   │   ├── public/
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                          # Node.js Backend
│       ├── src/
│       │   ├── server.ts             # Entry point
│       │   ├── config/               # Environment & app config
│       │   ├── routes/               # Express route handlers
│       │   │   ├── auth.routes.ts
│       │   │   ├── session.routes.ts
│       │   │   ├── user.routes.ts
│       │   │   ├── analytics.routes.ts
│       │   │   └── subscription.routes.ts
│       │   ├── middleware/            # Auth, rate limiting, validation
│       │   ├── services/             # Business logic
│       │   │   ├── auth.service.ts
│       │   │   ├── session.service.ts
│       │   │   ├── analytics.service.ts
│       │   │   └── subscription.service.ts
│       │   ├── socket/               # Real-time engine
│       │   │   ├── index.ts          # Socket.io setup
│       │   │   ├── handlers/         # Event handlers
│       │   │   │   ├── session.handler.ts
│       │   │   │   ├── message.handler.ts
│       │   │   │   └── presence.handler.ts
│       │   │   └── rooms.ts          # Room management
│       │   ├── jobs/                 # Background job processors
│       │   │   ├── evaluation.job.ts
│       │   │   └── recording.job.ts
│       │   └── utils/
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── shared/                       # Shared types & utilities
│   │   ├── src/
│   │   │   ├── types/                # TypeScript interfaces
│   │   │   ├── constants/            # Shared constants
│   │   │   ├── validators/           # Zod schemas
│   │   │   └── index.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── db/                           # Database package
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Full schema
│   │   │   ├── migrations/
│   │   │   └── seed.ts               # Seed data
│   │   ├── src/
│   │   │   └── index.ts              # Prisma client export
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── ai-engine/                    # AI Orchestration
│       ├── src/
│       │   ├── providers/            # Provider implementations
│       │   │   ├── base.provider.ts
│       │   │   ├── groq.provider.ts
│       │   │   ├── openai.provider.ts
│       │   │   ├── gemini.provider.ts
│       │   │   └── index.ts
│       │   ├── orchestrator.ts       # Provider selection & routing
│       │   ├── persona.ts            # AI personality engine
│       │   ├── evaluator.ts          # Session evaluation
│       │   ├── token-tracker.ts      # Usage tracking
│       │   └── index.ts
│       ├── tsconfig.json
│       └── package.json
│
├── turbo.json                        # Turborepo config
├── package.json                      # Root workspace
├── .env.example
├── docker-compose.yml                # PostgreSQL + Redis
└── ARCHITECTURE.md
```

---

## Step-by-Step Implementation Plan

### Phase 1: Foundation (Infrastructure)
1. Initialize Turborepo monorepo
2. Set up PostgreSQL + Redis with Docker Compose
3. Define Prisma schema with all tables
4. Build shared types package
5. Configure TypeScript, ESLint, environment

### Phase 2: Backend Core
1. Express server with middleware (CORS, auth, rate limiting)
2. JWT authentication (register, login, refresh, OAuth stubs)
3. Session CRUD API (create, join, list, manage)
4. Socket.io real-time engine (rooms, messaging, presence)
5. AI orchestration layer with multi-provider support

### Phase 3: AI Engine
1. Abstract provider interface
2. Implement Groq, OpenAI-compatible, Gemini providers
3. Dynamic provider selection (cost, latency, availability)
4. AI persona system (personality prompts, traits, behavior)
5. Real-time streaming responses
6. Token usage tracking per user

### Phase 4: Frontend
1. Next.js app with App Router
2. Authentication flows (login, register, OAuth)
3. Dashboard with session history & quick-start
4. Session creation wizard (topic, AI personas, settings)
5. Real-time discussion room (WebSocket-connected)
6. Post-session analytics & scorecard
7. Leaderboard & progress tracking

### Phase 5: SaaS Features
1. Subscription plans (Free / Pro / Team)
2. Usage limits & enforcement
3. Stripe integration stubs
4. Session recording & playback
5. AI-generated session summaries

### Phase 6: Polish
1. Responsive UI, animations, loading states
2. Error boundaries, retry logic
3. Performance optimization (connection pooling, caching)
4. Security hardening (rate limiting, input validation)
5. Documentation & deployment config

---

## Key Design Decisions

### Multi-Tenancy
- Row-level isolation using `userId` foreign keys
- Subscription-aware middleware checks usage limits before operations

### Real-Time Architecture
- Socket.io for bidirectional communication
- Each discussion session = one Socket.io room
- Server-side turn management and moderation
- AI responses streamed token-by-token to all participants

### AI Provider Strategy
- Abstract `AIProvider` interface — all providers implement `generateResponse()` and `streamResponse()`
- Orchestrator selects provider based on: user preference → cost → latency → availability
- Circuit breaker pattern: if a provider fails 3x, skip it for 60s
- Token tracking per request, aggregated per user per billing period

### Scaling Strategy
- Stateless API servers (horizontal scaling behind load balancer)
- Redis for session state & pub/sub (enables multi-server Socket.io)
- PostgreSQL connection pooling via PgBouncer
- Background jobs via BullMQ (evaluations, recordings)
- CDN for static assets (Next.js built-in)
