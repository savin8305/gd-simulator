import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { registerSessionHandlers } from './handlers/session.handler';
import { registerMessageHandlers } from './handlers/message.handler';
import { registerPresenceHandlers } from './handlers/presence.handler';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  SocketData,
  AuthPayload,
} from '@arenagd/shared';

export type AppSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export type AppServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

/**
 * Map of authenticated userId -> socketId for presence tracking.
 */
export const connectedUsers = new Map<string, string>();

/**
 * Reverse lookup: socketId -> userId for disconnect cleanup.
 */
const socketToUser = new Map<string, string>();

/**
 * Creates and configures the Socket.io server instance.
 *
 * - Authenticates connections via JWT from the handshake `auth.token`.
 * - Tracks connected users in an in-memory map.
 * - Delegates event handling to domain-specific handler modules.
 * - Cleans up on disconnect.
 */
export function initializeSocketServer(httpServer: HttpServer): AppServer {
  const io: AppServer = new Server(httpServer, {
    cors: {
      origin: config.cors.origin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // -------------------------------------------------------------------------
  // Authentication middleware
  // -------------------------------------------------------------------------
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret) as AuthPayload;
      socket.data.userId = decoded.userId;
      socket.data.sessionId = null;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // -------------------------------------------------------------------------
  // Connection handler
  // -------------------------------------------------------------------------
  io.on('connection', (socket: AppSocket) => {
    const userId = socket.data.userId;

    // Track connected user
    connectedUsers.set(userId, socket.id);
    socketToUser.set(socket.id, userId);

    console.log(
      `[Socket] User ${userId} connected (socket ${socket.id}). Online: ${connectedUsers.size}`,
    );

    // Register domain handlers
    registerSessionHandlers(io, socket);
    registerMessageHandlers(io, socket);
    registerPresenceHandlers(io, socket);

    // -----------------------------------------------------------------------
    // Disconnection
    // -----------------------------------------------------------------------
    socket.on('disconnect', (reason) => {
      const disconnectedUserId = socketToUser.get(socket.id);

      if (disconnectedUserId) {
        // Only remove from connectedUsers if this is still the active socket
        // (guards against duplicate connections from the same user)
        if (connectedUsers.get(disconnectedUserId) === socket.id) {
          connectedUsers.delete(disconnectedUserId);
        }
        socketToUser.delete(socket.id);
      }

      // If the user was in a session room, notify others
      const sessionId = socket.data.sessionId;
      if (sessionId && disconnectedUserId) {
        socket.to(sessionId).emit('session:participant-left', {
          participantId: '',
          userId: disconnectedUserId,
          reason: 'disconnected',
        });
      }

      console.log(
        `[Socket] User ${disconnectedUserId ?? 'unknown'} disconnected (${reason}). Online: ${connectedUsers.size}`,
      );
    });

    // Error handler
    socket.on('error', (err) => {
      console.error(`[Socket] Error for user ${userId}:`, err.message);
    });
  });

  return io;
}
