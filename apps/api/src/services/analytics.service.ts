import { prisma } from '@arenagd/db';
import type { EvaluationReport, DetailedScores } from '@arenagd/shared';
import { ServiceError } from './auth.service';

/**
 * Persists an evaluation report for a user's performance in a session.
 */
export async function saveEvaluation(
  sessionId: string,
  userId: string,
  report: Omit<EvaluationReport, 'id' | 'sessionId' | 'userId' | 'createdAt'>,
): Promise<Record<string, unknown>> {
  const existing = await prisma.evaluation.findFirst({
    where: { sessionId, userId },
  });

  if (existing) {
    throw new ServiceError('Evaluation already exists for this session and user', 409);
  }

  const evaluation = await prisma.evaluation.create({
    data: {
      sessionId,
      userId,
      overallScore: report.overallScore,
      scores: report.scores as Record<string, unknown>,
      strengths: report.strengths,
      weaknesses: report.weaknesses,
      suggestions: report.suggestions,
      missedOpportunities: report.missedOpportunities,
      sentimentAnalysis: report.sentimentAnalysis as Record<string, unknown>,
      summary: report.summary,
      verdict: report.verdict,
    },
  });

  await updateLeaderboard(userId);

  return evaluation;
}

/**
 * Retrieves the evaluation report for a specific user in a session.
 */
export async function getEvaluation(
  sessionId: string,
  userId: string,
): Promise<Record<string, unknown>> {
  const evaluation = await prisma.evaluation.findFirst({
    where: { sessionId, userId },
  });

  if (!evaluation) {
    throw new ServiceError('Evaluation not found', 404);
  }

  return evaluation;
}

/**
 * Aggregates evaluation scores across all sessions for a user,
 * returning trend data and averages.
 */
export async function getUserProgress(
  userId: string,
): Promise<Record<string, unknown>> {
  const evaluations = await prisma.evaluation.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: {
      overallScore: true,
      scores: true,
      createdAt: true,
      sessionId: true,
    },
  });

  if (evaluations.length === 0) {
    return {
      userId,
      totalSessions: 0,
      averageOverallScore: 0,
      bestOverallScore: 0,
      averageScores: {
        contentLogic: 0,
        communication: 0,
        confidence: 0,
        listening: 0,
        leadership: 0,
      },
      recentTrend: 'stable' as const,
      streak: 0,
      lastSessionAt: null,
      history: [],
    };
  }

  const overallScores = evaluations.map((e) => e.overallScore);
  const averageOverallScore =
    overallScores.reduce((sum, s) => sum + s, 0) / overallScores.length;
  const bestOverallScore = Math.max(...overallScores);

  const scoreKeys: (keyof DetailedScores)[] = [
    'contentLogic',
    'communication',
    'confidence',
    'listening',
    'leadership',
  ];

  const averageScores: Record<string, number> = {};
  for (const key of scoreKeys) {
    const values = evaluations.map((e) => {
      const scores = e.scores as Record<string, number> | null;
      return scores?.[key] ?? 0;
    });
    averageScores[key] =
      values.reduce((sum, v) => sum + v, 0) / values.length;
  }

  const recentTrend = computeTrend(overallScores);

  const streak = await computeStreak(userId);

  const lastSession = evaluations[evaluations.length - 1];

  const history = evaluations.map((e) => ({
    sessionId: e.sessionId,
    overallScore: e.overallScore,
    scores: e.scores,
    createdAt: e.createdAt,
  }));

  return {
    userId,
    totalSessions: evaluations.length,
    averageOverallScore: Math.round(averageOverallScore * 100) / 100,
    bestOverallScore,
    averageScores,
    recentTrend,
    streak,
    lastSessionAt: lastSession.createdAt,
    history,
  };
}

/**
 * Returns a ranked leaderboard of users based on average evaluation scores.
 */
export async function getLeaderboard(
  limit: number = 20,
  offset: number = 0,
): Promise<{ entries: Record<string, unknown>[]; total: number }> {
  const [entries, total] = await Promise.all([
    prisma.leaderboardEntry.findMany({
      skip: offset,
      take: limit,
      orderBy: { avgScore: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    }),
    prisma.leaderboardEntry.count(),
  ]);

  const ranked = entries.map((entry, index) => ({
    ...entry,
    rank: offset + index + 1,
  }));

  return { entries: ranked, total };
}

/**
 * Recalculates and upserts a user's leaderboard entry based on
 * all their evaluation data.
 */
export async function updateLeaderboard(userId: string): Promise<void> {
  const evaluations = await prisma.evaluation.findMany({
    where: { userId },
    select: {
      overallScore: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  if (evaluations.length === 0) {
    return;
  }

  const scores = evaluations.map((e) => e.overallScore);
  const avgScore =
    Math.round((scores.reduce((s, v) => s + v, 0) / scores.length) * 100) / 100;
  const bestScore = Math.max(...scores);
  const totalSessions = evaluations.length;
  const streak = await computeStreak(userId);

  await prisma.leaderboardEntry.upsert({
    where: { userId },
    update: {
      totalSessions,
      avgScore,
      bestScore,
      streak,
    },
    create: {
      userId,
      totalSessions,
      avgScore,
      bestScore,
      streak,
    },
  });
}

/**
 * Computes a trend label by comparing the average of recent scores
 * to the average of earlier scores.
 */
function computeTrend(
  scores: number[],
): 'improving' | 'stable' | 'declining' {
  if (scores.length < 3) {
    return 'stable';
  }

  const midpoint = Math.floor(scores.length / 2);
  const earlier = scores.slice(0, midpoint);
  const recent = scores.slice(midpoint);

  const earlierAvg = earlier.reduce((s, v) => s + v, 0) / earlier.length;
  const recentAvg = recent.reduce((s, v) => s + v, 0) / recent.length;

  const diff = recentAvg - earlierAvg;
  const threshold = 2;

  if (diff > threshold) return 'improving';
  if (diff < -threshold) return 'declining';
  return 'stable';
}

/**
 * Computes a consecutive-day participation streak for the user
 * by examining evaluation timestamps.
 */
async function computeStreak(userId: string): Promise<number> {
  const evaluations = await prisma.evaluation.findMany({
    where: { userId },
    select: { createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  if (evaluations.length === 0) return 0;

  const dates = [
    ...new Set(
      evaluations.map((e) => e.createdAt.toISOString().split('T')[0]),
    ),
  ].sort((a, b) => b.localeCompare(a));

  const today = new Date().toISOString().split('T')[0];

  if (dates[0] !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    if (dates[0] !== yesterdayStr) {
      return 0;
    }
  }

  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const current = new Date(dates[i - 1]);
    const previous = new Date(dates[i]);
    const diffMs = current.getTime() - previous.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}
