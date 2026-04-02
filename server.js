/**
 * ArenaGD Multiplayer Server
 *
 * Lightweight standalone WebSocket server for real-time multiplayer discussions.
 * Run: node server.js
 * Port: 4000 (configurable via PORT env)
 *
 * Features:
 * - Room creation & management
 * - Real-time message broadcasting
 * - Presence tracking (speaking indicators)
 * - Auto-cleanup of empty rooms
 * - Health check endpoint
 */

import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'crypto';

const PORT = process.env.PORT || 4000;

// ── State ──

const rooms = new Map();    // roomId -> RoomState
const clients = new Map();  // ws -> ClientState

// ── HTTP Server (health check + CORS) ──

const httpServer = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      rooms: rooms.size,
      clients: clients.size,
      uptime: process.uptime(),
    }));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

// ── WebSocket Server ──

const wss = new WebSocketServer({ server: httpServer });

function broadcast(roomId, type, payload, excludeWs) {
  const room = rooms.get(roomId);
  if (!room) return;

  const msg = JSON.stringify({ type, payload });
  for (const participantId of room.participants.keys()) {
    for (const [ws, client] of clients.entries()) {
      if (client.userId === participantId && ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
        ws.send(msg);
      }
    }
  }
}

function sendTo(ws, type, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type, payload }));
  }
}

function generateRoomCode() {
  return randomUUID().slice(0, 6).toUpperCase();
}

function cleanupRoom(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.participants.size === 0) {
    rooms.delete(roomId);
    console.log(`[ROOM] Cleaned up empty room ${roomId}`);
  }
}

