'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useSessionStore } from '@/stores/session.store';
import {
  connectSocket,
  disconnectSocket,
  getSocket,
  joinSession as socketJoinSession,
  leaveSession as socketLeaveSession,
  sendMessage as socketSendMessage,
  startTyping,
  stopTyping,
} from '@/lib/socket';
import { isAuthenticated } from '@/lib/auth';
import type { Message, SessionParticipant, TypingIndicator } from '@arenagd/shared';

export function useSocket(sessionId?: string) {
  const {
    isConnected,
    messages,
    participants,
    typingUsers,
    aiResponding,
    setConnected,
    addMessage,
    setParticipants,
    addParticipant,
    removeParticipant,
    setTyping,
    setAIResponding,
    setSession,
  } = useSessionStore();

  const cleanupRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    if (!isAuthenticated() || !sessionId) return;

    const socket = connectSocket();

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleMessage = (message: Message) => addMessage(message);
    const handleParticipantJoined = (participant: SessionParticipant) =>
      addParticipant(participant);
    const handleParticipantLeft = (data: { participantId: string }) =>
      removeParticipant(data.participantId);
    const handleTyping = (indicator: TypingIndicator) => setTyping(indicator);
    const handleAIResponding = (data: { personaId: string; personaName: string }) =>
      setAIResponding(data);
    const handleParticipantsSync = (syncParticipants: SessionParticipant[]) =>
      setParticipants(syncParticipants);
    const handleSessionEnded = () => {
      setSession(null);
      setConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('session:message', handleMessage);
    socket.on('session:participant-joined', handleParticipantJoined);
    socket.on('session:participant-left', handleParticipantLeft);
    socket.on('session:typing', handleTyping);
    socket.on('session:ai-responding', handleAIResponding);
    socket.on('session:participants-sync', handleParticipantsSync);
    socket.on('session:ended', handleSessionEnded);

    cleanupRef.current = [
      () => socket.off('connect', handleConnect),
      () => socket.off('disconnect', handleDisconnect),
      () => socket.off('session:message', handleMessage),
      () => socket.off('session:participant-joined', handleParticipantJoined),
      () => socket.off('session:participant-left', handleParticipantLeft),
      () => socket.off('session:typing', handleTyping),
      () => socket.off('session:ai-responding', handleAIResponding),
      () => socket.off('session:participants-sync', handleParticipantsSync),
      () => socket.off('session:ended', handleSessionEnded),
    ];

    if (socket.connected) {
      socketJoinSession(sessionId);
    } else {
      socket.once('connect', () => {
        socketJoinSession(sessionId);
      });
    }

    return () => {
      cleanupRef.current.forEach((fn) => fn());
      cleanupRef.current = [];
      socketLeaveSession(sessionId);
      disconnectSocket();
      setConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const sendMessageAction = useCallback(
    async (content: string) => {
      if (!sessionId) return;
      return socketSendMessage(sessionId, content);
    },
    [sessionId],
  );

  const joinSessionAction = useCallback(async () => {
    if (!sessionId) return;
    return socketJoinSession(sessionId);
  }, [sessionId]);

  const leaveSessionAction = useCallback(() => {
    if (!sessionId) return;
    socketLeaveSession(sessionId);
  }, [sessionId]);

  const startTypingAction = useCallback(() => {
    if (!sessionId) return;
    startTyping(sessionId);
  }, [sessionId]);

  const stopTypingAction = useCallback(() => {
    if (!sessionId) return;
    stopTyping(sessionId);
  }, [sessionId]);

  const typingUsersList = Array.from(typingUsers.values()).map((v) => v.name);

  return {
    isConnected,
    messages,
    participants,
    typingUsers: typingUsersList,
    aiResponding,
    sendMessage: sendMessageAction,
    joinSession: joinSessionAction,
    leaveSession: leaveSessionAction,
    startTyping: startTypingAction,
    stopTyping: stopTypingAction,
    socket: getSocket(),
  };
}
