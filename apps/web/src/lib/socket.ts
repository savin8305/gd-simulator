import { io, Socket } from 'socket.io-client';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
} from '@arenagd/shared';
import { getToken } from './auth';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

const MAX_RETRIES = 10;
const BASE_DELAY = 1000;
const MAX_DELAY = 30000;

let socket: TypedSocket | null = null;
let retryCount = 0;

function getBackoffDelay(): number {
  const delay = Math.min(BASE_DELAY * Math.pow(2, retryCount), MAX_DELAY);
  const jitter = delay * 0.2 * Math.random();
  return delay + jitter;
}

export function getSocket(): TypedSocket | null {
  return socket;
}

export function connectSocket(): TypedSocket {
  if (socket?.connected) {
    return socket;
  }

  const token = getToken();
  if (!token) {
    throw new Error('No auth token available for socket connection');
  }

  if (socket) {
    socket.disconnect();
    socket.removeAllListeners();
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: false,
    timeout: 10000,
  }) as TypedSocket;

  socket.on('connect', () => {
    retryCount = 0;
  });

  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') {
      return;
    }
    scheduleReconnect();
  });

  socket.on('connect_error', () => {
    scheduleReconnect();
  });

  return socket;
}

function scheduleReconnect(): void {
  if (retryCount >= MAX_RETRIES) {
    return;
  }

  const token = getToken();
  if (!token) return;

  const delay = getBackoffDelay();
  retryCount++;

  setTimeout(() => {
    if (!socket?.connected) {
      connectSocket();
    }
  }, delay);
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket.removeAllListeners();
    socket = null;
  }
  retryCount = 0;
}

export function joinSession(
  sessionId: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    const s = getSocket();
    if (!s?.connected) {
      resolve({ success: false, error: 'Socket not connected' });
      return;
    }
    s.emit('session:join', { sessionId }, (response) => {
      resolve(response);
    });
  });
}

export function leaveSession(sessionId: string): void {
  const s = getSocket();
  if (!s?.connected) return;
  s.emit('session:leave', { sessionId });
}

export function sendMessage(
  sessionId: string,
  content: string,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  return new Promise((resolve) => {
    const s = getSocket();
    if (!s?.connected) {
      resolve({ success: false, error: 'Socket not connected' });
      return;
    }
    s.emit(
      'session:send-message',
      { sessionId, content },
      (response) => {
        resolve(response);
      },
    );
  });
}

export function startTyping(sessionId: string): void {
  const s = getSocket();
  if (!s?.connected) return;
  s.emit('session:typing-start', { sessionId });
}

export function stopTyping(sessionId: string): void {
  const s = getSocket();
  if (!s?.connected) return;
  s.emit('session:typing-stop', { sessionId });
}

export function endSession(
  sessionId: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    const s = getSocket();
    if (!s?.connected) {
      resolve({ success: false, error: 'Socket not connected' });
      return;
    }
    s.emit('session:end', { sessionId }, (response) => {
      resolve(response);
    });
  });
}

export function startSession(
  sessionId: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    const s = getSocket();
    if (!s?.connected) {
      resolve({ success: false, error: 'Socket not connected' });
      return;
    }
    s.emit('session:start', { sessionId }, (response) => {
      resolve(response);
    });
  });
}

export function onMessage(
  callback: ServerToClientEvents['session:message'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:message', callback);
  return () => {
    s.off('session:message', callback);
  };
}

export function onTyping(
  callback: ServerToClientEvents['session:typing'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:typing', callback);
  return () => {
    s.off('session:typing', callback);
  };
}

export function onParticipantJoined(
  callback: ServerToClientEvents['session:participant-joined'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:participant-joined', callback);
  return () => {
    s.off('session:participant-joined', callback);
  };
}

export function onParticipantLeft(
  callback: ServerToClientEvents['session:participant-left'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:participant-left', callback);
  return () => {
    s.off('session:participant-left', callback);
  };
}

export function onAIResponding(
  callback: ServerToClientEvents['session:ai-responding'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:ai-responding', callback);
  return () => {
    s.off('session:ai-responding', callback);
  };
}

export function onSessionEnded(
  callback: ServerToClientEvents['session:ended'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:ended', callback);
  return () => {
    s.off('session:ended', callback);
  };
}

export function onEvaluationReady(
  callback: ServerToClientEvents['session:evaluation-ready'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:evaluation-ready', callback);
  return () => {
    s.off('session:evaluation-ready', callback);
  };
}

export function onParticipantsSync(
  callback: ServerToClientEvents['session:participants-sync'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:participants-sync', callback);
  return () => {
    s.off('session:participants-sync', callback);
  };
}

export function onSessionStatusChanged(
  callback: ServerToClientEvents['session:status-changed'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('session:status-changed', callback);
  return () => {
    s.off('session:status-changed', callback);
  };
}

export function onError(
  callback: ServerToClientEvents['error'],
): () => void {
  const s = getSocket();
  if (!s) return () => {};
  s.on('error', callback);
  return () => {
    s.off('error', callback);
  };
}