wss.on('connection', (ws) => {
  const clientId = randomUUID();
  clients.set(ws, { id: clientId, userId: null, userName: null, roomId: null });
  console.log(`[CONNECT] Client ${clientId}`);

  ws.on('message', (raw) => {
    let data;
    try { data = JSON.parse(raw.toString()); } catch { return; }

    const client = clients.get(ws);
    if (!client) return;

    const { type, payload } = data;

    switch (type) {
      case 'identity': {
        client.userId = payload.userId;
        client.userName = payload.userName;
        sendTo(ws, 'identity:ok', { userId: payload.userId });
        break;
      }

      case 'room:create': {
        const roomId = generateRoomCode();
        const room = {
          id: roomId,
          name: payload.name || `Room ${roomId}`,
          hostId: client.userId,
          hostName: client.userName,
          topic: payload.topic || null,
          difficulty: payload.difficulty || 'MEDIUM',
          maxParticipants: payload.maxParticipants || 6,
          isStarted: false,
          participants: new Map(),
          messages: [],
          createdAt: Date.now(),
        };

        room.participants.set(client.userId, {
          id: client.userId,
          name: client.userName,
          isHost: true,
          isReady: true,
          isAI: false,
          joinedAt: Date.now(),
        });

        rooms.set(roomId, room);
        client.roomId = roomId;

        sendTo(ws, 'room:created', {
          roomId,
          room: serializeRoom(room),
        });

        console.log(`[ROOM] Created ${roomId} by ${client.userName}`);
        break;
      }

      case 'room:join': {
        const room = rooms.get(payload.roomId);
        if (!room) { sendTo(ws, 'room:error', { message: 'Room not found' }); break; }
        if (room.participants.size >= room.maxParticipants) { sendTo(ws, 'room:error', { message: 'Room is full' }); break; }
        if (room.isStarted) { sendTo(ws, 'room:error', { message: 'Discussion already started' }); break; }

        room.participants.set(client.userId, {
          id: client.userId,
          name: client.userName,
          isHost: false,
          isReady: false,
          isAI: false,
          joinedAt: Date.now(),
        });

        client.roomId = payload.roomId;

        sendTo(ws, 'room:joined', { room: serializeRoom(room) });
        broadcast(payload.roomId, 'room:updated', { room: serializeRoom(room) }, ws);

        console.log(`[ROOM] ${client.userName} joined ${payload.roomId}`);
        break;
      }

      case 'room:leave': {
        const room = rooms.get(payload.roomId);
        if (!room) break;

        room.participants.delete(client.userId);
        client.roomId = null;

        broadcast(payload.roomId, 'room:updated', { room: serializeRoom(room) });
        cleanupRoom(payload.roomId);

        console.log(`[ROOM] ${client.userName} left ${payload.roomId}`);
        break;
      }

      case 'room:ready': {
        const room = rooms.get(payload.roomId);
        if (!room) break;

        const participant = room.participants.get(client.userId);
        if (participant) participant.isReady = payload.ready;

        broadcast(payload.roomId, 'room:updated', { room: serializeRoom(room) });
        break;
      }

      case 'room:start': {
        const room = rooms.get(payload.roomId);
        if (!room || room.hostId !== client.userId) break;

        room.isStarted = true;
        broadcast(payload.roomId, 'room:started', { room: serializeRoom(room) });

        console.log(`[ROOM] Discussion started in ${payload.roomId}`);
        break;
      }

      case 'message:send': {
        const room = rooms.get(payload.roomId);
        if (!room) break;

        const message = {
          id: randomUUID(),
          sender: client.userId,
          senderName: payload.senderName || client.userName,
          text: payload.text,
          timestamp: Date.now(),
          isAI: false,
        };

        room.messages.push(message);

        // Broadcast to ALL participants including sender (for consistency)
        broadcast(payload.roomId, 'message:new', { message });
        break;
      }

      case 'message:ai': {
        // AI message from the host (who runs the AI)
        const room = rooms.get(payload.roomId);
        if (!room) break;

        const aiMessage = {
          id: randomUUID(),
          sender: 'ai',
          senderName: payload.senderName,
          text: payload.text,
          timestamp: Date.now(),
          isAI: true,
        };

        room.messages.push(aiMessage);
        broadcast(payload.roomId, 'message:new', { message: aiMessage });
        break;
      }

      case 'presence:speaking': {
        broadcast(payload.roomId, 'presence:speaking', {
          userId: client.userId,
          userName: client.userName,
          isSpeaking: payload.isSpeaking,
        }, null); // Send to everyone including sender
        break;
      }

      case 'room:list': {
        const roomList = [];
        for (const [id, room] of rooms) {
          if (!room.isStarted) {
            roomList.push({
              id,
              name: room.name,
              host: room.hostName,
              participants: room.participants.size,
              maxParticipants: room.maxParticipants,
              difficulty: room.difficulty,
            });
          }
        }
        sendTo(ws, 'room:list', { rooms: roomList });
        break;
      }
    }
  });

  ws.on('close', () => {
    const client = clients.get(ws);
    if (client) {
      if (client.roomId) {
        const room = rooms.get(client.roomId);
        if (room) {
          room.participants.delete(client.userId);
          broadcast(client.roomId, 'room:updated', { room: serializeRoom(room) });
          cleanupRoom(client.roomId);
        }
      }
      console.log(`[DISCONNECT] ${client.userName || client.id}`);
    }
    clients.delete(ws);
  });
});

function serializeRoom(room) {
  return {
    id: room.id,
    name: room.name,
    hostId: room.hostId,
    hostName: room.hostName,
    topic: room.topic,
    difficulty: room.difficulty,
    maxParticipants: room.maxParticipants,
    isStarted: room.isStarted,
    participants: Array.from(room.participants.values()),
    messageCount: room.messages.length,
  };
}

// ── Periodic cleanup ──
setInterval(() => {
  for (const [id, room] of rooms) {
    // Remove rooms older than 2 hours
    if (Date.now() - room.createdAt > 2 * 60 * 60 * 1000) {
      rooms.delete(id);
      console.log(`[CLEANUP] Expired room ${id}`);
    }
  }
}, 60000);

// ── Start ──

httpServer.listen(PORT, () => {
  console.log('');
  console.log('  ⚡ ArenaGD Multiplayer Server');
  console.log(`  🌐 WebSocket: ws://localhost:${PORT}`);
  console.log(`  💚 Health:    http://localhost:${PORT}/api/health`);
  console.log('');
  console.log('  Players can now create and join rooms!');
  console.log('');
});
