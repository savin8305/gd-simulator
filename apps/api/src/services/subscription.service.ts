import { prisma } from '@arenagd/db';
import { ServiceError } from './auth.service';

/**
 * Plan limits keyed by plan name.
 * A value of -1 means unlimited.
 */
const PLAN_LIMITS: Record<string, { sessions: number; tokens: number }> = {
  FREE: { sessions: 5, tokens: 10000 },
  PRO: { sessions: -1, tokens: 500000 },
  TEAM: { sessions: -1, tokens: -1 },
};

interface UsageCheckResult {
  allowed: boolean;
  remaining: number;
  limit: number;
}

/**
 * Retrieves the current subscription for a user.
 */
export async function getSubscription(
  userId: string,
): Promise<Record<string, unknown>> {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    throw new ServiceError('Subscription not found', 404);
  }

  return subscription;
}

/**
 * Checks whether a user has remaining capacity for a given usage type.
 *
 * @param userId - The user whose subscription to check.
 * @param type - Either 'session' or 'tokens'.
 * @param amount - For token checks, the number of tokens to consume (default 1).
 * @returns An object indicating whether the operation is allowed, the remaining
 *          quota, and the plan limit.
 */
export async function checkUsageLimit(
  userId: string,
  type: 'session' | 'tokens',
  amount: number = 1,
): Promise<UsageCheckResult> {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    throw new ServiceError('Subscription not found', 404);
  }

  if (type === 'session') {
    const limit = subscription.sessionsLimit;
    if (limit === -1) {
      return { allowed: true, remaining: Infinity, limit: -1 };
    }
    const remaining = limit - subscription.sessionsUsed;
    return {
      allowed: remaining >= amount,
      remaining: Math.max(0, remaining),
      limit,
    };
  }

  // type === 'tokens'
  const limit = subscription.tokensLimit;
  if (limit === -1) {
    return { allowed: true, remaining: Infinity, limit: -1 };
  }
  const remaining = limit - subscription.tokensUsed;
  return {
    allowed: remaining >= amount,
    remaining: Math.max(0, remaining),
    limit,
  };
}

/**
 * Increments a usage counter on the user's subscription.
 *
 * @param userId - The user whose usage to increment.
 * @param type - Either 'session' or 'tokens'.
 * @param amount - The amount to increment by.
 */
export async function incrementUsage(
  userId: string,
  type: 'session' | 'tokens',
  amount: number = 1,
): Promise<void> {
  const field = type === 'session' ? 'sessionsUsed' : 'tokensUsed';

  await prisma.subscription.update({
    where: { userId },
    data: {
      [field]: { increment: amount },
    },
  });
}

/**
 * Upgrades (or downgrades) a user's subscription plan.
 *
 * Updates the plan name and adjusts the session/token limits to match
 * the new plan's configuration. Usage counters are preserved.
 */
export async function upgradePlan(
  userId: string,
  plan: string,
): Promise<Record<string, unknown>> {
  const limits = PLAN_LIMITS[plan];
  if (!limits) {
    throw new ServiceError(`Unknown plan: ${plan}`, 400);
  }

  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    throw new ServiceError('Subscription not found', 404);
  }

  const updated = await prisma.subscription.update({
    where: { userId },
    data: {
      plan,
      sessionsLimit: limits.sessions,
      tokensLimit: limits.tokens,
      status: 'ACTIVE',
    },
  });

  return updated;
}

/**
 * Returns a summary of the user's current usage relative to their plan limits.
 */
export async function getUsageSummary(
  userId: string,
): Promise<Record<string, unknown>> {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    throw new ServiceError('Subscription not found', 404);
  }

  const now = new Date();
  const periodEnd = new Date(subscription.currentPeriodEnd);
  const diffMs = periodEnd.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  return {
    plan: subscription.plan,
    status: subscription.status,
    sessionsUsed: subscription.sessionsUsed,
    sessionsLimit: subscription.sessionsLimit,
    tokensUsed: subscription.tokensUsed,
    tokensLimit: subscription.tokensLimit,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    daysRemaining,
  };
}
