'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { socketService, checkServerAvailable, ConnectionStatus, RoomInfo } from '../services/socketService';
import { DIFFICULTY_CONFIGS } from '../constants';
import { DifficultyLevel } from '../types';

interface RoomLobbyProps {
  userName: string;
  userAvatar: string;
  onStartSolo: () => void;
  onRoomReady: (room: any) => void;
}

const RoomLobby: React.FC<RoomLobbyProps> = ({ userName, userAvatar, onStartSolo, onRoomReady }) => {
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [mode, setMode] = useState<'choose' | 'create' | 'join' | 'waiting'>('choose');
  const [roomCode, setRoomCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [currentRoom, setCurrentRoom] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [availableRooms, setAvailableRooms] = useState<any[]>([]);

  // Check if server is available
  useEffect(() => {
    checkServerAvailable().then(online => {
      setServerOnline(online);
      if (online) {
        connectToServer();
      }
    });
  }, []);

  const connectToServer = useCallback(async () => {
    const connected = await socketService.connect();
    if (connected) {
      socketService.setIdentity(
        `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        userName,
      );
    }
  }, [userName]);

  // Socket event handlers
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(socketService.on('status', (status: ConnectionStatus) => {
      setConnectionStatus(status);
    }));

    unsubs.push(socketService.on('room:created', (data: any) => {
      setCurrentRoom(data.room);
      setMode('waiting');
      setError(null);
    }));

    unsubs.push(socketService.on('room:joined', (data: any) => {
      setCurrentRoom(data.room);
      setMode('waiting');
      setError(null);
    }));

    unsubs.push(socketService.on('room:updated', (data: any) => {
      setCurrentRoom(data.room);
    }));

    unsubs.push(socketService.on('room:started', (data: any) => {
      onRoomReady(data.room);
    }));

    unsubs.push(socketService.on('room:error', (data: any) => {
      setError(data.message);
    }));

    unsubs.push(socketService.on('room:list', (data: any) => {
      setAvailableRooms(data.rooms || []);
    }));

    return () => unsubs.forEach(fn => fn());
  }, [onRoomReady]);

  const handleCreateRoom = () => {
    socketService.createRoom({
      name: roomName || `${userName}'s Arena`,
      maxParticipants: 6,
    });
  };

  const handleJoinRoom = () => {
    if (!roomCode.trim()) { setError('Enter a room code'); return; }
    socketService.joinRoom(roomCode.trim().toUpperCase());
  };

  const handleStartRoom = () => {
    if (currentRoom) {
      socketService.startRoom(currentRoom.id);
    }
  };

  const handleReady = () => {
    if (currentRoom) {
      socketService.setReady(currentRoom.id, true);
    }
  };

  const handleLeaveRoom = () => {
    if (currentRoom) {
      socketService.leaveRoom(currentRoom.id);
      setCurrentRoom(null);
      setMode('choose');
    }
  };

  const isHost = currentRoom?.hostId === userName;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
          <p className="text-sm font-semibold text-pink-400 tracking-widest uppercase font-gaming">Multiplayer</p>
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight mb-2 font-gaming">Battle Arena</h1>
        <p className="text-base text-slate-400 font-body">Create or join a room to discuss with other players + AI opponents.</p>
      </div>

      {/* Server status */}
      <div className="glass-card rounded-xl p-4 mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${
            serverOnline === null ? 'bg-slate-600 animate-pulse' :
            serverOnline ? 'bg-green-400 animate-pulse' : 'bg-red-400'
          }`} />
          <div>
            <span className="text-sm font-semibold text-white font-body">
              {serverOnline === null ? 'Checking server...' :
               serverOnline ? 'Server Online' : 'Server Offline'}
            </span>
            <span className="text-xs text-slate-500 ml-2 font-body">
              {connectionStatus === 'connected' ? '(Connected)' : ''}
            </span>
          </div>
        </div>
        {!serverOnline && serverOnline !== null && (
          <span className="text-[10px] text-slate-500 font-body">
            Run <code className="text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded">node server.js</code> to enable
          </span>
        )}
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mb-6 p-4 rounded-xl border border-red-500/20 bg-red-500/5 flex items-center gap-3">
            <i className="fa-solid fa-circle-exclamation text-red-400" />
            <p className="text-sm text-red-300 font-body">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-red-500"><i className="fa-solid fa-xmark" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* ── Mode selector ── */}
        {mode === 'choose' && (
          <motion.div key="choose" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Solo */}
            <button onClick={onStartSolo}
              className="glass-card rounded-2xl p-7 text-left group hover:border-cyan-500/30 transition-all">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)' }}>
                <i className="fa-solid fa-user text-cyan-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-gaming">Solo Battle</h3>
              <p className="text-xs text-slate-500 font-body">Practice alone with 4 AI opponents. No server needed.</p>
              <div className="mt-4 text-[10px] text-green-400 font-bold font-gaming">
                <i className="fa-solid fa-check mr-1" />Always available
              </div>
            </button>

            {/* Create room */}
            <button onClick={() => { setMode('create'); }}
              disabled={!serverOnline}
              className={`glass-card rounded-2xl p-7 text-left group transition-all ${
                serverOnline ? 'hover:border-purple-500/30' : 'opacity-40 cursor-not-allowed'
              }`}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)' }}>
                <i className="fa-solid fa-plus text-purple-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-gaming">Create Room</h3>
              <p className="text-xs text-slate-500 font-body">Host a room and invite others to join your discussion.</p>
              <div className="mt-4 text-[10px] text-purple-400 font-bold font-gaming">
                <i className="fa-solid fa-server mr-1" />Requires server
              </div>
            </button>

            {/* Join room */}
            <button onClick={() => { setMode('join'); }}
              disabled={!serverOnline}
              className={`glass-card rounded-2xl p-7 text-left group transition-all ${
                serverOnline ? 'hover:border-yellow-500/30' : 'opacity-40 cursor-not-allowed'
              }`}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(250,204,21,0.1)', border: '1px solid rgba(250,204,21,0.2)' }}>
                <i className="fa-solid fa-right-to-bracket text-yellow-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-2 font-gaming">Join Room</h3>
              <p className="text-xs text-slate-500 font-body">Enter a room code to join an existing discussion.</p>
              <div className="mt-4 text-[10px] text-yellow-400 font-bold font-gaming">
                <i className="fa-solid fa-hashtag mr-1" />Need room code
              </div>
            </button>
          </motion.div>
        )}

        {/* ── Create Room ── */}
        {mode === 'create' && (
          <motion.div key="create" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-2xl p-7 max-w-md mx-auto">
            <h3 className="text-base font-bold text-white mb-5 font-gaming">Create a Room</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5 font-body">Room Name</label>
                <input type="text" value={roomName} onChange={e => setRoomName(e.target.value)}
                  placeholder={`${userName}'s Arena`}
                  className="w-full px-4 py-3 bg-[#0a0e1a] border border-cyan-500/20 rounded-xl text-sm font-medium text-white placeholder:text-slate-600 focus:border-cyan-500/50 font-body" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setMode('choose')}
                  className="flex-1 btn-gaming px-4 py-3 rounded-xl text-xs tracking-wider">Back</button>
                <button onClick={handleCreateRoom}
                  className="flex-1 btn-gaming-solid px-4 py-3 rounded-xl text-xs tracking-wider">
                  <i className="fa-solid fa-plus mr-1.5" />Create
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Join Room ── */}
        {mode === 'join' && (
          <motion.div key="join" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-2xl p-7 max-w-md mx-auto">
            <h3 className="text-base font-bold text-white mb-5 font-gaming">Join a Room</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5 font-body">Room Code</label>
                <input type="text" value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="E.g. ABC123" maxLength={6}
                  className="w-full px-4 py-3 bg-[#0a0e1a] border border-cyan-500/20 rounded-xl text-lg font-bold text-center text-cyan-400 placeholder:text-slate-600 focus:border-cyan-500/50 font-gaming tracking-[0.3em]" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setMode('choose')}
                  className="flex-1 btn-gaming px-4 py-3 rounded-xl text-xs tracking-wider">Back</button>
                <button onClick={handleJoinRoom}
                  className="flex-1 btn-gaming-solid px-4 py-3 rounded-xl text-xs tracking-wider">
                  <i className="fa-solid fa-right-to-bracket mr-1.5" />Join
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Waiting Room ── */}
        {mode === 'waiting' && currentRoom && (
          <motion.div key="waiting" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-2xl p-7 max-w-lg mx-auto">

            {/* Room code */}
            <div className="text-center mb-6">
              <p className="text-xs text-slate-500 mb-2 font-body">Room Code</p>
              <div className="inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-cyan-500/5 border border-cyan-500/20">
                <span className="text-2xl font-bold text-cyan-400 font-gaming tracking-[0.3em]">{currentRoom.id}</span>
                <button onClick={() => navigator.clipboard.writeText(currentRoom.id)}
                  className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400 hover:bg-cyan-500/20 transition-colors">
                  <i className="fa-solid fa-copy text-xs" />
                </button>
              </div>
              <p className="text-[10px] text-slate-600 mt-2 font-body">Share this code with other players</p>
            </div>

            {/* Participants */}
            <div className="mb-6">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3 font-gaming">
                Players ({currentRoom.participants.length}/{currentRoom.maxParticipants})
              </h4>
              <div className="space-y-2">
                {currentRoom.participants.map((p: any) => (
                  <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#0a0e1a] border border-slate-700/20">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.name}`}
                      crossOrigin="anonymous" className="w-8 h-8 rounded-lg border border-cyan-500/20" alt="" />
                    <span className="text-sm font-semibold text-white font-body">{p.name}</span>
                    {p.isHost && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20 font-gaming">HOST</span>
                    )}
                    {p.isReady && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-green-500/10 text-green-400 border border-green-500/20 font-gaming">READY</span>
                    )}
                    <div className="ml-auto w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button onClick={handleLeaveRoom}
                className="flex-1 btn-gaming px-4 py-3 rounded-xl text-xs tracking-wider text-red-400 border-red-500/20">
                <i className="fa-solid fa-arrow-right-from-bracket mr-1.5" />Leave
              </button>
              {!isHost && (
                <button onClick={handleReady}
                  className="flex-1 btn-gaming-solid px-4 py-3 rounded-xl text-xs tracking-wider">
                  <i className="fa-solid fa-check mr-1.5" />Ready
                </button>
              )}
              {isHost && (
                <button onClick={handleStartRoom}
                  disabled={currentRoom.participants.length < 2}
                  className="flex-1 btn-gaming-solid px-4 py-3 rounded-xl text-xs tracking-wider disabled:opacity-40">
                  <i className="fa-solid fa-bolt-lightning mr-1.5" />Start ({currentRoom.participants.length} players)
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RoomLobby;
