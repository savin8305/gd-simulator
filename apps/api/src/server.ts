import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { config } from './config';
import { apiLimiter } from './middleware/rateLimit';
import { initializeSocketServer } from './socket';
import { setAIOrchestrator } from './socket/handlers/message.handler';

// Route modules
import authRoutes from './routes/auth.routes';
import sessionRoutes from './routes/session.routes';
import userRoutes from './routes/user.routes';
import analyticsRoutes from './routes/analytics.routes';

// ---------------------------------------------------------------------------
// Express application setup
// ---------------------------------------------------------------------------

const app = express();

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Request logging
if (config.nodeEnv !== 'test') {
  app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Global rate limiter
app.use(apiLimiter);

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
  });
});

// ---------------------------------------------------------------------------
// Route mounting
// ---------------------------------------------------------------------------

app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);

// ---------------------------------------------------------------------------
// 404 handler
// ---------------------------------------------------------------------------

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error('[Server] Unhandled error:', err);
    res.status(500).json({
      error:
        config.nodeEnv === 'production'
          ? 'Internal server error'
          : err.message,
    });
  },
);

// ---------------------------------------------------------------------------
// HTTP + Socket.io server
// ---------------------------------------------------------------------------

const httpServer = http.createServer(app);
const io = initializeSocketServer(httpServer);

// ---------------------------------------------------------------------------
// AI Orchestrator initialization
// ---------------------------------------------------------------------------

async function initializeAI(): Promise<void> {
  try {
    // Dynamically import the ai-engine package. The package may export
    // an orchestrator class or factory; we attempt the most common patterns.
    const aiEngine = await import('@arenagd/ai-engine');

    // If the package exports an Orchestrator class or createOrchestrator factory
    if (aiEngine && typeof aiEngine === 'object') {
      const Orchestrator =
        (aiEngine as Record<string, unknown>).Orchestrator ??
        (aiEngine as Record<string, unknown>).AIOrchestrator ??
        (aiEngine as Record<string, unknown>).default;

      if (typeof Orchestrator === 'function') {
        const providers: Array<{ name: string; apiKey: string; enabled: boolean }> = [];

        if (config.ai.groqApiKey) {
          providers.push({ name: 'groq', apiKey: config.ai.groqApiKey, enabled: true });
        }
        if (config.ai.openaiApiKey) {
          providers.push({ name: 'openai', apiKey: config.ai.openaiApiKey, enabled: true });
        }
        if (config.ai.geminiApiKey) {
          providers.push({ name: 'gemini', apiKey: config.ai.geminiApiKey, enabled: true });
        }

        if (providers.length > 0) {
          const orchestrator = new (Orchestrator as new (config: unknown) => unknown)({
            providers,
          });
          setAIOrchestrator(orchestrator as Parameters<typeof setAIOrchestrator>[0]);
          console.log(
            `[AI] Orchestrator initialized with ${providers.length} provider(s): ${providers.map((p) => p.name).join(', ')}`,
          );
        } else {
          console.warn('[AI] No AI provider API keys configured. AI responses will be disabled.');
        }
      } else {
        console.warn('[AI] ai-engine package does not export a recognized orchestrator. AI responses will be disabled.');
      }
    }
  } catch (err) {
    console.warn('[AI] Failed to initialize AI engine:', (err as Error).message);
    console.warn('[AI] AI responses will be disabled.');
  }
}

// ---------------------------------------------------------------------------
// Server startup
// ---------------------------------------------------------------------------

async function start(): Promise<void> {
  await initializeAI();

  httpServer.listen(config.port, () => {
    console.log(`[Server] ArenaGD API running on port ${config.port} (${config.nodeEnv})`);
    console.log(`[Server] Health check: http://localhost:${config.port}/api/health`);
  });
}

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

async function shutdown(signal: string): Promise<void> {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);

  // Close Socket.io connections
  io.close();

  // Close HTTP server
  httpServer.close(() => {
    console.log('[Server] HTTP server closed.');
  });

  // Allow up to 10 seconds for in-flight requests
  setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export { app, httpServer, io };
