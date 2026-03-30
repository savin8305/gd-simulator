'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Users,
  Clock,
  LogOut,
  Bot,
  ChevronLeft,
  PanelLeftOpen,
  PanelLeftClose,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/loading';
import { MessageBubble } from './message-bubble';
import { ParticipantList } from './participant-list';
import { useSocket } from '@/hooks/use-socket';
import { useSessionTimer } from '@/hooks/use-session-timer';
import { useSessionStore } from '@/stores/session.store';
import { useAuthStore } from '@/stores/auth.store';
import { endSession as socketEndSession } from '@/lib/socket';

const MESSAGE_MAX_LENGTH = 2000;

interface DiscussionRoomProps {
  sessionId: string;
}

export function DiscussionRoom({ sessionId }: DiscussionRoomProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentSession, fetchSession } = useSessionStore();
  const {
    isConnected,
    messages,
    participants,
    typingUsers,
    aiResponding,
    sendMessage,
    startTyping,
    stopTyping,
  } = useSocket(sessionId);

  const [inputValue, setInputValue] = useState('');
  const [isSending, setSending] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { formatted: timerFormatted } = useSessionTimer(
    currentSession?.startedAt || null,
  );

  useEffect(() => {
    fetchSession(sessionId).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      if (val.length <= MESSAGE_MAX_LENGTH) {
        setInputValue(val);
      }

      startTyping();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        stopTyping();
      }, 2000);
    },
    [startTyping, stopTyping],
  );

  const handleSend = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isSending) return;

    setSending(true);
    stopTyping();
    try {
      await sendMessage(trimmed);
      setInputValue('');
      inputRef.current?.focus();
    } catch {
      // error handled by store/socket
    } finally {
      setSending(false);
    }
  }, [inputValue, isSending, sendMessage, stopTyping]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleEndSession = useCallback(async () => {
    if (!confirm('Are you sure you want to end this session?')) return;
    await socketEndSession(sessionId);
    router.push(`/analytics?session=${sessionId}`);
  }, [sessionId, router]);

  const participantInfoList = participants.map((p) => ({
    participant: p,
    name: p.aiPersonaId ? `AI Persona` : `Participant`,
    avatarUrl: null as string | null,
    isOnline: true,
    isTyping: typingUsers.includes(p.aiPersonaId || p.userId || ''),
  }));

  const isHost = currentSession?.hostId === user?.id;

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-slate-50">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {showSidebar && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="hidden md:flex flex-col border-r border-slate-200/60 bg-white overflow-hidden"
          >
            <div className="p-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Users className="h-4 w-4" />
                <span>{participants.length} participants</span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
              <ParticipantList
                participants={participantInfoList}
                currentUserId={user?.id}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-200/60 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className="hidden md:flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              {showSidebar ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-slate-900 truncate">
                {currentSession?.title || 'Discussion Room'}
              </h1>
              <p className="text-xs text-slate-500 truncate">
                {currentSession?.topic}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 text-sm text-slate-600">
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="font-mono text-sm">{timerFormatted}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div
                className={clsx(
                  'h-2 w-2 rounded-full',
                  isConnected ? 'bg-emerald-500' : 'bg-red-500',
                )}
              />
              <span className="text-xs text-slate-500">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            {isHost && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                onClick={handleEndSession}
              >
                End
              </Button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="h-16 w-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                <Bot className="h-8 w-8 text-indigo-400" />
              </div>
              <h3 className="text-sm font-medium text-slate-900 mb-1">
                Discussion hasn&apos;t started yet
              </h3>
              <p className="text-xs text-slate-500 max-w-xs">
                Send the first message to kick off the group discussion. AI
                participants will respond based on their personas.
              </p>
            </div>
          ) : (
            <div className="space-y-1 max-w-3xl mx-auto">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwnMessage={msg.participantId === user?.id}
                />
              ))}
            </div>
          )}

          {/* Typing & AI responding indicators */}
          <div className="max-w-3xl mx-auto">
            <AnimatePresence>
              {aiResponding && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-violet-600"
                >
                  <div className="flex gap-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:0.2s]" />
                  </div>
                  <span className="font-medium">
                    {aiResponding.personaName}
                  </span>
                  <span>is composing a response...</span>
                </motion.div>
              )}
              {typingUsers.length > 0 && !aiResponding && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-slate-500"
                >
                  <div className="flex gap-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                  </div>
                  <span>
                    {typingUsers.join(', ')}{' '}
                    {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-slate-200/60 bg-white p-4">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="input-base resize-none pr-12 min-h-[44px] max-h-[120px]"
                  style={{
                    height: 'auto',
                    minHeight: '44px',
                  }}
                  onInput={(e) => {
                    const el = e.target as HTMLTextAreaElement;
                    el.style.height = 'auto';
                    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
                  }}
                />
                <span
                  className={clsx(
                    'absolute right-3 bottom-2.5 text-[10px]',
                    inputValue.length > MESSAGE_MAX_LENGTH * 0.9
                      ? 'text-red-500'
                      : 'text-slate-400',
                  )}
                >
                  {inputValue.length}/{MESSAGE_MAX_LENGTH}
                </span>
              </div>
              <Button
                onClick={handleSend}
                disabled={!inputValue.trim() || isSending || !isConnected}
                size="md"
                className="shrink-0"
              >
                {isSending ? (
                  <Spinner size="sm" className="border-white border-t-transparent" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
