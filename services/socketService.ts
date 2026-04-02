/**
 * Real-Time Socket Service — connects to the multiplayer server.
 *
 * Handles:
 * - Room creation & joining
 * - Real-time message broadcasting
 * - Presence (who's online, who's speaking)
 * - Auto-reconnect with exponential backoff
 *
 * Works with both the standalone server (server.js) and apps/api backend.
 * Falls back to solo mode if no server is available.
 */

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface RoomInfo {
  id: string;
  name: string;
  host: string;
  participants: RoomParticipant[];
  topic?: { title: string; context: string };
  difficulty?: string;
  maxParticipants: number;
  isStarted: boolean;
}

export interface RoomParticipant {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  isAI: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  senderName: string;
  text: string;
  timestamp: number;
  isAI: boolean;
}

type EventHandler = (...args: any[]) => void;

class SocketService {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private handlers = new Map<string, Set<EventHandler>>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private serverUrl: string = '';
  private userId: string = '';
  private userName: string = '';

  // ── Connection ──

  async connect(serverUrl?: string): Promise<boolean> {
    const url = serverUrl || this.detectServerUrl();
    this.serverUrl = url;
    this.status = 'connecting';
    this.emit('status', this.status);

    return new Promise((resolve) => {
      try {
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          this.status = 'connected';
          this.reconnectAttempts = 0;
          this.emit('status', this.status);
          resolve(true);
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.emit(data.type, data.payload);
          } catch {}
        };

        this.ws.onclose = () => {
          this.status = 'disconnected';
          this.emit('status', this.status);
          this.attemptReconnect();
        };

        this.ws.onerror = () => {
          this.status = 'error';
          this.emit('status', this.status);
          resolve(false);
        };

        // Timeout after 5s
        setTimeout(() => {
          if (this.status === 'connecting') {
            this.ws?.close();
            this.status = 'error';
            this.emit('status', this.status);
            resolve(false);
          }
        }, 5000);
      } catch {
        this.status = 'error';
        this.emit('status', this.status);
        resolve(false);
      }
    });
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent auto-reconnect
    this.ws?.close();
    this.ws = null;
    this.status = 'disconnected';
    this.emit('status', this.status);
  }

  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) return;
    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectTimer = setTimeout(() => {
      this.connect(this.serverUrl);
    }, delay);
  }

  private detectServerUrl(): string {
    // Try the dev server port
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${location.hostname}:4000`;
  }

  // ── Send ──

  private send(type: string, payload: any = {}) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  // ── Room Management ──

  setIdentity(userId: string, userName: string) {
    this.userId = userId;
    this.userName = userName;
    this.send('identity', { userId, userName });
  }

  createRoom(config: {
    name: string;
    maxParticipants: number;
    topic?: { title: string; context: string };
    difficulty?: string;
  }): void {
    this.send('room:create', {
      ...config,
      hostId: this.userId,
      hostName: this.userName,
    });
  }

  joinRoom(roomId: string): void {
    this.send('room:join', {
      roomId,
      userId: this.userId,
      userName: this.userName,
    });
  }

  leaveRoom(roomId: string): void {
    this.send('room:leave', { roomId, userId: this.userId });
  }

  setReady(roomId: string, ready: boolean): void {
    this.send('room:ready', { roomId, userId: this.userId, ready });
  }

  startRoom(roomId: string): void {
    this.send('room:start', { roomId, userId: this.userId });
  }

  // ── Discussion ──

  sendMessage(roomId: string, text: string): void {
    this.send('message:send', {
      roomId,
      senderId: this.userId,
      senderName: this.userName,
      text,
      timestamp: Date.now(),
    });
  }

  sendSpeaking(roomId: string, isSpeaking: boolean): void {
    this.send('presence:speaking', {
      roomId,
      userId: this.userId,
      isSpeaking,
    });
  }

  // ── Events ──

  on(event: string, handler: EventHandler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
    return () => this.handlers.get(event)?.delete(handler);
  }

  off(event: string, handler: EventHandler) {
    this.handlers.get(event)?.delete(handler);
  }

  private emit(event: string, ...args: any[]) {
    this.handlers.get(event)?.forEach(h => {
      try { h(...args); } catch (e) { console.error('Socket handler error:', e); }
    });
  }

  // ── Status ──

  getStatus(): ConnectionStatus {
    return this.status;
  }

  isConnected(): boolean {
    return this.status === 'connected';
  }
}

// Singleton
export const socketService = new SocketService();

// ── Server availability check ──

export async function checkServerAvailable(url?: string): Promise<boolean> {
  const baseUrl = url || `${location.protocol}//${location.hostname}:4000`;
  try {
    const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}
