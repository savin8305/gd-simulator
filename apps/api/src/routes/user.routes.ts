import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { prisma } from '@arenagd/db';
import * as subscriptionService from '../services/subscription.service';
import { ServiceError } from '../services/auth.service';

const router = Router();

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const updateProfileSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .trim()
    .optional(),
  avatarUrl: z.string().url('Invalid URL').nullable().optional(),
});

// ---------------------------------------------------------------------------
// GET /api/users/profile - Get own profile
// ---------------------------------------------------------------------------
router.get(
  '/profile',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          provider: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({ user });
    } catch (err) {
      console.error('Get profile error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// PATCH /api/users/profile - Update profile
// ---------------------------------------------------------------------------
router.patch(
  '/profile',
  authenticate,
  validate(updateProfileSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, avatarUrl } = req.body;

      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;

      if (Object.keys(data).length === 0) {
        res.status(400).json({ error: 'No fields to update' });
        return;
      }

      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data,
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          provider: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      res.json({ user });
    } catch (err) {
      console.error('Update profile error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/users/subscription - Get subscription details
// ---------------------------------------------------------------------------
router.get(
  '/subscription',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const subscription = await subscriptionService.getSubscription(
        req.user!.userId,
      );
      res.json({ subscription });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Get subscription error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

// ---------------------------------------------------------------------------
// GET /api/users/usage - Get current usage stats
// ---------------------------------------------------------------------------
router.get(
  '/usage',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const usage = await subscriptionService.getUsageSummary(
        req.user!.userId,
      );
      res.json({ usage });
    } catch (err) {
      if (err instanceof ServiceError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      console.error('Get usage error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
);

export default router;
