'use client';

import { Crown, Bot } from 'lucide-react';
import { clsx } from 'clsx';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { SessionParticipant, ParticipantRole } from '@arenagd/shared';

interface ParticipantInfo {
  participant: SessionParticipant;
  name: string;
  avatarUrl: string | null;
  isOnline?: boolean;
  isTyping?: boolean;
}

interface ParticipantListProps {
  participants: ParticipantInfo[];
  currentUserId?: string;
}

export function ParticipantList({
  participants,
  currentUserId,
}: ParticipantListProps) {
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-3">
        Participants ({participants.length})
      </h3>
      {participants.map((p) => {
        const isHost = p.participant.role === ('HOST' as ParticipantRole);
        const isAI = p.participant.role === ('AI' as ParticipantRole);
        const isSelf = p.participant.userId === currentUserId;

        return (
          <div
            key={p.participant.id}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-2 py-2 transition-colors',
              isSelf && 'bg-indigo-50/50',
            )}
          >
            <Avatar
              src={p.avatarUrl}
              name={p.name}
              size="sm"
              showOnline={!isAI}
              isOnline={p.isOnline}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-slate-900 truncate">
                  {p.name}
                </span>
                {isHost && (
                  <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                )}
                {isAI && (
                  <Bot className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                )}
              </div>
              {p.isTyping ? (
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-indigo-500">typing</span>
                  <div className="flex gap-0.5">
                    <span className="h-1 w-1 rounded-full bg-indigo-400 animate-bounce" />
                    <span className="h-1 w-1 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1 w-1 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]" />
                  </div>
                </div>
              ) : (
                <span className="text-[11px] text-slate-400">
                  {isAI ? 'AI Persona' : isHost ? 'Host' : 'Member'}
                </span>
              )}
            </div>

            {isSelf && (
              <Badge variant="primary" size="sm">
                You
              </Badge>
            )}
          </div>
        );
      })}
    </div>
  );
}
