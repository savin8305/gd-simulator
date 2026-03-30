'use client';

import { create } from 'zustand';
import type {
  SessionDetail,
  SessionParticipant,
  Message,
  TypingIndicator,
  CreateSessionRequest,
} from '@arenagd/shared';
import api from '@/lib/api';

interface SessionState {
  currentSession: SessionDetail | null;
  participants: SessionParticipant[];
  messages: Message[];
  isConnected: boolean;
  typingUsers: Map<string, { name: string; timeout: ReturnType<typeof setTimeout> }>;
  aiResponding: { personaId: string; personaName: string } | null;

  setSession: (session: SessionDetail | null) => void;
  setConnected: (connected: boolean) => void;
  setParticipants: (participants: SessionParticipant[]) => void;
  addParticipant: (participant: SessionParticipant) => void;
  removeParticipant: (participantId: string) => void;
  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  setTyping: (indicator: TypingIndicator) => void;
  clearTypingUser: (participantId: string) => void;
  setAIResponding: (data: { personaId: string; personaName: string } | null) => void;
  createSession: (data: CreateSessionRequest) => Promise<SessionDetail>;
  fetchSession: (sessionId: string) => Promise<SessionDetail>;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  currentSession: null,
  participants: [],
  messages: [],
  isConnected: false,
  typingUsers: new Map(),
  aiResponding: null,

  setSession: (session) => set({ currentSession: session }),

  setConnected: (connected) => set({ isConnected: connected }),

  setParticipants: (participants) => set({ participants }),

  addParticipant: (participant) =>
    set((state) => {
      const exists = state.participants.some((p) => p.id === participant.id);
      if (exists) return state;
      return { participants: [...state.participants, participant] };
    }),

  removeParticipant: (participantId) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.id !== participantId),
    })),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  setMessages: (messages) => set({ messages }),

  setTyping: (indicator) =>
    set((state) => {
      const newMap = new Map(state.typingUsers);

      if (indicator.isTyping) {
        const existing = newMap.get(indicator.participantId);
        if (existing?.timeout) {
          clearTimeout(existing.timeout);
        }

        const timeout = setTimeout(() => {
          get().clearTypingUser(indicator.participantId);
        }, 5000);

        newMap.set(indicator.participantId, {
          name: indicator.senderName,
          timeout,
        });
      } else {
        const existing = newMap.get(indicator.participantId);
        if (existing?.timeout) {
          clearTimeout(existing.timeout);
        }
        newMap.delete(indicator.participantId);
      }

      return { typingUsers: newMap };
    }),

  clearTypingUser: (participantId) =>
    set((state) => {
      const newMap = new Map(state.typingUsers);
      const existing = newMap.get(participantId);
      if (existing?.timeout) {
        clearTimeout(existing.timeout);
      }
      newMap.delete(participantId);
      return { typingUsers: newMap };
    }),

  setAIResponding: (data) => set({ aiResponding: data }),

  createSession: async (data) => {
    const session = await api.post<SessionDetail>('/sessions', data);
    set({ currentSession: session });
    return session;
  },

  fetchSession: async (sessionId) => {
    const session = await api.get<SessionDetail>(`/sessions/${sessionId}`);
    set({ currentSession: session, participants: session.participants });
    return session;
  },

  reset: () =>
    set((state) => {
      state.typingUsers.forEach((v) => {
        if (v.timeout) clearTimeout(v.timeout);
      });
      return {
        currentSession: null,
        participants: [],
        messages: [],
        isConnected: false,
        typingUsers: new Map(),
        aiResponding: null,
      };
    }),
}));
