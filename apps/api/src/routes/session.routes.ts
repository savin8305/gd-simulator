import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { sessionLimiter } from '../middleware/rateLimit';
import * as sessionService from '../services/session.service';
import { ServiceError } from '../services/auth.service';

const router = Router();

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const createSessionSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title must be at most 200 characters')
    .trim(),
  topic: z
    .string()
    .min(3, 'Topic must be at least 3 characters')
    .max(500, 'Topic must be at most 500 characters')
    .trim(),
  topicContext: z.string().max(2000).optional(),
  simulationContext: z.enum([
    'UG_PLACEMENT',
    'MBA_ADMISSION',
    'CORPORATE_HIRE',
    'GOVT_SERVICES',
    'DEBATE',
    'CASE_STUDY',
    'INTERVIEW',
  ]),
  maxParticipants: z.number().int().min(2).max(20).optional(),
  isPublic: z.boolean().optional(),
  scheduledAt: z.string().datetime().optional(),
  aiPersonaIds: z.array(z.string().uuid()).optional(),
});

// ---------------------------------------------------------------------------
// POST /api/sessions - Create a session
// ---------------------------------------------------------------------------
router.post(
  '/',
  authenticate,
  sessionLimiter,
  validate(createSessionSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const session = await sessionService.createSession(
        req.user!.userId,
        req.body,
      );
      res.status(201).json({ session });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Create session error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/sessions - List public sessions
// ---------------------------------------------------------------------------
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
      const status = req.query.status as string | undefined;

      const result = await sessionService.listSessions(
        undefined,
        status,
        page,
        limit,
      );
      res.json(result);
    } catch (err) {
      console.error('List sessions error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/sessions/history - User's session history
// ---------------------------------------------------------------------------
router.get(
  '/history',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));

      const result = await sessionService.getSessionHistory(
        req.user!.userId,
        page,
        limit,
      );
      res.json(result);
    } catch (err) {
      console.error('Session history error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/sessions/:id - Get session details
// ---------------------------------------------------------------------------
router.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const session = await sessionService.getSession(req.params.id);
      res.json({ session });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Get session error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/join - Join a session
// ---------------------------------------------------------------------------
router.post(
  '/:id/join',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const participant = await sessionService.joinSession(
        req.params.id,
        req.user!.userId,
      );
      res.json({ participant });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Join session error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/start - Start a session (host only)
// ---------------------------------------------------------------------------
router.post(
  '/:id/start',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const session = await sessionService.startSession(
        req.params.id,
        req.user!.userId,
      );
      res.json({ session });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Start session error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// POST /api/sessions/:id/end - End a session (host only)
// ---------------------------------------------------------------------------
router.post(
  '/:id/end',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const session = await sessionService.endSession(
        req.params.id,
        req.user!.userId,
      );
      res.json({ session });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('End session error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/sessions/:id/messages - Get session messages
// ---------------------------------------------------------------------------
router.get(
  '/:id/messages',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const cursor = req.query.cursor as string | undefined;
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));

      const result = await sessionService.getSessionMessages(
        req.params.id,
        cursor,
        limit,
      );
      res.json(result);
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Get messages error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

export default router;
