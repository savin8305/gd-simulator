import type { AppServer, AppSocket } from '../index';
import { connectedUsers } from '../index';
import { prisma } from '@arenagd/db';

/**
 * Registers presence-related socket event handlers.
 *
 * Tracks which users are online in each session room and handles
 * reconnection scenarios by re-syncing participant state.
 */
export function registerPresenceHandlers(
  io: AppServer,
  socket: AppSocket,
): void {
  const userId = socket.data.userId;

  // -------------------------------------------------------------------------
  // Emit presence on join
  // -------------------------------------------------------------------------
  // When a user joins a session room (handled by session.handler), this
  // event fires to broadcast the current online participants list.
  socket.on('session:join', async ({ sessionId }) => {
    // The main join logic is in session.handler; this listener runs
    // in parallel to handle the presence broadcast.
    await broadcastPresence(io, sessionId);
  });

  // -------------------------------------------------------------------------
  // Emit presence on leave / disconnect
  // -------------------------------------------------------------------------
  socket.on('session:leave', async ({ sessionId }) => {
    // Slight delay to let the leave handler complete first
    setTimeout(() => {
      broadcastPresence(io, sessionId);
    }, 100);
  });

  socket.on('disconnect', async () => {
    const sessionId = socket.data.sessionId;
    if (sessionId) {
      // Slight delay to let disconnect cleanup finish
      setTimeout(() => {
        broadcastPresence(io, sessionId);
      }, 200);
    }
  });

  // -------------------------------------------------------------------------
  // Handle explicit reconnection
  // -------------------------------------------------------------------------
  // When a user reconnects after a temporary disconnect, they re-join
  // their previous session room and we re-sync the participants list.
  socket.on('session:join', async ({ sessionId }, ack) => {
    // Check if this is a reconnection (user was previously in this session)
    const participant = await prisma.sessionParticipant.findFirst({
      where: { sessionId, userId, leftAt: null },
    });

    if (participant) {
      // Re-join the room
      socket.join(sessionId);
      socket.data.sessionId = sessionId;

      // Sync presence
      await broadcastPresence(io, sessionId);
    }
  });
}

/**
 * Builds and broadcasts the current online participants list for a session.
 *
 * Cross-references the session's active participants with the global
 * `connectedUsers` map to determine who is actually online.
 */
async function broadcastPresence(
  io: AppServer,
  sessionId: string,
): Promise<void> {
  try {
    const participants = await prisma.sessionParticipant.findMany({
      where: { sessionId, leftAt: null },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        aiPersona: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    // Filter to only include participants who are currently connected
    // (AI participants are always considered "online")
    const onlineParticipants = participants.filter((p) => {
      if (p.role === 'AI') return true;
      return p.userId ? connectedUsers.has(p.userId) : false;
    });

    const participantList = onlineParticipants.map((p) => ({
      id: p.id,
      sessionId: p.sessionId,
      userId: p.userId,
      aiPersonaId: p.aiPersonaId,
      role: p.role as 'HOST' | 'MEMBER' | 'AI',
      joinedAt: p.joinedAt.toISOString(),
      leftAt: null,
    }));

    io.to(sessionId).emit('session:participants-sync', participantList);
  } catch (err) {
    console.error('[Presence] broadcastPresence error:', err);
  }
}
