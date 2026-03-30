import type { AppServer, AppSocket } from '../index';
import * as sessionService from '../../services/session.service';
import { prisma } from '@arenagd/db';

/**
 * Registers session lifecycle socket event handlers.
 *
 * Handles joining/leaving session rooms and the host-only
 * start/end actions.
 */
export function registerSessionHandlers(
  io: AppServer,
  socket: AppSocket,
): void {
  const userId = socket.data.userId;

  // -------------------------------------------------------------------------
  // session:join
  // -------------------------------------------------------------------------
  socket.on('session:join', async ({ sessionId }, ack) => {
    try {
      // Verify the user is a participant
      const participant = await prisma.sessionParticipant.findFirst({
        where: { sessionId, userId, leftAt: null },
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
      });

      if (!participant) {
        ack({ success: false, error: 'Not a participant in this session' });
        return;
      }

      // Leave any previous session room
      if (socket.data.sessionId) {
        socket.leave(socket.data.sessionId);
      }

      // Join the new session room
      socket.join(sessionId);
      socket.data.sessionId = sessionId;

      // Broadcast to room that a participant joined
      socket.to(sessionId).emit('session:participant-joined', {
        id: participant.id,
        sessionId,
        userId: participant.userId,
        aiPersonaId: participant.aiPersonaId,
        role: participant.role as 'HOST' | 'MEMBER' | 'AI',
        joinedAt: participant.joinedAt.toISOString(),
        leftAt: null,
      });

      // Send current participants list to the joining user
      const allParticipants = await prisma.sessionParticipant.findMany({
        where: { sessionId, leftAt: null },
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          aiPersona: { select: { id: true, name: true, avatarUrl: true } },
        },
      });

      const participantList = allParticipants.map((p) => ({
        id: p.id,
        sessionId: p.sessionId,
        userId: p.userId,
        aiPersonaId: p.aiPersonaId,
        role: p.role as 'HOST' | 'MEMBER' | 'AI',
        joinedAt: p.joinedAt.toISOString(),
        leftAt: null,
      }));

      socket.emit('session:participants-sync', participantList);

      ack({ success: true });
    } catch (err) {
      console.error('[Socket] session:join error:', err);
      ack({ success: false, error: 'Failed to join session' });
    }
  });

  // -------------------------------------------------------------------------
  // session:leave
  // -------------------------------------------------------------------------
  socket.on('session:leave', async ({ sessionId }) => {
    try {
      await sessionService.leaveSession(sessionId, userId);

      const participant = await prisma.sessionParticipant.findFirst({
        where: { sessionId, userId },
        orderBy: { joinedAt: 'desc' },
      });

      socket.to(sessionId).emit('session:participant-left', {
        participantId: participant?.id ?? '',
        userId,
        reason: 'left',
      });

      socket.leave(sessionId);
      socket.data.sessionId = null;
    } catch (err) {
      console.error('[Socket] session:leave error:', err);
    }
  });

  // -------------------------------------------------------------------------
  // session:start (host only)
  // -------------------------------------------------------------------------
  socket.on('session:start', async ({ sessionId }, ack) => {
    try {
      const session = await sessionService.startSession(sessionId, userId);

      io.to(sessionId).emit('session:status-changed', {
        sessionId,
        status: 'ACTIVE',
      });

      ack({ success: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to start session';
      console.error('[Socket] session:start error:', message);
      ack({ success: false, error: message });
    }
  });

  // -------------------------------------------------------------------------
  // session:end (host only)
  // -------------------------------------------------------------------------
  socket.on('session:end', async ({ sessionId }, ack) => {
    try {
      const session = await sessionService.endSession(sessionId, userId);

      io.to(sessionId).emit('session:ended', {
        sessionId,
        reason: 'host_ended',
        endedAt: new Date().toISOString(),
      });

      io.to(sessionId).emit('session:status-changed', {
        sessionId,
        status: 'COMPLETED',
      });

      ack({ success: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to end session';
      console.error('[Socket] session:end error:', message);
      ack({ success: false, error: message });
    }
  });
}
