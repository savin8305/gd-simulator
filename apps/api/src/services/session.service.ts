import { prisma } from '@arenagd/db';
import type {
  CreateSessionRequest,
  SessionStatus,
  MessageType,
  MessageMetadata,
} from '@arenagd/shared';
import { ServiceError } from './auth.service';
import { checkUsageLimit, incrementUsage } from './subscription.service';

/**
 * Creates a new discussion session.
 *
 * Validates the host's subscription limits before creation. Adds the host
 * as the first participant with the HOST role. If AI persona IDs are
 * provided, adds them as AI participants.
 */
export async function createSession(
  hostId: string,
  data: CreateSessionRequest,
): Promise<Record<string, unknown>> {
  const usageCheck = await checkUsageLimit(hostId, 'session');
  if (!usageCheck.allowed) {
    throw new ServiceError(
      `Session limit reached. You have used ${usageCheck.limit - usageCheck.remaining} of ${usageCheck.limit} sessions this period.`,
      403,
    );
  }

  const session = await prisma.discussionSession.create({
    data: {
      hostId,
      title: data.title,
      topic: data.topic,
      topicContext: data.topicContext ?? null,
      simulationContext: data.simulationContext,
      status: 'WAITING',
      maxParticipants: data.maxParticipants ?? 8,
      isPublic: data.isPublic ?? true,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      participants: {
        create: [
          {
            userId: hostId,
            role: 'HOST',
          },
          ...(data.aiPersonaIds ?? []).map((personaId) => ({
            aiPersonaId: personaId,
            role: 'AI' as const,
          })),
        ],
      },
    },
    include: {
      participants: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          aiPersona: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  });

  await incrementUsage(hostId, 'session', 1);

  return session;
}

/**
 * Adds a user as a participant in an existing session.
 *
 * Verifies the session exists, is in WAITING or ACTIVE state, and has
 * not reached its maximum participant count.
 */
export async function joinSession(
  sessionId: string,
  userId: string,
): Promise<Record<string, unknown>> {
  const session = await prisma.discussionSession.findUnique({
    where: { id: sessionId },
    include: {
      participants: true,
    },
  });

  if (!session) {
    throw new ServiceError('Session not found', 404);
  }

  if (session.status !== 'WAITING' && session.status !== 'ACTIVE') {
    throw new ServiceError('Session is not accepting participants', 400);
  }

  const existingParticipant = session.participants.find(
    (p) => p.userId === userId && !p.leftAt,
  );
  if (existingParticipant) {
    throw new ServiceError('Already a participant in this session', 400);
  }

  const activeParticipants = session.participants.filter((p) => !p.leftAt);
  if (activeParticipants.length >= session.maxParticipants) {
    throw new ServiceError('Session is full', 400);
  }

  const participant = await prisma.sessionParticipant.create({
    data: {
      sessionId,
      userId,
      role: 'MEMBER',
    },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  return participant;
}

/**
 * Marks a participant as having left the session by setting `leftAt`.
 */
export async function leaveSession(
  sessionId: string,
  userId: string,
): Promise<void> {
  const participant = await prisma.sessionParticipant.findFirst({
    where: {
      sessionId,
      userId,
      leftAt: null,
    },
  });

  if (!participant) {
    throw new ServiceError('Not an active participant in this session', 400);
  }

  await prisma.sessionParticipant.update({
    where: { id: participant.id },
    data: { leftAt: new Date() },
  });
}

/**
 * Transitions the session from WAITING to ACTIVE.
 * Only the host can start a session.
 */
export async function startSession(
  sessionId: string,
  hostId: string,
): Promise<Record<string, unknown>> {
  const session = await prisma.discussionSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) {
    throw new ServiceError('Session not found', 404);
  }

  if (session.hostId !== hostId) {
    throw new ServiceError('Only the host can start the session', 403);
  }

  if (session.status !== 'WAITING') {
    throw new ServiceError('Session can only be started from WAITING status', 400);
  }

  const updated = await prisma.discussionSession.update({
    where: { id: sessionId },
    data: {
      status: 'ACTIVE',
      startedAt: new Date(),
    },
    include: {
      participants: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          aiPersona: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  });

  return updated;
}

/**
 * Transitions the session to COMPLETED.
 * Only the host can end a session.
 */
export async function endSession(
  sessionId: string,
  hostId: string,
): Promise<Record<string, unknown>> {
  const session = await prisma.discussionSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) {
    throw new ServiceError('Session not found', 404);
  }

  if (session.hostId !== hostId) {
    throw new ServiceError('Only the host can end the session', 403);
  }

  if (session.status !== 'ACTIVE' && session.status !== 'WAITING') {
    throw new ServiceError('Session is not in a state that can be ended', 400);
  }

  const updated = await prisma.discussionSession.update({
    where: { id: sessionId },
    data: {
      status: 'COMPLETED',
      endedAt: new Date(),
    },
    include: {
      participants: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          aiPersona: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  });

  return updated;
}

/**
 * Retrieves a single session with all participants.
 */
export async function getSession(
  sessionId: string,
): Promise<Record<string, unknown>> {
  const session = await prisma.discussionSession.findUnique({
    where: { id: sessionId },
    include: {
      participants: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          aiPersona: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
      host: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  if (!session) {
    throw new ServiceError('Session not found', 404);
  }

  return session;
}

/**
 * Returns a paginated list of sessions, with optional filtering
 * by status and user participation.
 */
export async function listSessions(
  userId?: string,
  status?: string,
  page: number = 1,
  limit: number = 20,
): Promise<{ sessions: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};

  if (status) {
    where.status = status;
  }

  if (userId) {
    where.participants = {
      some: { userId },
    };
  } else {
    where.isPublic = true;
  }

  const [sessions, total] = await Promise.all([
    prisma.discussionSession.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        host: { select: { id: true, name: true, avatarUrl: true } },
        participants: {
          select: { id: true, userId: true, role: true, leftAt: true },
        },
      },
    }),
    prisma.discussionSession.count({ where }),
  ]);

  return { sessions, total, page, limit };
}

/**
 * Returns the session history for a specific user (completed sessions).
 */
export async function getSessionHistory(
  userId: string,
  page: number = 1,
  limit: number = 20,
): Promise<{ sessions: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const skip = (page - 1) * limit;

  const where = {
    participants: {
      some: { userId },
    },
    status: 'COMPLETED' as const,
  };

  const [sessions, total] = await Promise.all([
    prisma.discussionSession.findMany({
      where,
      skip,
      take: limit,
      orderBy: { endedAt: 'desc' },
      include: {
        host: { select: { id: true, name: true, avatarUrl: true } },
        participants: {
          select: { id: true, userId: true, role: true },
        },
      },
    }),
    prisma.discussionSession.count({ where }),
  ]);

  return { sessions, total, page, limit };
}

/**
 * Persists a chat message to the database.
 */
export async function saveMessage(
  sessionId: string,
  participantId: string,
  content: string,
  messageType: string = 'TEXT',
  metadata?: MessageMetadata | null,
): Promise<Record<string, unknown>> {
  const participant = await prisma.sessionParticipant.findUnique({
    where: { id: participantId },
    include: {
      user: { select: { name: true, avatarUrl: true } },
      aiPersona: { select: { name: true, avatarUrl: true } },
    },
  });

  if (!participant) {
    throw new ServiceError('Participant not found', 404);
  }

  const isAI = participant.role === 'AI';
  const senderName = isAI
    ? participant.aiPersona?.name ?? 'AI'
    : participant.user?.name ?? 'Unknown';
  const senderAvatar = isAI
    ? participant.aiPersona?.avatarUrl ?? null
    : participant.user?.avatarUrl ?? null;

  const message = await prisma.message.create({
    data: {
      sessionId,
      participantId,
      senderName,
      senderAvatar,
      content,
      messageType,
      metadata: metadata ? (metadata as Record<string, unknown>) : undefined,
      isAI,
    },
  });

  return message;
}

/**
 * Retrieves paginated messages for a session, ordered chronologically.
 */
export async function getSessionMessages(
  sessionId: string,
  cursor?: string,
  limit: number = 50,
): Promise<{ messages: Record<string, unknown>[]; nextCursor: string | null; hasMore: boolean }> {
  const session = await prisma.discussionSession.findUnique({
    where: { id: sessionId },
    select: { id: true },
  });

  if (!session) {
    throw new ServiceError('Session not found', 404);
  }

  const where: Record<string, unknown> = { sessionId };

  if (cursor) {
    where.createdAt = { gt: new Date(cursor) };
  }

  const messages = await prisma.message.findMany({
    where,
    take: limit + 1,
    orderBy: { createdAt: 'asc' },
  });

  const hasMore = messages.length > limit;
  if (hasMore) {
    messages.pop();
  }

  const nextCursor =
    hasMore && messages.length > 0
      ? (messages[messages.length - 1] as { createdAt: Date }).createdAt.toISOString()
      : null;

  return { messages, nextCursor, hasMore };
}
