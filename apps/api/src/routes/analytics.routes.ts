import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import * as analyticsService from '../services/analytics.service';
import { ServiceError } from '../services/auth.service';

const router = Router();

// ---------------------------------------------------------------------------
// GET /api/analytics/sessions/:sessionId - Get evaluation for a session
// ---------------------------------------------------------------------------
router.get(
  '/sessions/:sessionId',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const evaluation = await analyticsService.getEvaluation(
        req.params.sessionId,
        req.user!.userId,
      );
      res.json({ evaluation });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Get evaluation error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/analytics/progress - Get user's progress over time
// ---------------------------------------------------------------------------
router.get(
  '/progress',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const progress = await analyticsService.getUserProgress(
        req.user!.userId,
      );
      res.json({ progress });
    } catch (err) {
      console.error('Get progress error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/analytics/leaderboard - Get leaderboard
// ---------------------------------------------------------------------------
router.get(
  '/leaderboard',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
      const offset = Math.max(0, parseInt(req.query.offset as string) || 0);

      const result = await analyticsService.getLeaderboard(limit, offset);
      res.json(result);
    } catch (err) {
      console.error('Get leaderboard error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

export default router;
